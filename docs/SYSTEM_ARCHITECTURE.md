# ParcelPro — System Architecture

> **Status:** Proposed architecture, awaiting approval.
> **Related:** `PROJECT_OVERVIEW.md`, `DATABASE_SCHEMA.md`, `API_DESIGN.md`, `AUTHENTICATION_AND_AUTHORIZATION.md`, `TECHNICAL_DECISIONS.md`

---

## 1. Architectural Summary

ParcelPro is a **two-application system**:

1. **`parcelpro-client`** — Next.js 16 App Router frontend (public site + dashboards).
2. **`parcelpro-server`** — Express 5 + TypeScript REST API, the single authority for business rules, authentication, authorization, pricing, payments, and persistence.

They communicate over HTTPS/JSON. The API owns the database; the frontend never connects to MongoDB.

```mermaid
flowchart LR
    Visitor[Visitor] --> Web[Next.js Client]
    Customer[Customer] --> Web
    Operator[Branch Operator] --> Web
    Admin[Admin] --> Web

    Web -->|HTTPS JSON + session cookie| API[Express API]
    API -->|Mongoose| DB[(MongoDB)]
    API -->|Server-to-server validation / IPN| SSL[SSLCommerz]
    API -->|Verification / reset email| Mail[Email Provider]

    subgraph PublicInternet[Public Internet]
        Web
        SSL
    end
```

### Why two apps?

| Option | Verdict |
|---|---|
| Next.js only (API routes) | Simpler, but violates the required Express backend and mixes long-running payment logic with UI deploys |
| Express only (server-rendered) | More manual frontend work, worse DX for the required stack |
| **Next.js + Express (chosen)** | Clear separation: UI vs domain authority; independently deployable; easier to test business rules |

The cost is cross-origin cookie configuration and two deployments. We mitigate this with same-site domains (see §7).

---

## 2. Container View

```mermaid
flowchart TB
    subgraph Browser
        UI[Next.js UI<br/>Server + Client Components]
        AC[Better Auth Client]
        TQ[TanStack Query Cache]
    end

    subgraph FrontendHost[Vercel / Node Host]
        NEXT[Next.js 16<br/>App Router]
        PROXY[src/proxy.ts<br/>optimistic route guard]
    end

    subgraph BackendHost[Render / Railway / VPS]
        EXPRESS[Express 5 API]
        AUTH[Better Auth<br/>mounted at /api/auth]
        JOBS[Background jobs<br/>expiry + reconciliation]
    end

    subgraph Data
        MONGO[(MongoDB Atlas<br/>replica set)]
    end

    subgraph External
        GOOGLE[Google OAuth]
        SSL[SSLCommerz]
        EMAIL[Email provider]
    end

    UI --> NEXT
    NEXT --> PROXY
    AC -->|/api/auth/*| AUTH
    TQ -->|/api/v1/*| EXPRESS
    NEXT -->|server-side fetch| EXPRESS
    AUTH --> MONGO
    EXPRESS --> MONGO
    JOBS --> MONGO
    AUTH --> GOOGLE
    AUTH --> EMAIL
    EXPRESS --> SSL
```

---

## 3. Backend Architecture

### 3.1 Layering

```mermaid
flowchart TB
    R[Route<br/>HTTP mapping] --> V[Validation<br/>Zod]
    V --> A[Auth + RBAC<br/>session, role, branch scope]
    A --> C[Controller<br/>HTTP in/out only]
    C --> S[Service<br/>business rules, transactions]
    S --> M[Model / Repository<br/>Mongoose queries]
    M --> DB[(MongoDB)]

    S --> P[Policy helpers<br/>ownership, branch, state guards]
    S --> PR[Pricing engine]
    S --> PG[Payment provider adapter]
    S --> AU[Audit logger]
```

**Rules:**

- Controllers never contain business logic.
- Services never touch `req`/`res`. They accept plain typed input and return plain typed results.
- Only services start MongoDB transactions.
- Only models/repositories build database queries. This keeps branch scoping and ownership checks in one place.
- External providers (SSLCommerz, email) sit behind adapters so they can be mocked in tests.

### 3.2 Request Pipeline (order matters)

