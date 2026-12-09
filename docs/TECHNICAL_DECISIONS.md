# ParcelPro — Technical Decisions

> **Status:** Proposed decisions, awaiting approval.
> **Format:** Lightweight ADRs (Architecture Decision Records).
> **Related:** all other documents in `docs/`.

---

## 1. How to Read This Document

Each decision records:

- **Context** — the problem.
- **Decision** — what I recommend.
- **Alternatives** — what was considered.
- **Consequences** — trade-offs and follow-up work.

Status values:

| Status | Meaning |
|---|---|
| Proposed | Recommended, not yet approved |
| Accepted | Approved by you (none yet) |
| Superseded | Replaced by a later ADR |
| Rejected | Considered and declined |

**No decision below is final until you approve it.**

---

## 2. Decision Index

| ADR | Decision | Status |
|---|---|---|
| ADR-001 | Two deployable apps: Next.js client + Express API | Proposed |
| ADR-002 | REST API under `/api/v1` | Proposed |
| ADR-003 | Better Auth hosted in the Express API | Proposed |
| ADR-004 | Better Auth owns auth collections; app fields via additional fields | Proposed |
| ADR-005 | HTTP-only session cookies + same-site deployment | Proposed |
| ADR-006 | Roles via Better Auth admin plugin | Proposed |
| ADR-007 | MongoDB + Mongoose, replica set for transactions | Proposed |
| ADR-008 | Embedded snapshots for addresses and pricing | Proposed |
| ADR-009 | Integer BDT for all money | Proposed |
| ADR-010 | Integer grams for weight | Proposed |
| ADR-011 | Append-only tracking and audit collections | Proposed |
| ADR-012 | Action endpoints + table-driven state machine | Proposed |
| ADR-013 | Server-to-server payment verification + idempotency | Proposed |
| ADR-014 | Versioned pricing rules collection | Proposed |
| ADR-015 | Random tracking IDs + sanitized public projection | Proposed |
| ADR-016 | Zod validation + shared contracts | Proposed |
| ADR-017 | Standard response envelope and error codes | Proposed |
| ADR-018 | TanStack Query + typed fetch client | Proposed |
| ADR-019 | Migrate the server to ESM | Proposed |
| ADR-020 | Root monorepo with npm workspaces | Proposed |
| ADR-021 | Testing stack: Vitest, Supertest, Playwright | Proposed |
| ADR-022 | In-process cron for MVP, BullMQ later | Proposed |
| ADR-023 | Store UTC, display Asia/Dhaka | Proposed |
| ADR-024 | Structured logging + error monitoring | Proposed |
| ADR-025 | Deployment: Vercel + managed Node host + Atlas | Proposed |
| ADR-026 | No real-time, uploads, or mobile in MVP | Proposed |
| ADR-027 | Idempotency keys for booking, payment initiation, and refunds | Proposed |
| ADR-028 | MongoDB location data vs static JSON | Proposed |

---

## 3. Architecture Decisions

### ADR-001: Two Deployable Apps

**Status:** Proposed

**Context:** The required stack includes Next.js and Express. The frontend needs SEO-friendly public pages; the backend needs long-running payment verification, cron jobs, and strict business rules.

**Decision:** Build two apps:

- `parcelpro-client` — Next.js 16 App Router.
- `parcelpro-server` — Express 5 + TypeScript.

The client never connects to MongoDB. The API is the only authority.

**Alternatives:**

- Next.js-only full stack — violates the Express requirement, mixes payment logic with UI deploys.
- Express-rendered frontend — more manual work, weaker DX.

**Consequences:**

- Clear separation and independent deploys.
- Cross-origin cookie/CORS configuration is required.
- Two CI pipelines or one monorepo pipeline.
- Shared contracts must be managed deliberately (see ADR-020).

---

### ADR-002: REST API Under `/api/v1`

**Status:** Proposed

**Context:** The domain is resource-oriented (parcels, payments, branches, users). The team is small and beginner-friendly.

**Decision:** Use REST with a `/api/v1` prefix, standard HTTP methods, and action sub-resources for state transitions (e.g., `POST /parcels/:id/receive`).

**Alternatives:**

