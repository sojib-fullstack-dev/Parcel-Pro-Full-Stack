# ParcelPro — Authentication and Authorization

> **Status:** Proposed. No auth code has been written.
> **Library:** Better Auth (email/password + Google OAuth)
> **Related:** `SYSTEM_ARCHITECTURE.md`, `API_DESIGN.md`, `TECHNICAL_DECISIONS.md`

---

## 1. Two Separate Questions

| Question | Name | Answered by |
|---|---|---|
| Who are you? | Authentication | Better Auth session |
| What are you allowed to do? | Authorization | Role + ownership + branch scope |

A valid session is **not** permission. Every protected operation must answer both questions on the server.

---

## 2. Why Better Auth Lives in the Express API

### Recommended: one auth authority in `parcelpro-server`

```mermaid
flowchart LR
    B[Browser] -->|1. sign in| N[Next.js UI]
    N -->|2. auth client request| A[Express + Better Auth]
    A -->|3. session cookie| B
    B -->|4. API request + cookie| A
    A -->|5. verify session| DB[(MongoDB)]
    A -->|6. authorize role/branch| S[Service]
```

**Reasons:**

1. The API is the security boundary. Authorization checks live next to the data they protect.
2. There is one auth configuration, not one in Next and one in Express.
3. Session verification is local (`auth.api.getSession`), with no extra network hop.
4. Express owns all business rules, so role/branch checks cannot be bypassed by calling the API directly.
5. Next.js remains a UI client; it never connects to MongoDB.

**Trade-off:** cookies cross origins. We solve this with same-site domains and an explicit CORS allowlist (§6).

### Rejected alternative: Better Auth inside Next.js

- Express would have to trust Next.js or call back to it on every request.
- Two auth runtimes risk configuration drift.
- Direct API calls would still need their own verification path.

---

## 3. Better Auth Data Model

Better Auth owns these collections:

| Collection | Purpose |
|---|---|
| `user` | Identity, email, name, image, role, ban state, app fields |
| `account` | Email/password credential, Google account link |
| `session` | Active sessions and expiry |
| `verification` | Email verification and password reset tokens |

**We do not create** `User` with `password`, `refreshToken`, or `resetToken` fields. That would duplicate Better Auth and create security bugs.

### 3.1 Application fields on `user`

| Field | Type | Client-writable? | Notes |
|---|---|---|---|
| `name` | string | Yes (own profile) | 2–80 chars |
| `email` | string | No (auth flow only) | Unique, verified |
| `phone` | string | Yes (own profile) | E.164; unique partial index |
| `role` | enum | **No** | `CUSTOMER`, `OPERATOR`, `ADMIN`; admin-only |
| `employeeId` | string | **No** | Admin-only; required for operators |
| `branchId` | string | **No** | Admin-only; required for operators |
| `banned` | boolean | **No** | Admin plugin |
| `banReason` | string | **No** | Admin plugin |
| `banExpires` | date | **No** | Admin plugin |

> Better Auth's `additionalFields` supports `input: false` for fields that must not be accepted from the client. Use it for `employeeId` and `branchId`; the admin plugin already protects `role` and ban fields. Update all of them only through server-side admin services.

> `phone` is client-writable for the user's own profile, but it must be normalized to E.164 before save. Uniqueness is enforced by a partial index created by `ensure-indexes`, not assumed from `additionalFields`.

### 3.2 Illustrative configuration (not implementation)

```ts
// Illustrative only — exact option names must be verified against the
// installed Better Auth version before coding.
betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: [env.CLIENT_URL],
  database: mongodbAdapter(db),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await mail.sendPasswordReset(user.email, url);
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await mail.sendVerification(user.email, url);
    },
  },
  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    },
  },
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"], // only verified Google emails
    },
  },
  user: {
    additionalFields: {
      phone:      { type: "string", required: false, input: true },
      employeeId: { type: "string", required: false, input: false },
      branchId:   { type: "string", required: false, input: false },
    },
  },
  plugins: [
    admin({
      defaultRole: "CUSTOMER",
      adminRoles: ["ADMIN"],
      impersonation: { enabled: false }, // proposed for MVP
    }),
  ],
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24,     // refresh once per day
    cookieCache: { enabled: false }, // role/branch changes take effect immediately
  },
  rateLimit: { enabled: true },
});
```