```text
request
  → requestId
  → security headers (helmet)
  → CORS (exact origin allowlist, credentials: true)
  → global rate limiter
  → /api/auth/*  → Better Auth Node handler   ← MUST be before express.json()
  → express.json({ limit: "100kb" })
  → /api/v1/payments/sslcommerz/ipn
      → express.urlencoded({ extended: false, limit: "32kb" })  ← route-scoped, not global
  → /api/v1/* routes
      → route-specific rate limiter
      → Zod validation
      → requireAuth (session)
      → requireRole(...)
      → controller
      → service (transaction if needed)
  → 404 handler
  → global error handler
```

> **Critical detail:** Better Auth's Node handler must be mounted **before** `express.json()`, because the auth library reads the raw request body. This is a common source of "invalid body" bugs.

> **IPN parsing:** `express.json()` ignores `application/x-www-form-urlencoded`, so the SSLCommerz IPN route needs its own `express.urlencoded({ extended: false })` parser (or a raw-body read). Do not mount `urlencoded` globally; it would widen the accepted input surface for every route.

### 3.3 Error Model

All errors flow to one handler. Services throw typed errors:

| Class | HTTP | When |
|---|---|---|
| `ValidationError` | 400 | Bad input shape/values |
| `AuthenticationError` | 401 | No/invalid session |
| `AuthorizationError` | 403 | Wrong role, wrong branch, not owner |
| `NotFoundError` | 404 | Resource does not exist or is not visible |
| `ConflictError` | 409 | Duplicate key, duplicate scan, concurrent change, invalid state transition |
| `BusinessRuleError` | 422 | Valid request but violates a non-state business rule |
| `PaymentError` | 402/422 | Payment required or verification failed |
| `RateLimitError` | 429 | Too many requests |
| `InternalError` | 500 | Unexpected; never leak internals |

State transitions throw `ConflictError` with code `INVALID_STATE_TRANSITION` (HTTP 409); `BusinessRuleError` (422) is reserved for rules that are not about the current status.

Response shape:

```json
{
  "success": false,
  "error": {
    "code": "INVALID_STATE_TRANSITION",
    "message": "Parcel cannot be dispatched from its current status.",
    "details": [{ "field": "status", "message": "Expected RECEIVED_AT_ORIGIN." }]
  },
  "requestId": "req_01J..."
}
```

### 3.4 Cross-Cutting Concerns

| Concern | Approach |
|---|---|
| Config | `src/config/env.ts` validates every env var with Zod at startup; fail fast |
| Logging | `pino` with request ID; redact `authorization`, `cookie`, `password`, `phone`, `email`, gateway payload secrets |
| Validation | Zod schemas per module; derive TypeScript types from schemas |
| Auth | Better Auth session lookup + custom `requireAuth` (including banned check) / `requireRole` |
| Branch scope | Derived from `session.user.branchId`; never from request body/query |
| Transactions | `session.withTransaction` for multi-document writes |
| Idempotency | `Idempotency-Key` on booking/payment initiation/refunds; unique DB index |
| Time | Store UTC; format `Asia/Dhaka` at the edge |
| Money | Integer BDT; never floats |
| Weight | Integer grams; chargeable kg computed with `Math.ceil` |
| Pagination | `page` + `limit` (max 100); whitelisted sort fields |
| Security | Helmet, CORS allowlist, rate limits, body size limit, Mongo query sanitization, no mass assignment |
| Response headers | `X-Request-Id` on every response; `Cache-Control: no-store` on auth/private responses |
| Health | `GET /health/live`, `GET /health/ready` (DB ping) |
| Shutdown | Stop accepting requests, finish in-flight work, close DB/auth clients |

---

## 4. Frontend Architecture

### 4.1 Rendering Strategy

| Area | Strategy | Reason |
|---|---|---|
| Marketing pages | Server Components / static | Fast, SEO-friendly, no session needed |
| Public tracking | Server Component + client refresh | SEO + shareable URL, rate-limited API |
| Auth pages | Client Components | Better Auth client hooks and redirects |
| Customer/operator/admin dashboards | Client Components + TanStack Query | Interactive tables, mutations, optimistic UI |
| Initial dashboard shell | Server Component | Read session, redirect early, avoid flash |

> Next.js 16 specifics confirmed from the bundled docs:
> - `middleware.ts` is deprecated and renamed to **`proxy.ts`**. With a `src/` directory, the file is `src/proxy.ts`.
> - `cookies()` is **async** and must be awaited.
> - Route protection in `src/proxy.ts` is **optimistic only** (cookie presence), never the real authorization boundary.