- GraphQL — more flexible but heavier for a beginner and unnecessary for this domain.
- tRPC — excellent TypeScript DX but couples client and server and is harder to consume from non-Next clients.
- RPC-style `/api/doThing` — less predictable, weaker caching/HTTP semantics.

**Consequences:**

- Simple to test with Supertest and curl.
- Versioning is explicit.
- Over-fetching is possible; use projections and dedicated list endpoints.
- State transitions are explicit actions, not raw PATCHes.

---

### ADR-003: Better Auth Hosted in Express

**Status:** Proposed

**Context:** Better Auth must manage users, sessions, email/password, and Google OAuth. The API is the security boundary.

**Decision:** Instantiate Better Auth once in `parcelpro-server`, mount its handler at `/api/auth/*` before body parsers, and verify sessions in Express middleware with `auth.api.getSession`.

**Alternatives:**

- Better Auth in Next.js — first-party cookies, but Express would need to trust or call Next, creating two auth authorities.
- Custom JWT auth — reinvents a solved problem and increases risk.

**Consequences:**

- One auth configuration and one source of truth.
- CORS/cookie configuration must be correct.
- Next.js route guards are UX-only; the API enforces authorization.
- Better Auth version upgrades are backend-only.

---

### ADR-004: Better Auth Owns Auth Collections

**Status:** Proposed

**Context:** The original schema proposed a `Users` collection with auth-like fields. Better Auth also creates a `user` collection.

**Decision:**

- Better Auth owns `user`, `account`, `session`, `verification`.
- App-specific fields (`phone`, `employeeId`, `branchId`) are added through `additionalFields`.
- Role/ban fields come from the admin plugin.
- No application model defines `password` or auth tokens.

**Alternatives:**

- Separate app `users` collection linked to Better Auth — duplicate identity, sync bugs.
- Store app fields in a separate profile collection — unnecessary joins for MVP.

**Consequences:**

- One user record.
- Auth writes go through Better Auth APIs.
- The app uses a read-only Mongoose projection for joins.
- Schema changes to auth collections must follow Better Auth migrations, not ad-hoc edits.

---

### ADR-005: HTTP-Only Cookies + Same-Site Deployment

**Status:** Proposed

**Context:** Sessions must be secure and work across the Next.js client and Express API.

**Decision:**

- Session cookie is `HttpOnly`, `Secure` in production, `SameSite=Lax`.
- Deploy on the same registrable domain (`app.parcelpro.com`, `api.parcelpro.com`).
- CORS uses an exact origin allowlist with `credentials: true`.
- Locally, use `localhost:3000` and `localhost:8000` (same site).

**Alternatives:**

- `SameSite=None` across different sites — fragile with third-party cookie blocking.
- Bearer tokens in `localStorage` — vulnerable to XSS, harder to revoke.

**Consequences:**

- Same-site deployment is a hard requirement.
- If different sites are unavoidable, cookie settings and CORS must change and be re-tested.
- No wildcard CORS with credentials.

---

### ADR-006: Roles via Better Auth Admin Plugin

**Status:** Proposed

**Context:** The app needs `CUSTOMER`, `OPERATOR`, `ADMIN`, plus ban/deactivate and session revocation.

**Decision:** Use the Better Auth admin plugin with:

- `defaultRole: "CUSTOMER"`
- `adminRoles: ["ADMIN"]`
- `role`, `banned`, `banReason`, `banExpires` on `user`
- Server-side admin services for operator creation/reassignment
- `branchId` as an additional field (not client-writable)

**Alternatives:**

- Custom role collection — more code, more risk.
- JWT claims with roles — stale permissions, harder revocation.

**Consequences:**

- Roles are checked from the database-backed session.
- Role changes/ban revoke sessions.
- The last-admin guard must be implemented in the service layer.
- Exact plugin option names must be verified against the installed version.

---

### ADR-007: MongoDB + Mongoose, Replica Set

**Status:** Proposed

**Context:** Parcel transitions, payments, and tracking entries must be atomic.

**Decision:** Use MongoDB with Mongoose. Require a replica set (Atlas or local Docker) so `withTransaction` works. Use Mongoose schema validation, indexes, and `strict: "throw"`.

**Alternatives:**

- PostgreSQL — stronger relational guarantees, but the required stack is MongoDB.
- Standalone MongoDB — no multi-document transactions; rejected for production.

