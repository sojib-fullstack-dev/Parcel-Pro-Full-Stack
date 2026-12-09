# ParcelPro — Development Roadmap

> **Status:** Planning only. Implementation starts only after the approval checklist in `PROJECT_OVERVIEW.md` is complete.
> **Estimates:** Rough, for a beginner working 2–4 focused hours per day. They include learning, testing, and review time — not just typing.

---

## 1. Delivery Principles

1. **One milestone at a time.** Each milestone ends with a demo, tests, and documentation.
2. **Backend first, then the UI that consumes it.** The API is the contract.
3. **No feature without authorization.** Every new endpoint ships with role/ownership tests.
4. **No feature without a state guard.** Parcel actions are validated server-side.
5. **Small, reviewable changes.** Prefer multiple small commits/PRs over one large drop.
6. **Definition of Done is mandatory.** A milestone is not "done" because the happy path works.
7. **Security is continuous.** Not a single phase at the end.
8. **No secrets in code.** Ever.

---

## 2. Milestone Overview

| Milestone | Theme | Estimate | Depends on |
|---|---|---|---|
| M0 | Foundations, cleanup, repo strategy | 2–3 days | Approval |
| M1 | Database models, indexes, seed | 4–6 days | M0 |
| M2 | Authentication + RBAC | 5–7 days | M1 |
| M3 | Public site, branches, quote, tracking | 4–6 days | M2 |
| M4 | Customer booking + dashboard | 6–8 days | M3 |
| M5 | Operator workflows | 6–8 days | M4 |
| M6 | SSLCommerz integration | 5–7 days | M5 |
| M7 | Admin dashboard, reports, audit | 6–8 days | M6 |
| M8 | Hardening, testing, security | 5–7 days | M7 |
| M9 | Deployment and launch | 3–5 days | M8 |

**Total:** roughly **10–12 weeks part-time**. Full-time would be faster, but do not compress the testing/security milestones.

---

## 3. Milestones in Detail

### M0 — Foundations and Cleanup

**Goal:** A clean, reproducible base before adding features.

**Tasks:**

- [ ] Decide repository strategy (two repos vs root monorepo) — see ADR-020.
- [ ] Decide server module system (CommonJS vs ESM) — see ADR-019.
- [ ] Add root `README.md`, `.editorconfig`, `.gitignore`, `.env.example`.
- [ ] Set up formatting/linting (Prettier + ESLint) for both apps.
- [ ] Server:
  - [ ] Remove unused imports (`node:console`, `node:sqlite`).
  - [ ] Remove the duplicate `/` route in `server.ts` and the unused `port`.
  - [ ] Add Zod-validated env loading; fail fast on missing vars.
  - [ ] Add structured logging (`pino`) with redaction and request IDs.
  - [ ] Add typed error classes and a correct global error handler.
  - [ ] Add `helmet`, CORS allowlist, body size limit, global rate limit.
  - [ ] Add 404 handler, `X-Request-Id` response header, `Cache-Control: no-store` for private routes, and `/health/live`, `/health/ready`.
  - [ ] Add graceful shutdown.
  - [ ] Add a test runner (Vitest) with one smoke test.
- [ ] Client:
  - [ ] Initialize shadcn/ui and base theme.
  - [ ] Add app shell (navbar/footer), `error.tsx`, `not-found.tsx`, `loading.tsx`, `verify-email`, payment-result, privacy, and terms pages.
  - [ ] Add typed API client skeleton and auth client skeleton.
  - [ ] Add basic lint/typecheck scripts.
- [ ] CI: lint, typecheck, test, build on every push.
- [ ] Document local setup (ports, MongoDB replica set, env).

**Acceptance criteria:**

- Both apps start with one command each.
- `/health/ready` returns success when MongoDB is reachable.
- CI is green on a fresh clone.
- No secrets are committed.
- Existing branch module still works or is intentionally removed/replaced with approval.

**Risks:** scope creep during cleanup; breaking the user's existing uncommitted branch work. **Mitigation:** commit/stash existing work first; keep cleanup mechanical.

---

### M1 — Database Models, Indexes, Seed

**Goal:** Implement the approved schema with validation and indexes.

**Tasks:**