**Caveats to verify at implementation time:**

- The admin plugin's role field and `defaultRole`/`adminRoles`/`impersonation` option names.
- Whether `additionalFields` supports `unique`/index creation in the installed version. If not, create the app indexes with the `ensure-indexes` script.
- Whether `requireEmailVerification`, `sendVerificationEmail`, `sendResetPassword`, and `revokeSessionsOnPasswordReset` are the exact option names.
- The exact `session.cookieCache` shape; disable it so role/branch changes take effect immediately.
- Mongo adapter collection naming (`user` vs `users`).
- Cookie names and attributes (including the `__Secure-` prefix in production).
- `toNodeHandler` and `fromNodeHeaders` import paths.
- Whether a `databaseHooks.user.create.before` hook is available for normalizing `phone` and enforcing role/branch invariants.

---

## 4. Mounting in Express

Order matters:

```text
app.use(cors({ origin: allowlist, credentials: true }))
app.use(requestId)
app.use(helmet())
app.use(rateLimit)

// Better Auth BEFORE body parsers
app.all("/api/auth/*splat", toNodeHandler(auth))

app.use(express.json({ limit: "100kb" }))
app.use("/api/v1", apiRouter)
app.use(notFound)
app.use(globalErrorHandler)
```

> Express 5 uses `path-to-regexp` v8. The wildcard syntax is `*splat`, not `*`. Confirm against the installed Express version.

### 4.1 Session Middleware

```text
requireAuth(req, res, next):
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers)
  })
  if (!session) throw AuthenticationError
  if (session.user.banned) throw AuthorizationError   // do not rely on the library alone
  req.auth = { user: session.user, session: session.session }
  next()
```

- Cache the result on `req` for the request lifetime.
- Never read the role from a request body, query, or header.
- Cast `user.id` to `ObjectId` only when querying app collections.
- For sensitive actions (role change, refund, ban), re-read the user from the database or disable session cookie caching.
- Booking and payment initiation must also check `emailVerified` (assumption A13).

### 4.2 Role Middleware

```text
requireRole("ADMIN")
requireRole("OPERATOR", "ADMIN")
```

Role checks are coarse. Ownership and branch checks belong in the service layer.

### 4.3 Server-Side Fetching from Next.js

Server Components do **not** forward browser cookies automatically. When a Server Component or Server Action calls the API:

- Read the incoming cookie with `await cookies()` (Next 16 `cookies()` is async).
- Forward it explicitly in the `Cookie` header of the server-side `fetch`.
- Never place the session token in client JavaScript, props, or a `NEXT_PUBLIC_*` variable.

The optimistic `proxy.ts` guard only checks that a session cookie exists. It is not authorization and must never be the only check for a protected page. With the recommended `src/` layout, the file is `src/proxy.ts` (Next 16 replaces `middleware.ts`).

---

## 5. Authentication Flows

### 5.1 Customer Registration (Email + Password)

1. Customer submits name, email, password.
2. Better Auth creates `user` + `account` (credential) + sends verification email.
3. Default role is `CUSTOMER`; `branchId`/`employeeId` are absent.
4. Customer verifies email.
5. Customer signs in; session cookie is set.
6. Customer completes phone in the profile before booking (proposed).

**Rules:**