**Consequences:**

- Local setup needs a replica set.
- Transactions add latency but protect money/state.
- Index management must be deliberate (`autoIndex` off in production).

---

### ADR-008: Embedded Snapshots for Addresses and Pricing

**Status:** Proposed

**Context:** Sender/receiver details and prices must not change when a profile or pricing rule changes.

**Decision:**

- Embed `sender` and `receiver` as `contactAddress` subdocuments.
- Embed a `pricing` snapshot with rule version and computed amounts.
- Snapshot `originDistrict` and `destinationDistrict` so public tracking and reports do not change when a branch is edited.
- Reference users, branches, and pricing rules by `ObjectId`.

**Alternatives:**

- Fully normalized addresses — editing a profile rewrites history.
- Reference-only pricing — historical invoices change when rules change.

**Consequences:**

- Historical accuracy and simpler reads.
- Slight duplication; acceptable because these are point-in-time facts.
- Repricing is an explicit, audited operation (if ever allowed).

---

### ADR-009: Integer BDT for Money

**Status:** Proposed

**Context:** Floating-point money causes rounding errors; all business charges are whole taka.

**Decision:** Store all amounts as integers in BDT (`deliveryCharge`, `totalPayable`, `amount`, `declaredValue`, `refundAmount`). Validate integer values. Gateway decimal strings are parsed and compared exactly.

**Alternatives:**

- `Decimal128` — exact, but more complex for a beginner.
- Integer paisa — future-proof but unnecessary for whole-taka MVP pricing.
- Floats — rejected.

**Consequences:**

- Simple arithmetic and reporting.
- If fractional taka is ever needed, migrate to paisa with a documented migration.
- API documents that `100` means 100 BDT.

---

### ADR-010: Integer Grams for Weight

**Status:** Proposed

**Context:** Weight is entered in kg but partial kg counts as a full kg. Floats create rounding disputes.

**Decision:** Store `weightGrams` as an integer. Compute `chargeableWeightKg = max(1, ceil(weightGrams / 1000))`. Store the computed value on the parcel.

**Alternatives:**

- Store `weightKg` as a float — rounding ambiguity.
- Store `Decimal128` kg — exact but awkward for `ceil`.

**Consequences:**

- Deterministic pricing.
- UI converts grams to kg for display.
- Max weight validation is explicit.

---

### ADR-011: Append-Only Tracking and Audit

**Status:** Proposed

**Context:** The business requires that tracking history is never edited or deleted. Admin actions need accountability.

**Decision:**

- `tracking_histories` and `audit_logs` are append-only.
- No update/delete routes or service methods.
- Mongoose hooks reject update/delete.
- Production DB user has insert/find only on these collections.
- Corrections are new events with internal notes.

**Alternatives:**

- Mutable status field only — loses history.
- Event sourcing for the whole domain — overkill for MVP.

**Consequences:**

- Strong auditability.
- Storage grows; retention policy needed for audit logs.
- Operational discipline: no ad-hoc DB edits.

---

### ADR-012: Action Endpoints + Table-Driven State Machine

**Status:** Proposed

**Context:** Parcels must follow strict transitions, and operators must not be able to set arbitrary statuses.

**Decision:**

- Each transition is a dedicated endpoint (`receive`, `dispatch`, `arrive`, etc.).
- A single state-machine table defines allowed `from → to` transitions, actors, and guards.
- Services perform atomic conditional updates (`findOneAndUpdate` with the expected status).
- No endpoint accepts a raw `status` field.

**Alternatives:**

- `PATCH /parcels/:id { status }` — mass assignment and illegal transitions.
- Client-side state machine — bypassable.

**Consequences:**

- Explicit, testable, auditable.
- More endpoints, but each is small.
- Concurrent updates produce clean 409s.

---

### ADR-013: Server-to-Server Payment Verification + Idempotency

**Status:** Proposed

**Context:** Browser redirects can be forged. Gateways retry IPNs. Double-clicks create duplicate payments.

**Decision:**