- [ ] Shared enums and constants (roles, statuses, categories, route types).
- [ ] Branch model: `isActive`, `division`, normalization, timestamps, indexes, validation.
- [ ] User projection model (read-only; never writes Better Auth collections) + Better Auth additional-field plan.
- [ ] Parcel model: sender/receiver snapshots, `originDistrict`/`destinationDistrict` snapshots, pricing subdocument, cancellation/delivery subdocuments, `deliveryAttempts`, status fields.
- [ ] Tracking history model + append-only hooks.
- [ ] Payment model + `providerTranId`, `originalPaymentId`, `REFUND_PENDING`, unique indexes.
- [ ] Pricing rule model + one-active-rule constraint.
- [ ] Audit log model + append-only hooks.
- [ ] Idempotency key model + TTL.
- [ ] Location seed data (or shared static JSON).
- [ ] Index creation script (`ensure-indexes`), including the app indexes on Better Auth's `user` collection (`role`, `branchId`, `phone`, `employeeId`) without altering auth fields.
- [ ] Seed script: admin, branches, pricing rule v1.
- [ ] Schema unit tests (validation, required fields, enums).
- [ ] Integration test for unique indexes (duplicate tracking ID, duplicate payment).

**Acceptance criteria:**

- Seed script is idempotent.
- Invalid documents are rejected with clear errors.
- Unique indexes exist and are verified by tests.
- `explain()` confirms the main queries use indexes.
- No model contains auth/password fields.

**Risks:** Mongo transactions failing on a standalone local DB. **Mitigation:** use Atlas or a Docker replica set.

---

### M2 — Authentication and RBAC

**Goal:** Real signup/login and server-enforced roles.

**Tasks:**

- [ ] Better Auth instance with MongoDB adapter, secret, base URL, trusted origins.
- [ ] Email/password provider + email verification + password reset.
- [ ] Google OAuth provider + account linking policy.
- [ ] Admin plugin configured with `CUSTOMER` default and `ADMIN` admin role.
- [ ] Additional fields: `phone` (client-writable for own profile, normalized to E.164), `employeeId` and `branchId` (not client-writable).
- [ ] Mount auth handler before body parsers.
- [ ] `requireAuth` (session + banned check), `requireRole`, and branch-scope helpers.
- [ ] Admin service: create operator, reassign, deactivate, ban/unban.
- [ ] Last-admin guard.
- [ ] Audit logging for role/branch/ban changes.
- [ ] Frontend: register, login, Google button, verify, forgot/reset, logout.
- [ ] `src/proxy.ts` optimistic route guards + server-side layout checks; Server Components forward the session cookie explicitly.
- [ ] Auth client and session hook.
- [ ] Tests: role matrix, IDOR, banned users, session expiry, OAuth linking.

**Acceptance criteria:**

- A customer can register, verify, log in, and log out.
- Google login creates a `CUSTOMER`.
- An admin can create an operator tied to one branch.
- An operator cannot access another branch's data.
- A banned user's sessions are revoked.
- The last admin cannot be demoted.
- No protected API is reachable without a valid session.

**Risks:** cross-origin cookies, Better Auth version differences, ESM/CJS interop. **Mitigation:** same-site domains, ESM migration, integration tests with a real cookie jar.

---

### M3 — Public Site, Branches, Quote, Tracking

**Goal:** A useful public website backed by real data.

**Tasks:**

- [ ] Marketing pages (home, services, pricing, FAQ, contact).
- [ ] Branch locator (district/area filter, active only).
- [ ] Quote calculator using the real pricing engine.
- [ ] Public tracking page + sanitized projection.
- [ ] Public API endpoints + rate limits.
- [ ] SEO metadata, Open Graph, accessible forms.
- [ ] Tests: pricing examples, PII leakage, rate limits, inactive branches excluded.

**Acceptance criteria:**

- Quote results match every worked example in `PARCEL_WORKFLOW.md`.
- Public tracking shows no PII.
- Inactive branches never appear in booking/quote dropdowns.
- Rate limits return 429 with `Retry-After`.
- Pages are responsive and keyboard-accessible.

**Risks:** pricing drift between client and server. **Mitigation:** server quote endpoint is the only source; client never computes the final price.

---

### M4 — Customer Booking and Dashboard