- Password minimum length 8–12, checked against a breached-password list if available.
- Email is normalized to lowercase and unique.
- Do not reveal whether an email exists during login/reset (generic messages).
- Rate-limit signup and login.
- **Verification behavior:** with `requireEmailVerification: true`, Better Auth blocks sign-in until the email is verified, which is stricter than "verified before booking." If unverified users should be able to log in and browse, set it to `false` and enforce `emailVerified` at booking and payment initiation instead. Choose one model and test it; do not rely on both implicitly.

### 5.2 Google Sign-In

1. Frontend calls `signIn.social({ provider: "google", callbackURL })`.
2. Better Auth redirects to Google.
3. Google redirects to `BETTER_AUTH_URL/api/auth/callback/google`.
4. Better Auth creates or links the account.
5. Default role is `CUSTOMER`.
6. Session cookie is set; frontend redirects to the dashboard.

**Account linking:**

- Link only when the provider email is verified.
- Do not auto-link an unverified email to an existing password account.
- If a user signs up with email/password and later uses Google with the same verified email, link to the same `user` record.

### 5.3 Operator Creation (Admin Only)

1. Admin submits name, email, phone, employee ID, branch.
2. Server validates branch is active and IDs are unique.
3. Server calls Better Auth's admin create-user API with role `OPERATOR`, `branchId`, `employeeId`.
4. Better Auth sends an invite/reset email.
5. Operator sets a password and signs in.
6. Operator's session includes `branchId`; all queries are scoped to it.

**Rules:**

- No public operator signup.
- Admin cannot create an operator without a branch.
- If Better Auth requires separate create-user, set-role, and additional-field calls, compensate on partial failure so no half-created operator remains active.
- Creating an operator writes an audit log.
- Reassigning an operator changes `branchId` and revokes existing sessions (or forces refresh).
- Deactivating an operator bans the user and revokes sessions; their historical tracking entries remain.

### 5.4 Admin Bootstrap

- Admin is created by an idempotent seed script using an environment-provided email/password.
- No public admin signup.
- The seed script forces a password change on first login (or uses a reset link).
- The last active admin cannot be demoted, banned, or deleted.

### 5.5 Session Lifecycle

| Event | Behavior |
|---|---|
| Login | New session; cookie set |
| Request | Session verified; user loaded |
| Daily use | Session expiry extended (`updateAge`) |
| Logout | Current session revoked; cookie cleared |
| Password change | Revoke other sessions (recommended) |
| Role change | Revoke sessions or force refresh |
| Ban | Revoke all sessions |
| Expiry | 401 `SESSION_EXPIRED`; client redirects to login |

**Cookie attributes (production):**

```text
HttpOnly: true
Secure: true
SameSite: Lax        (same-site subdomains)
Path: /
Domain: host-only or .parcelpro.com (only if required)
```

If the client and API are on different sites, use `SameSite=None; Secure` and expect third-party-cookie restrictions. Prefer same-site deployment.

---

## 6. CORS, CSRF, and Origin Trust

### 6.1 CORS

```text
origin: [CLIENT_URL]        // exact, no trailing slash
credentials: true
methods: GET, POST, PATCH, DELETE, OPTIONS
allowedHeaders: Content-Type, Idempotency-Key
```

- Never `*` with credentials.
- Reject unknown origins.
- Allow only HTTPS in production.

### 6.2 CSRF

- Better Auth validates the `Origin` header for state-changing auth requests.
- Session cookie is `SameSite=Lax`, which blocks most cross-site POSTs.
- All state-changing API routes require `Content-Type: application/json` (except the gateway IPN, which is verified separately).
- Do not add a custom CSRF token unless a concrete gap is found; layered origin checks + SameSite + JSON-only are sufficient for this architecture.
- Treat the CORS/Origin allowlist as the **primary** CSRF control. `SameSite=Lax` is defense in depth, not a substitute: all `*.parcelpro.com` subdomains are same-site.
- The IPN endpoint is exempt from CSRF because it is server-to-server and verified by SSLCommerz validation.

### 6.3 Trusted Origins