- Initiate payment server-side and store an internal payment record with a unique `providerTranId`.
- Verify every payment with SSLCommerz's validation API using `val_id`.
- Verify amount, currency, and store ID.
- Make IPN handling idempotent via `providerTransactionId`.
- Use `Idempotency-Key` for booking, initiation, and refunds.
- Enforce one successful payment per parcel/type with a partial unique index.
- Record duplicate or late verified captures as `REFUND_PENDING` with `originalPaymentId`; never as a second `SUCCESS`.
- Never trust the success redirect.

**Alternatives:**

- Trust the redirect — insecure.
- Client-side amount — tamperable.
- No idempotency — duplicate charges.

**Consequences:**

- More backend work, but correct.
- Reconciliation job needed for missed IPNs.
- Late payments for cancelled/delivered parcels and duplicate captures need a refund path; they are recorded as `REFUND_PENDING`, not `SUCCESS`.

---

### ADR-014: Versioned Pricing Rules

**Status:** Proposed

**Context:** Prices will change; historical parcels must keep their original charge.

**Decision:** Store pricing in a `pricing_rules` collection with a version, effective dates, and one active rule. Snapshot the applied rule and computed amounts into each parcel.

**Alternatives:**

- Hard-coded constants — requires a deploy to change, no audit.
- Recompute from current rules — historical charges drift.

**Consequences:**

- Auditable pricing.
- Admin UI for rule management.
- Only one active rule (partial unique index).

---

### ADR-015: Random Tracking IDs + Sanitized Public Projection

**Status:** Proposed

**Context:** Public tracking must not leak PII, and sequential IDs are enumerable.

**Decision:**

- Generate `PP` + 10 Crockford Base32 characters, random, with collision retry.
- Public tracking uses a dedicated projection: status, location, time, safe message, districts. It never includes COD amounts, payment/refund status, names, phones, or addresses.
- Rate-limit the endpoint.
- Return 404 for unknown IDs.

**Alternatives:**

- Sequential IDs — enumerable.
- Full parcel JSON — leaks PII.
- Require login to track — hurts usability.

**Consequences:**

- Better privacy and abuse resistance.
- Tracking IDs are not human-meaningful; that is intentional.
- Support must use the tracking ID, not internal IDs.

---

### ADR-016: Zod Validation + Shared Contracts

**Status:** Proposed

**Context:** The client and server must agree on shapes, and the server must reject bad input.

**Decision:**

- Use Zod for all request validation and derive TypeScript types from schemas.
- Put shared enums/schemas in `packages/shared` if the monorepo is approved; otherwise duplicate with a contract test.
- Validate params, query, and body separately.

**Alternatives:**

- Manual validation — error-prone.
- Class-validator — less ergonomic with TypeScript-first schemas.
- No shared contracts — drift.

**Consequences:**

- One source of truth for shapes.
- Slightly more upfront work.
- OpenAPI can be generated from schemas later.

---

### ADR-017: Standard Response Envelope and Error Codes

**Status:** Proposed

**Context:** The frontend needs predictable success/error handling.

**Decision:** Use `{ success, data, meta }` for success and `{ success: false, error: { code, message, details }, requestId }` for errors. Maintain a documented error-code catalog.

**Alternatives:**

- Raw resources with HTTP status only — inconsistent error handling.
- Problem+JSON — good standard, but more unfamiliar for a beginner; can adopt later.

**Consequences:**

- Consistent client handling.
- Error codes become part of the contract.
- Must avoid leaking internal details in `message`.

---

### ADR-018: TanStack Query + Typed Fetch Client

**Status:** Proposed

**Context:** Dashboards need caching, refetching, mutations, and loading/error states.

**Decision:**

- Use Server Components for public/SEO pages.
- Use Client Components + TanStack Query for authenticated dashboards.
- Wrap `fetch` in a typed client with `credentials: "include"`, envelope parsing, and error mapping.
- Use React Hook Form + Zod for forms.

**Alternatives:**

- SWR — fine, but TanStack Query has richer mutation/devtools support.
- Redux Toolkit Query — heavier than needed.
- Server Actions only — awkward with a separate API and payment redirects.

**Consequences:**

- Predictable data fetching.
- Cache invalidation must be deliberate after mutations.
- No business logic duplicated in the client.

---

### ADR-019: Migrate the Server to ESM

**Status:** Proposed