### 4.2 Data Flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as Next.js
    participant A as Express API
    participant D as MongoDB

    B->>N: GET /dashboard
    N->>N: Read session cookie (optimistic)
    N-->>B: Dashboard shell
    B->>A: GET /api/v1/me/parcels (credentials: include)
    A->>A: Verify session + role
    A->>D: Query scoped by customerId
    D-->>A: Parcels
    A-->>B: JSON envelope
    B->>B: Render with TanStack Query cache
```

**Rules:**

- The frontend never calculates the final price for submission. It may call the quote endpoint for display.
- The frontend never decides whether an action is allowed. It may hide buttons for UX, but the API re-checks everything.
- No business enums are hard-coded in multiple places. They live in a shared package (recommended) or a single client constants file with a contract test.
- Server Components must forward the incoming session cookie explicitly (`await cookies()` → `Cookie` header) when calling the API; `fetch` does not do this automatically.

### 4.3 Auth Client

- `createAuthClient` from `better-auth/react` with `baseURL = NEXT_PUBLIC_API_URL` (API origin; the default base path is `/api/auth`).
- `useSession()` for UI state.
- `signIn.email`, `signIn.social({ provider: "google" })`, `signUp.email`, `signOut`.
- Session cookie is HTTP-only; JavaScript never reads it.
- `src/proxy.ts` redirects unauthenticated users away from dashboard route groups for UX only.

### 4.4 Forms and Validation

- React Hook Form + Zod resolver.
- Shared Zod schemas where possible (monorepo `packages/shared`).
- Server errors mapped back to fields using the error `details` array.
- Optimistic updates only for low-risk UI (e.g., filters), never for payments or status transitions.

---

## 5. Recommended Folder Structure

### 5.1 Backend (`parcelpro-server`)

```text
parcelpro-server/
├── src/
│   ├── app.ts                         # Express app assembly (no listen)
│   ├── server.ts                      # bootstrap: DB → auth → listen → shutdown
│   ├── config/
│   │   ├── env.ts                     # Zod-validated environment
│   │   ├── db.ts                      # Mongoose connection + lifecycle
│   │   ├── logger.ts                  # pino + redaction
│   │   ├── cors.ts                    # origin allowlist
│   │   └── constants.ts               # limits, TTLs, pagination defaults
│   ├── routes/
│   │   └── index.ts                   # /api/v1 module registry
│   ├── middlewares/
│   │   ├── requestId.ts
│   │   ├── requireAuth.ts
│   │   ├── requireRole.ts
│   │   ├── validate.ts                # Zod body/query/params
│   │   ├── rateLimit.ts
│   │   ├── notFound.ts
│   │   └── globalErrorHandler.ts
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.config.ts         # Better Auth instance
│   │   │   ├── auth.types.ts
│   │   │   └── auth.service.ts        # create operator, set role, ban
│   │   ├── user/
│   │   │   ├── user.model.ts          # read-only projection of Better Auth `user`
│   │   │   ├── user.service.ts
│   │   │   └── user.route.ts
│   │   ├── branch/
│   │   │   ├── branch.model.ts
│   │   │   ├── branch.interface.ts
│   │   │   ├── branch.validation.ts
│   │   │   ├── branch.service.ts
│   │   │   ├── branch.controller.ts
│   │   │   └── branch.route.ts
│   │   ├── parcel/
│   │   │   ├── parcel.model.ts
│   │   │   ├── parcel.interface.ts
│   │   │   ├── parcel.validation.ts
│   │   │   ├── parcel.policy.ts       # ownership, branch scope
│   │   │   ├── parcel.state.ts        # state machine table
│   │   │   ├── parcel.service.ts
│   │   │   ├── parcel.controller.ts
│   │   │   └── parcel.route.ts
│   │   ├── tracking/
│   │   │   ├── tracking.model.ts
│   │   │   ├── tracking.service.ts
│   │   │   └── tracking.projection.ts # public-safe mapper
│   │   ├── payment/
│   │   │   ├── payment.model.ts
│   │   │   ├── payment.service.ts
│   │   │   ├── payment.controller.ts
│   │   │   ├── payment.route.ts
│   │   │   └── providers/
│   │   │       ├── sslcommerz.client.ts
│   │   │       └── sslcommerz.types.ts
│   │   ├── pricing/
│   │   │   ├── pricing-rule.model.ts
│   │   │   ├── pricing.service.ts     # pure calculation + rule lookup
│   │   │   └── pricing.route.ts
│   │   ├── report/
│   │   │   ├── report.service.ts
│   │   │   └── report.route.ts
│   │   └── audit/
│   │       ├── audit-log.model.ts
│   │       └── audit.service.ts
│   ├── shared/
│   │   ├── errors.ts
│   │   ├── enums.ts                   # CUSTOMER, OPERATOR, ... PARCEL_STATUS
│   │   ├── money.ts                   # integer BDT helpers
│   │   ├── weight.ts                  # grams → chargeable kg
│   │   ├── tracking-id.ts             # random ID generator
│   │   ├── pagination.ts
│   │   └── types/
│   │       └── express.d.ts           # Request.auth augmentation
│   ├── jobs/
│   │   ├── expire-unpaid-bookings.job.ts
│   │   └── reconcile-payments.job.ts
│   └── scripts/
│       ├── seed.ts
│       └── ensure-indexes.ts
├── tests/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
├── .env.example
├── tsconfig.json
└── package.json
```

**Module convention:** every domain module exposes `model → interface → validation → policy → service → controller → route`. Small modules may omit files they do not need.

> **Auth collection warning:** `user.model.ts` is a read-only projection over Better Auth's `user` collection. Use `strict: false` or the native collection for reads; never write through it. Better Auth owns the schema and indexes.

### 5.2 Frontend (`parcelpro-client`)

```text
parcelpro-client/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   ├── error.tsx
│   │   ├── not-found.tsx
│   │   ├── loading.tsx
│   │   ├── (marketing)/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── services/page.tsx
│   │   │   ├── pricing/page.tsx
│   │   │   ├── branches/page.tsx
│   │   │   ├── track/page.tsx
│   │   │   ├── contact/page.tsx
│   │   │   ├── faq/page.tsx
│   │   │   ├── privacy/page.tsx
│   │   │   └── terms/page.tsx
│   │   ├── (auth)/
│   │   │   ├── layout.tsx
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   ├── verify-email/page.tsx
│   │   │   ├── forgot-password/page.tsx
│   │   │   └── reset-password/page.tsx
│   │   ├── (customer)/
│   │   │   ├── layout.tsx             # session + CUSTOMER guard
│   │   │   └── dashboard/
│   │   │       ├── page.tsx
│   │   │       ├── parcels/page.tsx
│   │   │       ├── parcels/new/page.tsx
│   │   │       ├── parcels/[id]/page.tsx
│   │   │       ├── payments/page.tsx
│   │   │       ├── payments/result/page.tsx
│   │   │       └── profile/page.tsx
│   │   ├── (operator)/
│   │   │   ├── layout.tsx             # session + OPERATOR guard
│   │   │   └── operator/
│   │   │       ├── page.tsx
│   │   │       ├── parcels/page.tsx
│   │   │       ├── parcels/[id]/page.tsx
│   │   │       └── scan/page.tsx
│   │   └── (admin)/
│   │       ├── layout.tsx             # session + ADMIN guard
│   │       └── admin/
│   │           ├── page.tsx
│   │           ├── branches/page.tsx
│   │           ├── operators/page.tsx
│   │           ├── users/[id]/page.tsx
│   │           ├── parcels/page.tsx
│   │           ├── payments/page.tsx
│   │           ├── refunds/page.tsx
│   │           ├── pricing/page.tsx
│   │           ├── reports/page.tsx
│   │           └── audit-logs/page.tsx
│   ├── components/
│   │   ├── ui/                        # shadcn/ui primitives
│   │   ├── layout/                    # navbar, sidebar, footer
│   │   ├── forms/                     # shared form controls
│   │   └── feedback/                  # empty states, skeletons, errors
│   ├── features/
│   │   ├── auth/
│   │   ├── parcels/
│   │   ├── payments/
│   │   ├── branches/
│   │   ├── tracking/
│   │   └── reports/
│   ├── lib/
│   │   ├── api/
│   │   │   ├── client.ts              # fetch wrapper, credentials: include
│   │   │   ├── endpoints.ts
│   │   │   └── errors.ts
│   │   ├── auth/
│   │   │   └── client.ts              # Better Auth client
│   │   ├── validation/                # shared Zod schemas (or import from package)
│   │   ├── format.ts                  # money, date (Asia/Dhaka), weight
│   │   └── utils.ts                   # cn() and small helpers
│   ├── hooks/
│   ├── types/
│   ├── config/
│   │   ├── site.ts
│   │   └── navigation.ts
│   └── proxy.ts                       # Next 16 request guard (replaces middleware.ts)
├── public/
├── next.config.ts
└── package.json
```

**Naming rule:** route groups `(marketing)`, `(auth)`, `(customer)`, `(operator)`, `(admin)` do not appear in URLs. Each protected group has one `layout.tsx` that performs the real session check server-side.

---

## 6. Repository Strategy (Decision Required)

Current state: **two independent git repositories** inside one folder. This blocks sharing TypeScript types, enums, and Zod schemas.

### Option A — Keep two repositories (minimum change)

- Pros: no restructuring; each app deploys independently.
- Cons: enums/contracts drift; duplicated validation; no single CI.
- Mitigation: a `contracts` folder duplicated in both apps with a CI check comparing hashes.

### Option B — Root monorepo with npm workspaces (recommended)

```text
Parcel-Pro-Full Stack/
├── package.json                 # workspaces: ["apps/*", "packages/*"]
├── apps/
│   ├── client/                  # moved parcelpro-client
│   └── server/                  # moved parcelpro-server
├── packages/
│   └── shared/                  # enums, Zod schemas, API types, formatters
├── docs/
└── .github/workflows/
```

- Pros: one source of truth, one CI, atomic changes, shared contracts.
- Cons: one-time restructure; nested `.git` folders must be removed with permission; slightly more tooling.
- Recommendation: **Option B**, done once at the start (Milestone 0), before code volume grows.

> This is an **open decision**. It requires your approval because it moves existing folders and removes nested git metadata.

---

## 7. Deployment Topology

### 7.1 Recommended Production Layout

| Component | Host | Notes |
|---|---|---|
| Next.js client | Vercel | Preview deployments per PR |
| Express API | Render / Railway / Fly.io / VPS | Always-on Node process; not serverless (cron + long payment flows) |
| MongoDB | MongoDB Atlas (replica set) | Backups, IP allowlist, least-privilege DB user |
| Redis (later) | Upstash | Distributed rate limits, job queue |
| Email | Resend / SES / SMTP | Verification and reset |
| Payments | SSLCommerz | Sandbox → production credentials |
| Monitoring | Sentry + uptime monitor | Errors, latency, uptime |
| DNS | `app.parcelpro.com`, `api.parcelpro.com` | Same registrable domain |

### 7.2 Cookie Strategy

The session cookie is set by the API. Two viable layouts:

1. **Same-site subdomains (recommended):** `app.parcelpro.com` and `api.parcelpro.com` share the registrable domain `parcelpro.com`. Cookies with `SameSite=Lax` are sent on same-site requests. Configure `Domain=.parcelpro.com` only if needed; prefer host-only cookies.
2. **Different sites:** requires `SameSite=None; Secure`, HTTPS everywhere, explicit CORS with credentials, and `trustedOrigins`. More fragile in browsers with third-party cookie blocking.

For local development, `localhost:3000` and `localhost:8000` are the same site (ports are ignored for SameSite), so cookies work with `credentials: "include"`.

**Do not** use `Access-Control-Allow-Origin: *` together with credentials. Use an explicit allowlist.

### 7.3 Environment Variables (names only)

**Server**

```text
NODE_ENV
PORT
DATABASE_URL
BETTER_AUTH_SECRET
BETTER_AUTH_URL              # public API origin, e.g. https://api.parcelpro.com
CLIENT_URL                   # public client origin, e.g. https://app.parcelpro.com
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
SSLCOMMERZ_STORE_ID
SSLCOMMERZ_STORE_PASSWORD
SSLCOMMERZ_IS_SANDBOX
SSLCOMMERZ_IPN_URL
APP_URL                      # used in redirects/emails
SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS / MAIL_FROM
IP_HASH_SALT
LOG_LEVEL
```

**Client**

```text
NEXT_PUBLIC_API_URL
NEXT_PUBLIC_APP_URL
```

**Rules:**

- Every variable is validated at startup. Missing required values crash fast with a clear message.
- `.env` is git-ignored. `.env.example` contains names and safe placeholders only.
- `BETTER_AUTH_SECRET`, Google secret, SSLCommerz password, SMTP password, and `IP_HASH_SALT` never reach the browser.

---

## 8. Local Development

```text
Terminal 1: parcelpro-server  → http://localhost:8000
Terminal 2: parcelpro-client  → http://localhost:3000
MongoDB:    Atlas free tier OR Docker single-node replica set
```

A local **replica set** is required for transactions. A standalone `mongod` will reject `startSession().withTransaction()`.

Example Docker (documented for later, not run now):

```yaml
services:
  mongo:
    image: mongo:7
    command: ["--replSet", "rs0", "--bind_ip_all"]
    ports: ["27017:27017"]