- `trustedOrigins` must include the exact client origin(s), including preview deployments if used.
- Do not use wildcards for production.
- Keep a separate list for development and preview; a compromised preview origin must not become a production trust anchor.

---

## 7. Authorization Model

### 7.1 Roles

| Role | Description |
|---|---|
| `CUSTOMER` | Owns parcels and payments; can book, pay, cancel before receipt |
| `OPERATOR` | Belongs to one branch; moves parcels at that branch |
| `ADMIN` | Platform-wide management and exception handling |

`VISITOR` is not a role; it is an unauthenticated request.

All role changes are validated against this enum **before** calling a Better Auth admin API. Never pass a raw request string to `setRole`. The admin plugin may accept arbitrary role names; the service layer must reject anything outside the enum.

### 7.2 Permission Matrix

Legend: ✅ allowed, ❌ denied, ◐ allowed only within scope/ownership.

| Capability | Visitor | Customer | Operator | Admin |
|---|---|---|---|---|
| View public pages | ✅ | ✅ | ✅ | ✅ |
| List active branches | ✅ | ✅ | ✅ | ✅ |
| Get price quote | ✅ | ✅ | ✅ | ✅ |
| Track by tracking ID | ✅ | ✅ | ✅ | ✅ |
| Register / login | ✅ | — | — | — |
| View own profile | ❌ | ✅ | ✅ | ✅ |
| Update own name/phone | ❌ | ✅ | ✅ | ✅ |
| Change own role/branch | ❌ | ❌ | ❌ | ❌ |
| Book a parcel | ❌ | ✅ | ◐ counter (optional) | ✅ |
| View own parcels | ❌ | ✅ | ❌ | ✅ |
| View all parcels | ❌ | ❌ | ❌ | ✅ |
| View branch parcels | ❌ | ❌ | ◐ own branch | ✅ |
| Cancel before origin receipt | ❌ | ◐ own parcel | ❌ | ✅ |
| Cancel after origin receipt | ❌ | ❌ | ❌ | ◐ permitted states |
| Initiate prepaid payment | ❌ | ◐ own parcel | ❌ | ❌ |
| View own payments | ❌ | ✅ | ❌ | ✅ |
| View all payments | ❌ | ❌ | ❌ | ✅ |
| Refund payment | ❌ | ❌ | ❌ | ✅ |
| Receive at origin | ❌ | ❌ | ◐ own branch | ✅ |
| Dispatch | ❌ | ❌ | ◐ own branch | ✅ |
| Arrive at destination | ❌ | ❌ | ◐ own branch | ✅ |
| Out for delivery | ❌ | ❌ | ◐ own branch | ✅ |
| Deliver + collect COD | ❌ | ❌ | ◐ own branch | ✅ |
| Create/edit branches | ❌ | ❌ | ❌ | ✅ |
| Deactivate branch | ❌ | ❌ | ❌ | ✅ |
| Create/reassign operators | ❌ | ❌ | ❌ | ✅ |
| Ban/unban users | ❌ | ❌ | ❌ | ✅ |
| Change roles | ❌ | ❌ | ❌ | ✅ |
| Manage pricing rules | ❌ | ❌ | ❌ | ✅ |
| View reports | ❌ | ❌ | ◐ own branch (optional) | ✅ |
| View audit logs | ❌ | ❌ | ❌ | ✅ |

### 7.3 Ownership Rules

- A customer may read or act on a parcel only when `parcel.customerId === session.user.id`.
- A customer may read a payment only when `payment.customerId === session.user.id`.
- Ownership is enforced in the query (`findOne({ _id, customerId })`), not by fetching then comparing in a separate step.
- Return `404` (not `403`) for resources the user is not allowed to know exist, when appropriate.

### 7.4 Branch Scope Rules

- `branchId` comes from the **database user record**, never from the request.
- An operator's queue query includes only parcels where:
  - `currentBranchId = operator.branchId`, or
  - `originBranchId = operator.branchId` and status `BOOKED` (incoming to receive), or
  - `inTransitToBranchId = operator.branchId` and status `IN_TRANSIT` (inbound).