**Context:** `parcelpro-server/package.json` currently has `"type": "commonjs"` and `tsconfig` uses `module: Node16`. Better Auth and many modern packages are ESM-first. CJS interop can work on newer Node versions but adds friction and surprises.

**Decision:** Before auth work, migrate the server to ESM:

- `"type": "module"`
- `module: "NodeNext"`, `moduleResolution: "NodeNext"`
- `.js` extensions on relative imports
- Keep `tsx` for dev and `tsc` for build
- Verify Express 5 and Mongoose 9 ESM compatibility

**Alternatives:**

- Stay CJS and use dynamic `import()` for ESM-only packages — works but ugly.
- Bundle the server with `tsup`/`esbuild` — adds a build step; can be revisited.

**Consequences:**

- Smoother Better Auth integration.
- A mechanical import-path update.
- Must re-test the existing branch module.

---

### ADR-020: Root Monorepo with npm Workspaces

**Status:** Proposed

**Context:** The client and server are separate git repositories with duplicated contracts. The docs live at the workspace root, outside both repos.

**Decision:** Create one root repository with npm workspaces:

```text
apps/client
apps/server
packages/shared
docs/
```

Remove the nested `.git` directories **only with your explicit permission**, preserving history if desired.

**Alternatives:**

- Keep two repos — simpler now, contract drift later.
- Git submodules — painful for beginners.
- Separate shared npm package — publishing overhead.

**Consequences:**

- One CI, atomic changes, shared enums/schemas.
- One-time folder move and git decision.
- Vercel/Render root directories must be configured.

---

### ADR-021: Testing Stack

**Status:** Proposed

**Context:** Money, state transitions, and authorization need automated coverage.

**Decision:**

- Vitest for unit tests.
- Supertest + `mongodb-memory-server` for API integration tests.
- Playwright for E2E.
- Testcontainers or a Docker replica set if `mongodb-memory-server` cannot run transactions reliably.
- CI runs lint, typecheck, unit, integration, build.

**Alternatives:**

- Jest — heavier configuration with ESM/TypeScript.
- Manual testing only — unacceptable for payments.

**Consequences:**

- Some setup cost.
- Transactions may require a real replica set in CI.
- Tests become the safety net for refactors.

---

### ADR-022: In-Process Cron for MVP, BullMQ Later

**Status:** Proposed

**Context:** We need to expire unpaid bookings and reconcile stuck payments. The MVP runs on one API instance.

**Decision:** Use a small in-process scheduler (e.g., `node-cron`) with idempotent jobs for MVP. Move to BullMQ + Redis when running multiple instances or when jobs need retries/observability.

**Alternatives:**

- External cron hitting an endpoint — simple, but auth/security overhead.
- BullMQ immediately — extra infrastructure for MVP.

**Consequences:**

- Simple start.
- Must guard against duplicate execution if scaled horizontally.
- Jobs must be idempotent from day one.

---

### ADR-023: Store UTC, Display Asia/Dhaka

**Status:** Proposed

**Context:** Couriers operate in Bangladesh; servers and databases may run anywhere.

**Decision:** Store all timestamps in UTC (`Date`). Format for display in `Asia/Dhaka` on the client using `Intl.DateTimeFormat` or `date-fns-tz`. Reports accept date ranges interpreted in Asia/Dhaka and converted to UTC.

**Alternatives:**

- Store local time — DST/offset bugs, ambiguous data.
- Store strings — loses query/sort ability.

**Consequences:**

- Correct sorting and reporting.
- UI must consistently format dates.
- Date-range boundaries need explicit timezone handling.

---

### ADR-024: Structured Logging + Error Monitoring

**Status:** Proposed

**Context:** Debugging payments and state transitions requires correlation; logs must not leak PII.

**Decision:**

- Use `pino` with a request ID on every request.
- Redact cookies, authorization headers, passwords, tokens, phone numbers, emails, and gateway secrets.
- Add Sentry (or equivalent) before launch.
- Log business events (payment verified, parcel transitioned) without PII.

**Alternatives:**

- `console.log` — unstructured, hard to search.
- Full request bodies — leaks PII/secrets.

**Consequences:**

- Better incident response.
- Log volume must be managed.
- Redaction must be tested.

---

### ADR-025: Deployment Topology