```

Then initialize the replica set once with `rs.initiate()`.

**Recommended scripts (future):**

```text
npm run dev            # tsx watch
npm run build          # tsc
npm run typecheck      # tsc --noEmit
npm run lint
npm run test           # vitest
npm run test:integration
npm run seed
npm run ensure-indexes
```

---

## 9. Failure Modes and Mitigations

| Failure | Impact | Mitigation |
|---|---|---|
| MongoDB unavailable | API cannot serve | Readiness check fails; orchestration restarts; client shows retry |
| Gateway timeout during payment init | Customer cannot pay | Return retryable error; do not create duplicate payment records |
| IPN lost | Payment stuck `PENDING` | Reconciliation job queries gateway by transaction/session ID |
| Duplicate IPN | Double credit risk | Unique provider transaction ID + idempotent handler; duplicate captures recorded as `REFUND_PENDING` |
| Late payment after cancellation/delivery | Money captured, parcel terminal | Record `REFUND_PENDING`; never resurrect; refund task + audit |
| Client clock skew | Wrong displayed times | Server timestamps only; format client-side from ISO |
| Stale session after role change | Old permissions | Keep cookie cache short/off; verify user from DB on sensitive actions |
| Operator reassigned mid-session | Access to old branch | Branch scope read from DB user on every request |
| Two operators scan same parcel | Double history | Atomic conditional update; loser gets 409 |
| Branch deactivated with in-flight parcels | Confusion | Deactivation blocks new bookings only; existing parcels continue |
| Email provider down | No verification/reset | Queue/retry; surface support path; do not block login for existing users |
| Rate limiter memory store resets | Abuse window | Redis-backed limiter in production |

---

## 10. Scaling Path

The MVP runs comfortably on one API instance. When traffic grows:

1. Move rate limiting and sessions to Redis (Better Auth supports secondary storage).
2. Add a job queue (BullMQ) for emails, reconciliation, and expiry instead of in-process cron.
3. Add MongoDB indexes based on real query patterns; monitor slow queries.
4. Cache public branch lists and pricing rules briefly (in-memory or Redis).
5. Add read replicas only if reporting queries compete with writes.
6. Extract reports into a read model if analytics becomes heavy.
7. Add CDN caching for marketing pages (already handled by Next/Vercel).

**Do not** add microservices, GraphQL, or event sourcing for the MVP. The domain is small and transactional; a modular monolith is the correct architecture.

---

## 11. Architecture Decisions Summary

| Decision | Choice | ADR |
|---|---|---|
| App split | Next.js + Express | ADR-001 |
| API style | REST `/api/v1` | ADR-002 |
| Auth host | Express (Better Auth) | ADR-003 |
| Auth data ownership | Better Auth collections + additional fields | ADR-004 |
| Session transport | HTTP-only cookie, same-site deployment | ADR-005 |
| Roles | Better Auth admin plugin | ADR-006 |
| Database | MongoDB + Mongoose, replica set | ADR-007 |
| Address/price storage | Embedded snapshots | ADR-008 |
| Money | Integer BDT | ADR-009 |
| Weight | Integer grams | ADR-010 |
| Tracking | Append-only collection | ADR-011 |
| Status changes | Action endpoints + state machine + atomic update | ADR-012 |
| Payments | Server-to-server verification + idempotency | ADR-013 |
| Pricing | Versioned rules collection | ADR-014 |
| Public tracking | Random ID + sanitized projection + rate limit | ADR-015 |
| Validation | Zod | ADR-016 |
| Frontend data | TanStack Query + typed fetch | ADR-018 |
| Server modules | ESM migration proposed | ADR-019 |
| Repository | Monorepo proposed | ADR-020 |
| Testing | Vitest + Supertest + Playwright | ADR-021 |
| Jobs | In-process cron for MVP | ADR-022 |
| Time | UTC storage, Asia/Dhaka display | ADR-023 |
| Logging | pino + Sentry | ADR-024 |
| Deployment | Vercel + Node host + Atlas | ADR-025 |
| MVP scope | No real-time, uploads, or mobile | ADR-026 |
| Idempotency | Keys for booking/payment/refund | ADR-027 |
| Locations | Static JSON or seeded collection | ADR-028 |

See `TECHNICAL_DECISIONS.md` for context, alternatives, and consequences.