- An operator action validates that the parcel is at the operator's branch **before** changing state.
- Cross-branch actions return `403 BRANCH_MISMATCH`.
- Admin queries may filter by branch but are not restricted by branch.

### 7.5 Enforcement Layers

| Layer | What it enforces | Example |
|---|---|---|
| Route middleware | Authentication + coarse role | `requireRole("OPERATOR")` |
| Service policy | Ownership + branch + state guards | Operator branch equals parcel branch |
| Query scoping | Data isolation | `customerId` in every customer query |
| Database constraints | Final integrity | Unique indexes, enums, required fields |
| UI | UX only | Hiding an admin button |

**Never rely on the UI for security.** A user can call the API directly.

---

## 8. IDOR and Data Leakage Prevention

IDOR = Insecure Direct Object Reference. Example: changing `/api/v1/me/parcels/123` to another customer's ID.

Prevention checklist:

- Every customer query includes `customerId: session.user.id`.
- Every operator query includes the branch scope.
- Every admin route is role-gated.
- ObjectId params are validated before querying.
- Responses use projections; never return raw Mongoose documents.
- Public tracking uses a dedicated projection, not `parcel.toJSON()`.
- Error messages do not reveal whether another user's resource exists.
- Tests explicitly attempt cross-user and cross-branch access.

---

## 9. Operator and Admin Lifecycle

### 9.1 Operator States

```text
INVITED → ACTIVE → (REASSIGNED) → ACTIVE
                  → DEACTIVATED (banned, sessions revoked)
```

- INVITED: user created, password not set.
- ACTIVE: can sign in and act within branch.
- REASSIGNED: branch changed; old branch access ends immediately.
- DEACTIVATED: banned; cannot sign in; history retained.

### 9.2 Admin Safeguards

- At least one active admin must always exist.
- Role changes are audited with before/after values.
- Admin cannot change their own role (recommended).
- Admin cannot ban themself.
- Refunds and post-receipt cancellations require a reason.
- Optional future: two-person approval for large refunds.

### 9.3 Session Invalidation

- On ban: revoke all sessions.
- On role change: revoke all sessions.
- On branch reassignment: revoke all sessions.
- On password change: revoke other sessions.
- On email change: verify the new email before applying.

---

## 10. Audit Logging

Write an audit entry for:

- Login/logout? (optional; auth library logs may suffice)
- Role changes, bans, unbans.
- Operator creation, reassignment, deactivation.
- Branch creation, update, deactivation, reactivation.
- Post-receipt cancellation.
- Refunds.
- Pricing rule creation/activation.
- COD collection adjustments.
- Any admin override.

Each entry stores: actor, role, action, entity, before/after (sanitized), reason, request ID, hashed IP, timestamp.

Audit logs are append-only and visible to admins only.

---

## 11. Threat Model and Controls

| Threat | Control |
|---|---|
| Credential stuffing | Rate limits, breached-password checks, generic errors |
| Brute force | Better Auth rate limits + IP/user throttling |
| Session theft | HTTP-only + Secure cookies, short-ish expiry, revoke on ban |
| CSRF | SameSite, Origin validation, JSON-only APIs |
| XSS | React escaping, no `dangerouslySetInnerHTML`, CSP later |
| CORS misconfiguration | Exact allowlist, no wildcard with credentials |
| IDOR | Ownership in query, branch scope, tests |
| Privilege escalation | Role/branch fields not client-writable; admin-only service |
| Operator insider abuse | Branch scope, audit logs, COD reconciliation, least privilege |
| Payment spoofing | Server-to-server validation, amount/currency checks, IPN dedupe |
| Duplicate payment | Idempotency + unique partial index |
| Tracking enumeration | Random IDs + rate limits |
| Account enumeration | Generic login/reset responses |
| OAuth account takeover | Verified-email linking only, state validation by library |
| Open redirect | Allowlist `callbackURL`/`returnUrl` to known client paths |
| NoSQL injection | Zod + ObjectId casting + no raw query objects |
| Mass assignment | Zod whitelists + `strict: "throw"` |
| Log leakage | Redaction of cookies, tokens, passwords, phone/email |
| Dependency risk | Lockfile, `npm audit`, Dependabot, pinned versions |
| Admin impersonation | Disable or audit Better Auth impersonation in MVP |