**Status:** Proposed

**Context:** The stack needs a Node host for Express, a Next host, and a managed MongoDB.

**Decision:**

- Client: Vercel.
- API: Render/Railway/Fly.io/VPS (always-on Node).
- Database: MongoDB Atlas.
- Domains: `app.parcelpro.com` and `api.parcelpro.com`.
- CI/CD: GitHub Actions.
- Monitoring: Sentry + uptime checks.
- Backups: Atlas automated + tested restore.

**Alternatives:**

- Serverless API — cold starts, cron limits, IPN handling complexity.
- Self-hosted MongoDB — operational burden for a beginner.

**Consequences:**

- Predictable hosting.
- Same-site cookies work.
- Costs scale with usage; monitor.

---

### ADR-026: No Real-Time, Uploads, or Mobile in MVP

**Status:** Proposed

**Context:** Scope control for a beginner-built first release.

**Decision:** Exclude websockets, file uploads, push notifications, and mobile apps from MVP. Use polling/refetch for dashboards.

**Alternatives:**

- Add sockets early — significant complexity.
- Image proof of delivery — storage/privacy work.

**Consequences:**

- Faster, safer launch.
- These can be added later without changing the core domain.

---

### ADR-027: Idempotency Keys

**Status:** Proposed

**Context:** Double-clicks, retries, and network timeouts can duplicate bookings or payments.

**Decision:** Require `Idempotency-Key` on booking, payment initiation, and refunds. Store key + request hash + response for 24 hours. Replay the stored response for identical requests; reject reuse with a different body.

**Alternatives:**

- Client-side disable button — insufficient.
- Unique constraints only — prevents duplicates but returns confusing errors.

**Consequences:**

- Safe retries.
- Extra collection + TTL index.
- Clients must generate UUIDs.

---

### ADR-028: Location Data Strategy

**Status:** Proposed

**Context:** Branch and address forms need consistent division/district/area values.

**Decision:** Start with a shared static JSON list of Bangladesh division/district/area values (or a seeded `locations` collection) and validate against it. Move to a managed collection if admins need to edit locations.

**Alternatives:**

- Free-text district/area — inconsistent reporting and pricing.
- External geocoding API — network dependency and cost.

**Consequences:**

- Consistent data.
- Seed data must be maintained.
- If a district/area is missing, users are blocked until it is added.

---

## 4. Current Codebase Findings

Severity reflects risk to the next phase.

### 4.1 High

| Finding | Impact | Recommendation |
|---|---|---|
| Server uses CommonJS while Better Auth is ESM-first | Auth integration friction | ADR-019 migration before M2 |
| No authentication or authorization | Everything is public | M2 |
| No input validation | Injection, bad data, crashes | Zod in M1/M2 |
| No transactions | Partial writes on failures | Replica set + transactions in M1 |
| No tests | Regressions likely | Vitest from M0 |
| Two separate git repos | Contract drift, no root history | ADR-020 |
| Global error handler maps every duplicate key to "Branch already exists" | Misleading errors | Typed errors + per-collection mapping |

### 4.2 Medium

| Finding | Impact | Recommendation |
|---|---|---|
| `branches` model has no `isActive`, normalization, or indexes | Inactive branches bookable; duplicates | M1 |
| `getBranchById` throws a plain `Error` | Returns 500 instead of 404 | Typed `NotFoundError` |
| `createBranch` returns HTTP 200 | Incorrect API semantics | Return 201 |
| Duplicate `/` route in `server.ts`; unused `port` | Dead code/confusion | M0 cleanup |
| Unused imports in `branch.service.ts` | Noise, lint failures | M0 cleanup |
| No 404 handler | HTML/Express default responses | M0 |
| No `helmet`, CORS allowlist, rate limit, body limit | Security exposure | M0 |
| No structured logging/request IDs | Hard to debug | M0 |
| No health checks | Deployment blind spots | M0 |
| Env vars not validated | Runtime crashes | M0 |
| Client has no shadcn, auth client, API client, or route groups | Rebuild needed | M0/M2/M3 |
| `branch.interface.ts` lacks timestamps | Type gaps | M1 |

### 4.3 Low