**Goal:** A customer can book, pay (mock first), and manage parcels.

**Tasks:**

- [ ] Booking form with sender/receiver snapshots and validation.
- [ ] Server-side price computation + pricing snapshot.
- [ ] Tracking ID generation with collision retry.
- [ ] Initial tracking entry in a transaction.
- [ ] Prepaid and COD booking flows.
- [ ] Dashboard: summary cards, parcel list, filters, detail timeline.
- [ ] Cancel before receipt.
- [ ] Payment initiation with a **mock provider** first (no real gateway yet); set parcel `paymentStatus = PENDING` and allow retry from `PENDING`/`FAILED`.
- [ ] Payment retry.
- [ ] Payment history.
- [ ] Profile update (name/phone).
- [ ] Idempotency implementation + tests.
- [ ] Ownership tests (cross-customer access denied).

**Acceptance criteria:**

- A prepaid booking reaches `PENDING_PAYMENT` and a mock payment moves it to `BOOKED`.
- A COD booking reaches `BOOKED` directly.
- Customer cancellation works only in allowed states.
- A customer cannot see or cancel another customer's parcel.
- Refreshing or double-submitting the booking does not create duplicates.
- Tracking timeline is accurate.

**Risks:** form complexity, price tampering, duplicate submissions. **Mitigation:** shared Zod schemas, idempotency keys, server-side price only.

---

### M5 — Operator Workflows

**Goal:** Operators can move parcels through the full lifecycle.

**Tasks:**

- [ ] Operator dashboard and branch queue.
- [ ] Scan/search by tracking ID.
- [ ] Receive, dispatch, arrive, out for delivery, deliver.
- [ ] Failed delivery attempt with `deliveryAttempts` increment and max-attempt guard.
- [ ] COD collection with change calculation.
- [ ] Branch-scope enforcement in every query/action.
- [ ] Atomic conditional transitions + 409 handling.
- [ ] Tracking entries for every action.
- [ ] Tests: full lifecycle, cross-branch denial, concurrent scans, COD guard.

**Acceptance criteria:**

- A parcel can go from `BOOKED` to `DELIVERED` entirely through the UI.
- A COD parcel cannot be delivered without sufficient cash.
- Two simultaneous scans produce one success and one conflict.
- An operator cannot act on another branch's parcel.
- Every action appears in the timeline.

**Risks:** state machine bugs, race conditions, COD accounting. **Mitigation:** table-driven state machine, integration tests, transactions.

---

### M6 — SSLCommerz Integration

**Goal:** Real sandbox payments with secure verification.

**Tasks:**

- [ ] SSLCommerz sandbox credentials and configuration.
- [ ] Payment session creation adapter with a unique server-generated `providerTranId`.
- [ ] Redirect success/fail/cancel pages (UX only).
- [ ] IPN endpoint with `express.urlencoded` parsing and server-to-server validation.
- [ ] Amount/currency/store validation.
- [ ] Idempotent IPN handling + duplicate protection; duplicate/late captures become `REFUND_PENDING`, never a second `SUCCESS`.
- [ ] Late payment/refund path for cancelled **and delivered** parcels.
- [ ] Reconciliation job for stuck `PENDING` payments.
- [ ] Payment retry flow.
- [ ] Refund flow (if supported by the account) with `Idempotency-Key`, `originalPaymentId`, and audit.
- [ ] Sandbox end-to-end tests, including forged IPN.

**Acceptance criteria:**

- Sandbox success, failure, and cancellation all behave correctly.
- A forged or mismatched IPN never marks a parcel paid.
- A duplicate IPN does not double-credit.
- A retry after failure succeeds.
- A late payment for a cancelled or delivered parcel is recorded as `REFUND_PENDING` and queued for refund.
- No card data is stored.

**Risks:** gateway documentation/API changes, sandbox instability, webhook reachability. **Mitigation:** adapter isolation, request/response logging with redaction, ngrok/tunnel for local IPN testing, reconciliation job.

---

### M7 — Admin Dashboard, Reports, Audit

**Goal:** Admins can operate the platform and see the truth.

**Tasks:**