---

## 12. Environment and Secrets

| Secret | Where | Never |
|---|---|---|
| `BETTER_AUTH_SECRET` | Server env | Client bundle, logs, repo |
| Google client secret | Server env | Client bundle |
| SSLCommerz store password | Server env | Client bundle |
| SMTP password | Server env | Client bundle |
| IP hash salt | Server env | Client bundle, logs |
| Database URL | Server env | Client bundle |

- Generate `BETTER_AUTH_SECRET` with at least 32 random bytes.
- Rotating the secret invalidates existing sessions; schedule a forced re-login window and communicate it.
- Rotate secrets with a documented procedure.
- `.env` is git-ignored; `.env.example` has placeholders.
- The Next.js client only receives `NEXT_PUBLIC_*` values, which must never be secrets.

---

## 13. Testing Checklist

### Authentication

- [ ] Register with valid/invalid email/password.
- [ ] Duplicate email is rejected without revealing account existence.
- [ ] Email verification is required before booking.
- [ ] Google sign-in creates a customer with role `CUSTOMER`.
- [ ] Google + existing verified email links to one user.
- [ ] Unverified email does not auto-link.
- [ ] Logout clears the session.
- [ ] Expired session returns 401.
- [ ] Banned user cannot sign in and existing sessions are revoked.

### Authorization

- [ ] Visitor cannot access customer/operator/admin routes.
- [ ] Customer cannot read another customer's parcel or payment.
- [ ] Customer cannot call operator/admin actions.
- [ ] Operator cannot read or act on another branch's parcel.
- [ ] Operator cannot change their own branch or role.
- [ ] Admin can access all, but cannot demote the last admin.
- [ ] Raw `status`, `role`, `branchId`, `customerId` fields in request bodies are ignored or rejected.

### Payments/Auth Interaction

- [ ] A customer can retry an unfinished payment.
- [ ] A customer cannot pay for another customer's parcel.
- [ ] A cancelled parcel cannot be marked paid; a late verified capture is recorded as `REFUND_PENDING`.
- [ ] A successful payment cannot be duplicated; a duplicate capture is recorded as `REFUND_PENDING`.
- [ ] A retried IPN for a `REFUND_PENDING`/`REFUNDED` record does not create a second refund.

### Security

- [ ] CORS rejects unknown origins.
- [ ] CSRF-style cross-origin POST is blocked.
- [ ] Rate limits return 429 with `Retry-After`.
- [ ] No secrets in client bundle or logs.
- [ ] Public tracking exposes no PII.

---

## 14. Open Questions

1. Confirm assumption A13: email verification required before **booking** (recommended), or only before prepaid payment?
2. Should customers be able to change their email after signup? If yes, what verification flow?
3. Are multiple admins allowed? Is there a super-admin role?
4. Should operators be able to reset their own password via email?
5. Should admin impersonation be enabled for support? (Proposed: no in MVP.)
6. Should session lifetime be 7 days, 30 days, or "remember me" based?
7. Are preview deployments allowed as trusted origins?
8. Should phone number be required before booking?
9. Do we need 2FA for admins? (Recommended later.)
10. Should operators see customer phone numbers for parcels at their branch? (A29: yes, scoped to at/out-for-delivery/inbound parcels.)
11. What is the policy for a banned user's in-flight parcels?
12. Should the API and client be on the same registrable domain in production? (ADR-005: yes, required for the cookie model.)