| Finding | Recommendation |
|---|---|
| Inconsistent file naming (`*.interface.ts` vs `*.types.ts`) | Pick one convention; keep `*.interface.ts` for now |
| No Prettier config | Add in M0 |
| No `.env.example` | Add in M0 |
| No API versioning docs | Covered by `API_DESIGN.md` |
| No OpenAPI | Add in M3/M7 |
| Next 16 `proxy.ts` must live at `src/proxy.ts` when using `src/` | Document in M0; do not create root `proxy.ts` alongside `src/` |

> Existing uncommitted work in `parcelpro-server` should be committed or stashed before M0 to avoid accidental loss.

---

## 5. Open Decisions

### 5.1 Must Answer Before M0/M1

| ID | Question | Why it matters | Recommended default |
|---|---|---|---|
| Q1 | Two repos or root monorepo? | Folder moves, git history, shared contracts | Monorepo |
| Q2 | CommonJS or ESM for the server? | Better Auth integration | ESM |
| Q3 | Is home pickup required, or only branch drop-off? | Booking + state machine | Branch drop-off only |
| Q4 | Must every destination have a branch? | Parcel schema/API | Yes |
| Q5 | Direct branch-to-branch routing or hubs? | State machine | Direct in MVP |
| Q6 | What happens when measured weight differs? | Pricing/refund flow | Admin reprice with audit |
| Q7 | Maximum weight and dimensions? | Validation/pricing | 50 kg, no volumetric |
| Q8 | Official parcel categories? | Enum/UI | Proposed list |
| Q9 | COD remittance/payout to sender? | Payment model | No payout in MVP |
| Q10 | Refund policy (full/partial, fees)? | Cancellation/refund flow | Full refund before receipt; duplicate/late captures refunded in full |
| Q11 | Can admin cancel `OUT_FOR_DELIVERY`? | State machine | No |
| Q12 | Failed delivery attempts/returns? | Workflow | 3 attempts, then admin decision |
| Q13 | Multiple admins / super-admin? | Role model | Multiple admins, no super-admin |
| Q14 | Is email verification required before booking? | Auth UX | Yes |
| Q15 | Session lifetime? | Security/UX | 7 days |
| Q16 | Are phone numbers unique per user? | Schema/index | Yes |
| Q17 | Employee ID format? | Validation | `EMP-####` |
| Q18 | Location data source? | Seed/validation | Static JSON or seeded collection |
| Q19 | Audit log retention? | Storage/privacy | 2 years |
| Q20 | Payment window before expiry? | Jobs/state | Gateway session 1 hour; unpaid booking 24 hours |

### 5.2 Can Defer to a Later Milestone

| ID | Question | Recommended default |
|---|---|---|
| Q21 | SMS/email notifications? | Email only in MVP |
| Q22 | Invoice/receipt PDF? | Defer |
| Q23 | Reports/CSV export? | Basic dashboard first |
| Q24 | Customer saved addresses? | Defer |
| Q25 | Delivery OTP/signature? | Defer |
| Q26 | Insurance/declared value pricing? | No |
| Q27 | Bangla localization? | English MVP |
| Q28 | Operator counter booking? | Optional in M5 |
| Q29 | Admin impersonation? | Disabled |
| Q30 | 2FA for admins? | Later |
| Q31 | Redis/queue now? | Later |
| Q32 | Which email provider? | Resend or SMTP |
| Q33 | SSLCommerz sandbox credentials? | Needed before M6 |
| Q34 | Google OAuth credentials? | Needed before M2 |
| Q35 | Production domains? | Needed before M9 |
| Q36 | Auto-refund duplicate/late verified payments, or admin approval? | Admin approval with audit |

---

## 6. Decision Log

| Date | ADR | Status | Notes |
|---|---|---|---|
| 2026-12-08 | ADR-001 … ADR-028 | Proposed | Initial planning package |

---

## 7. Approval Request

Please reply with:

1. **Approved / change requested** for each ADR, or a blanket approval.
2. **Answers to Q1–Q20** (the blocking questions).
3. **Confirmation of assumptions A1–A30** in `PROJECT_OVERVIEW.md`.
4. **Permission** for any folder moves or `.git` changes (ADR-020).
5. **Approval to begin M0** (foundations only, no feature code).

Until then, no application source code will be written.