- [ ] Branch management (create/update/deactivate/reactivate).
- [ ] Operator management (create/reassign/deactivate/reactivate).
- [ ] User management (list/detail, ban/unban, role change, revoke sessions).
- [ ] All-parcels view with filters.
- [ ] Post-receipt cancellation with reason + audit.
- [ ] Payments list, COD outstanding, refund queue (`REFUND_PENDING`).
- [ ] Refund processing with `Idempotency-Key`, `originalPaymentId`, and audit.
- [ ] Pricing rule management (versioned).
- [ ] Reports: overview, volume, revenue, COD, branch performance.
- [ ] Audit log viewer.
- [ ] Last-admin and self-demotion guards.
- [ ] Tests: permissions, report accuracy, audit entries.

**Acceptance criteria:**

- Only admins can access admin routes.
- Reports match source data for a seeded date range.
- Every sensitive admin action creates an audit entry.
- Deactivating a branch blocks new bookings but preserves history.
- Pricing changes do not alter existing parcels.

**Risks:** slow aggregate queries, incorrect KPI definitions. **Mitigation:** indexes, date-range limits, documented metric definitions, `explain()` review.

---

### M8 — Hardening, Testing, Security

**Goal:** Confidence before launch.

**Tasks:**

- [ ] Unit coverage for pricing, state machine, money/weight helpers.
- [ ] Integration coverage for every protected route and role.
- [ ] E2E tests: register → book → pay → operator lifecycle → deliver.
- [ ] E2E tests: duplicate IPN, late capture after cancellation/delivery, refund lifecycle.
- [ ] IDOR and branch-scope penetration tests.
- [ ] Rate-limit and abuse tests.
- [ ] Input fuzzing for booking/payment endpoints.
- [ ] Dependency audit and lockfile review.
- [ ] Security headers, CSP, cookie flags, `Cache-Control: no-store`, and `X-Request-Id` verification.
- [ ] Log redaction review.
- [ ] Error monitoring (Sentry) + alerts.
- [ ] Performance smoke test (e.g., 100 concurrent tracking requests).
- [ ] Accessibility audit (keyboard, labels, contrast).
- [ ] Backup/restore drill.
- [ ] Documentation update.

**Acceptance criteria:**

- Critical flows have E2E coverage.
- No high/critical dependency vulnerabilities without a documented exception.
- No PII/secrets in logs.
- Rate limits and IDOR tests pass.
- Restore from backup is demonstrated.
- Lighthouse/accessibility targets met (proposed ≥ 90 for key pages).

**Risks:** time pressure to skip security. **Mitigation:** treat this milestone as non-negotiable.

---

### M9 — Deployment and Launch

**Goal:** A stable production deployment.

**Tasks:**

- [ ] MongoDB Atlas: cluster, users, IP allowlist, backups.
- [ ] API host: env vars, health checks, autoscaling/restart policy.
- [ ] Vercel: client env vars, domains, preview settings.
- [ ] DNS: `app.` and `api.` subdomains, HTTPS.
- [ ] SSLCommerz production credentials + IPN URL.
- [ ] Google OAuth production redirect URI.
- [ ] Email provider production domain (SPF/DKIM).
- [ ] CI/CD pipeline with migrations/index creation.
- [ ] Monitoring, uptime alerts, log retention.
- [ ] Runbook: deploy, rollback, rotate secrets, restore DB, handle stuck payments, duplicate/late captures, and refunds.
- [ ] Production smoke test with a real low-value transaction (if allowed).
- [ ] Go-live checklist sign-off.

**Acceptance criteria:**

- Production health checks pass.
- A real end-to-end sandbox/production test succeeds.
- IPN reaches production and is verified.
- Backups and alerts are active.
- Rollback is documented and tested.
- No debug mode, seed data, or test credentials in production.

**Risks:** DNS/cookie issues, OAuth redirect mismatch, IPN blocked by firewall. **Mitigation:** staging environment, same-site domains, pre-launch checklist.

---

## 4. Definition of Done

A task is done only when:

- [ ] Acceptance criteria are met.
- [ ] TypeScript compiles with strict mode.
- [ ] Lint passes.
- [ ] Unit/integration tests are added and pass.
- [ ] Authorization is enforced and tested.
- [ ] Input validation is present.
- [ ] Errors use the standard envelope and codes.
- [ ] No secrets or PII in logs.
- [ ] Documentation is updated (API/schema/decision).
- [ ] Code is reviewed (or self-reviewed against this checklist for solo work).
- [ ] A short demo is recorded or described.

---

## 5. Testing Strategy

| Layer | Tool | What to test |
|---|---|---|
| Unit | Vitest | Pricing, weight/money helpers, state machine table, validators |
| Integration | Vitest + Supertest + mongodb-memory-server | Routes, auth, RBAC, transactions, indexes |
| Contract | OpenAPI + schema checks | Request/response shapes |
| E2E | Playwright | Register → book → pay → operator flow → deliver |
| Security | Manual + automated | IDOR, branch scope, rate limits, CSRF/CORS, PII leakage |
| Payment | Sandbox | Success/fail/cancel/IPN replay/amount mismatch |
| Performance | k6/autocannon (later) | Tracking and booking under load |

**Minimum targets (proposed):**

- 80% line coverage on `pricing`, `parcel.state`, `payment` services.
- 100% of protected routes have at least one authorization test.
- Every state transition has a positive and negative test.

---

## 6. Risk Register

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Scope creep (pickup, returns, SMS, mobile) | High | High | Enforce non-goals; park ideas in a backlog |
| Payment sandbox issues | Medium | High | Adapter isolation, mock provider first, reconciliation |
| Cross-origin cookie problems | Medium | High | Same-site domains, integration tests with cookies |
| MongoDB transactions unavailable locally | Medium | Medium | Atlas or Docker replica set |
| ESM/CJS interop with Better Auth | Medium | Medium | Decide early, migrate in M0 |
| State machine bugs | Medium | High | Table-driven transitions + tests |
| COD cash discrepancies | Medium | High | Atomic delivery+payment, audit, daily reconciliation |
| PII leakage in tracking/logs | Medium | High | Dedicated projection, redaction, tests |
| Duplicate payments | Low | High | Idempotency + unique indexes + IPN dedupe |
| Admin lockout (no active admin) | Low | High | Last-admin guard, seeded recovery procedure |
| Report query performance | Medium | Medium | Indexes, date limits, caching later |
| Beginner underestimation | High | Medium | Milestones, buffers, no deadline pressure |
| Dependency breaking changes (Next 16/Better Auth) | Medium | Medium | Pin versions, read bundled docs, upgrade deliberately |

---

## 7. Working Rhythm

For each milestone:

1. **Plan:** confirm scope and acceptance criteria.
2. **Branch:** one feature branch per milestone or smaller.
3. **Build:** backend → tests → frontend → tests.
4. **Review:** self-review checklist + `git diff` read-through.
5. **Demo:** run the acceptance scenario end-to-end.
6. **Document:** update relevant docs and decisions.
7. **Commit:** small, descriptive commits; no secrets.
8. **Retrospective:** what was slow, what to change next.

**Commit message examples:**

```text
feat(parcel): add booking with server-side pricing
fix(auth): mount Better Auth before json parser
test(parcel): cover concurrent receive conflict
docs(api): document payment retry endpoint
```

---

## 8. Progress Tracker

| Milestone | Status | Started | Completed | Notes |
|---|---|---|---|---|
| Approval | ⏳ In progress | — | — | Awaiting answers to open questions |
| M0 Foundations | ⬜ Not started | — | — | |
| M1 Database | ⬜ Not started | — | — | |
| M2 Auth/RBAC | ⬜ Not started | — | — | |
| M3 Public site | ⬜ Not started | — | — | |
| M4 Customer | ⬜ Not started | — | — | |
| M5 Operator | ⬜ Not started | — | — | |
| M6 Payments | ⬜ Not started | — | — | |
| M7 Admin | ⬜ Not started | — | — | |
| M8 Hardening | ⬜ Not started | — | — | |
| M9 Launch | ⬜ Not started | — | — | |

---

## 9. Immediate Next Step

**Do not start M0 yet.** First:

1. Read the eight planning documents.
2. Answer the open questions in `TECHNICAL_DECISIONS.md`.
3. Approve or correct the assumptions in `PROJECT_OVERVIEW.md`.
4. Approve the schema, role matrix, and state machine.
5. Choose the repository strategy and server module system.

After approval, M0 begins with cleanup and foundations — not feature code.
