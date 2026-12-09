# ParcelPro — Project Overview

> **Status:** Phase 1 — Requirement Analysis (planning only)
> **Last updated:** 2026-12-08
> **Implementation status:** Not started. No application code will be written until this plan is approved.

---

## 1. What ParcelPro Is

ParcelPro is an online courier management platform. Customers book parcels, pay online (prepaid) or pay cash on delivery (COD), and track their parcels. Branch operators scan and move parcels through a controlled lifecycle. Administrators manage branches, operators, pricing, payments, and reports.

The system has **three authenticated roles** and one unauthenticated actor:

| Actor | Authenticated? | Purpose |
|---|---|---|
| Visitor | No | Browse the public site, calculate delivery fees, track a parcel by tracking ID |
| Customer | Yes | Book parcels, pay, cancel (before hand-over), view history, track |
| Branch Operator | Yes | Receive, dispatch, and deliver parcels at or inbound to their own branch |
| Admin | Yes | Full platform management, reports, exceptions, refunds, audit |

> **Important distinction:** "Visitor" is not a database role. It is simply a request with no session. The database role enum is only `CUSTOMER`, `OPERATOR`, `ADMIN`.

---

## 2. Problem It Solves

A courier business needs one system of record for:

- Who booked a parcel and what is inside it.
- Where the parcel is right now and who handled it.
- How much must be collected and whether it was collected.
- Which branch and operator are responsible at each step.
- What happened historically, in a way that cannot be silently edited.

ParcelPro replaces spreadsheets, phone calls, and ad-hoc payment checks with an auditable workflow.

---

## 3. Goals (MVP)

1. A public website with service information, branch locator, fee calculator, and public tracking.
2. Secure customer registration/login with email + password and Google.
3. End-to-end parcel booking with server-calculated pricing.
4. A strict, auditable parcel state machine.
5. Branch-scoped operator workflows.
6. Prepaid payments through SSLCommerz (sandbox first) with server-side verification.
7. COD collection enforced before delivery completion.
8. Admin management of branches, operators, users, parcels, payments/refunds, pricing, and reports.
9. Role-based access control enforced on the server, not just hidden in the UI.
10. An append-only tracking and audit trail.

## 4. Non-Goals (MVP)

These are explicitly deferred so the first release stays achievable:

- Mobile apps (iOS/Android).
- SMS notifications, live chat, real-time websockets.
- Parcel insurance and claims.
- Return-to-sender workflow (the `RETURNED` status is reserved but not implemented).
- Multi-hop hub routing (MVP assumes direct branch-to-branch movement).
- Home pickup scheduling (MVP assumes customer drop-off at the origin branch).
- Multi-currency, multi-country, multi-tenant.
- Warehouse inventory, route optimization, driver mobile app.
- Bulk CSV import/export.
- Invoice PDF generation (may be added after payments are stable).

---

## 5. Feature Map

### 5.1 Public Website

| Feature | MVP | Notes |
|---|---|---|
| Home, services, about, contact, FAQ | Yes | Marketing content |
| Branch locator (district/area) | Yes | Active branches only |
| Delivery fee calculator | Yes | Same pricing engine as booking |
| Public parcel tracking | Yes | Sanitized projection, rate-limited |
| Customer login/register | Yes | Better Auth |
| Google sign-in | Yes | OAuth via Better Auth |

### 5.2 Customer

| Feature | MVP | Notes |
|---|---|---|
| Dashboard with parcel summary | Yes | Counts by status |
| Profile (name, phone) | Yes | Email change handled by auth flow |
| Book a parcel | Yes | Sender/receiver snapshot, server pricing |
| Prepaid payment + retry | Yes | SSLCommerz sandbox |
| COD booking | Yes | Cash collected at delivery |
| Parcel list + detail + timeline | Yes | Own parcels only |
| Cancel before origin receipt | Yes | Business rule |
| Payment history | Yes | Own payments only |
| Public tracking link | Yes | Shareable tracking ID |

### 5.3 Branch Operator

| Feature | MVP | Notes |
|---|---|---|
| Branch dashboard / queue | Yes | Own branch only |
| Scan or search by tracking ID | Yes | |
| Receive parcel at origin | Yes | Cancellation boundary |
| Dispatch to destination branch | Yes | Direct routing in MVP |
| Receive at destination branch | Yes | |
| Mark out for delivery | Yes | |
| Complete delivery with proof | Yes | COD guard |
| Record COD cash | Yes | Atomic with delivery |
| Failed delivery attempt | Yes | Increments attempt count; returns parcel to destination branch |
| View branch tracking history | Yes | No edit/delete |

### 5.4 Admin

| Feature | MVP | Notes |
|---|---|---|
| Branch create/update/deactivate | Yes | No hard delete |
| Operator create/reassign/deactivate | Yes | One branch per operator |
| View all parcels + filters | Yes | |
| Cancel after origin receipt | Yes | Reason + audit, where permitted |
| Payments list + COD outstanding | Yes | |
| Refund prepaid/duplicate/late payments | Yes | Gateway support dependent; idempotent and audited |
| Pricing rule management | Yes | Versioned |
| Reports and analytics | Yes | Volume, revenue, COD, branch performance |
| Audit log viewer | Yes | Append-only |
| User management (detail, ban/unban, role change, revoke sessions) | Yes | Better Auth admin plugin; last-admin guard |

### 5.5 Platform

| Feature | MVP | Notes |
|---|---|---|
| Role-based authorization | Yes | Route + service + query scoping |
| Append-only tracking/audit | Yes | DB-level restriction recommended |
| Rate limiting | Yes | Auth, tracking, payments |
| Input validation | Yes | Zod schemas |
| Structured logging + request IDs | Yes | No PII/secrets in logs |
| Health checks | Yes | Liveness/readiness |
| Backups and monitoring | Yes | Before production launch |
| CI (lint, typecheck, test, build) | Yes | GitHub Actions |
| OpenAPI docs | Yes | Non-production only |

---

## 6. Core Business Rules (Summary)

Detailed rules live in `PARCEL_WORKFLOW.md`.

### 6.1 Delivery Charge

- Dhaka district → Dhaka district, first 1 kg: **60 BDT**.
- Any other route, first 1 kg: **120 BDT**.
- Each additional chargeable kg: **+20 BDT**.
- Partial kg counts as a full kg (`ceil(weight / 1000)`).
- The server is the source of truth. The client may display a quote but cannot submit a price.

### 6.2 Payment Types

- `PREPAID`: customer pays through SSLCommerz before the booking is confirmed (`BOOKED`); the parcel starts in `PENDING_PAYMENT`.
- `COD`: customer pays cash when the parcel is delivered.

### 6.3 COD Rule

A COD parcel cannot reach `DELIVERED` until:

1. Cash has been recorded by the delivering operator, and
2. The recorded amount is at least `totalPayable`.

The delivery transition and the COD payment record must be committed together.

### 6.4 Cancellation

- Customer: may cancel only before the origin branch receives the parcel.
- After origin receipt: only Admin may cancel, with a reason, where the state machine permits.
- `DELIVERED` and `CANCELLED` are terminal and cannot change; `RETURNED` is reserved and not implemented in MVP.
- Prepaid refunds: full refund when the parcel was never received at origin (A22); after receipt, case-by-case and admin-approved (open).

### 6.5 Branch Rules

- `branchCode` is unique.
- Only active branches can be selected for new bookings.
- Every operator belongs to exactly one branch.
- Operators can only read or act on parcels at, out for delivery from, or inbound to their assigned branch.
- Deactivating a branch does not delete its history or cancel in-flight parcels.

### 6.6 Tracking

- Every movement creates exactly one tracking history entry.
- Entries contain date/time (UTC stored, Asia/Dhaka displayed), location, status, and actor.
- Tracking history is append-only: never edited, never deleted.
- Public tracking exposes only status, location, time, and a safe message. No names, phone numbers, addresses, staff identities, internal IDs, COD amounts, or payment/refund status.

### 6.7 Payment Security

- Never trust the browser success redirect.
- Verify every payment server-to-server with SSLCommerz.
- Prevent duplicate successful payments per parcel and payment type.
- Record duplicate or late verified captures as `REFUND_PENDING`; never as a second `SUCCESS`.
- Allow retrying an unfinished prepaid payment.
- Verify gateway notifications and make them idempotent.

---

## 7. Glossary

| Term | Meaning |
|---|---|
| Parcel | One shipment with one tracking ID |
| Tracking ID | Public, random, non-sequential identifier (e.g., `PP7K2M9QX4T1`) |
| Origin branch | Branch where the customer hands over the parcel |
| Destination branch | Branch responsible for final delivery |
| Current branch | Branch that physically holds the parcel right now (`null` while in transit) |
| Chargeable weight | `ceil(weightGrams / 1000)` kg |
| Prepaid | Paid online before booking is confirmed |
| COD | Cash on Delivery |
| IPN | Instant Payment Notification sent server-to-server by the gateway |
| Validation ID (`val_id`) | SSLCommerz identifier used to verify a payment server-side |
| Session | Server-verified login state stored in an HTTP-only cookie |
| RBAC | Role-Based Access Control |
| Branch scope | Automatic restriction of an operator's queries to their branch |
| Snapshot | A copy of data at a point in time (e.g., sender address, price) |
| Idempotency | Repeating the same request does not repeat the side effect |
| Append-only | Records can be added but never updated or deleted |
| Soft deactivate | Mark inactive instead of deleting |

---

## 8. Documented Assumptions

These are **proposed** assumptions. Each one must be confirmed or corrected before implementation. They are repeated in the relevant documents.

| ID | Assumption | Risk if wrong |
|---|---|---|
| A1 | Single country (Bangladesh), single currency (BDT), timezone `Asia/Dhaka`, English UI for MVP | Pricing/locale rework |
| A2 | Every parcel has a valid origin and destination branch; both must be active at booking time | Data model/API changes |
| A3 | Customers enter weight in kg with up to 2 decimals; stored as integer grams | Pricing precision |
| A4 | All money is stored as integer BDT (no fractional taka) | Migration if paisa needed |
| A5 | Route type is based on branch districts: both `Dhaka` = intra-Dhaka, otherwise inter-district | Pricing disputes |
| A6 | Declared value does not change the price in MVP (no insurance) | Pricing changes |
| A7 | Prepaid uses SSLCommerz sandbox first; COD is cash collected by the delivery operator | Payment flow changes |
| A8 | COD amount equals `totalPayable`; there is no separate COD fee | Revenue model |
| A9 | Customer drop-off at origin branch; no home pickup in MVP | Major workflow gap |
| A10 | Direct branch-to-branch routing; no intermediate hubs in MVP | State machine/routing changes |
| A11 | Operators are created by Admin only; no public operator signup | Security |
| A12 | One parcel belongs to one registered customer; no guest booking | Data model |
| A13 | Email verification is required before booking | UX/friction |
| A14 | Public tracking shows no customer/staff PII | Privacy/legal |
| A15 | Payment is confirmed only by server-to-server validation/IPN | Fraud |
| A16 | MongoDB replica set is available (Atlas or local Docker) so transactions work | Data integrity |
| A17 | Web only in MVP; no SMS, push, or websockets | Scope |
| A18 | Admin account is seeded by a script; no public admin signup | Security |
| A19 | "Dhaka" means Dhaka district, not only Dhaka city corporation areas | Pricing |
| A20 | Delivery proof = receiver name + relation + optional note; no signature/photo in MVP | Dispute handling |
| A21 | Maximum parcel weight is 50 kg (proposed) | Validation/pricing |
| A22 | Prepaid cancellation refunds the delivery charge in full if the parcel was never received by the origin branch | Refund policy |
| A23 | Admin may cancel an `OUT_FOR_DELIVERY` parcel only after it is returned to the branch (proposed) | Operational policy |
| A24 | Parcel categories are `DOCUMENT`, `ELECTRONICS`, `CLOTHING`, `FOOD`, `FRAGILE`, `COSMETICS`, `BOOKS`, `OTHER` (proposed) | Validation/UI |
| A25 | Tracking IDs are random, not sequential, to reduce enumeration | Privacy |
| A26 | Duplicate or late verified payments are recorded as `REFUND_PENDING` and refunded; they are never stored as a second `SUCCESS` | Double-credit/reporting |
| A27 | Public tracking never shows the COD amount, payment status, or refund status | Privacy |
| A28 | Gateway sessions expire after 1 hour; an unpaid `PENDING_PAYMENT` booking expires after 24 hours and may be retried within that window | UX/cleanup |
| A29 | Operators can see receiver contact details only for parcels at their branch, out for delivery from it, or inbound to it; no cross-branch access | Privacy/operations |
| A30 | Weight-correction reprice is admin-only and audited, and only if Q6 is approved; otherwise declared weight is final | Pricing disputes |

---

## 9. Current Workspace Snapshot

Inspected on 2026-12-08. **No files were modified.**

| Item | Observation |
|---|---|
| Root folder | `Parcel-Pro-Full Stack` — **not** a git repository |
| `parcelpro-server` | Express 5.3, Mongoose 9.13, TypeScript 7.x, `tsx`, `nodemon`; **its own git repo**, branch `main`, uncommitted branch-module work |
| `parcelpro-client` | Next.js 16.5, React 19.3, Tailwind CSS 4.3, TypeScript 5.x; **its own git repo**, branch `master`, clean |
| Server source | Basic app/server split, env loader, Mongo connection, global error handler, one `branch` module (model/interface/service/controller/route) |
| Client source | Stock `create-next-app` page/layout; no shadcn, no auth, no API client |
| Database | Not inspected (no connection attempted) |
| Secrets | `parcelpro-server/.env` exists and is git-ignored; values were **not** read or printed |
| Docs | None existed before this plan |

### 9.1 Early Findings (details in `TECHNICAL_DECISIONS.md` and `DATABASE_SCHEMA.md`)

- The two apps are separate git repositories. Shared enums/types cannot be versioned together yet.
- `parcelpro-server` uses CommonJS (`"type": "commonjs"`), while Better Auth and many modern packages are ESM-first. This should be resolved before auth work.
- `branch.service.ts` imports unused modules (`node:console`, `node:sqlite`) and throws a plain `Error` for not-found (which becomes HTTP 500).
- `server.ts` defines a second `/` route that can never be reached, and an unused `port` variable.
- The global error handler hard-codes "Branch already exists" for every duplicate-key error.
- No validation library, auth, CORS allowlist, security headers, rate limiting, logging, tests, or 404 handler yet.
- The `branches` model lacks `isActive`, normalization, indexes, and timestamps in its TypeScript interface.
- The client has no shadcn/ui, no design system, no API client, and no auth client.

---

## 10. Documentation Map

| File | Purpose |
|---|---|
| `PROJECT_OVERVIEW.md` | Scope, actors, features, assumptions, glossary (this file) |
| `SYSTEM_ARCHITECTURE.md` | Runtime topology, layers, folder structure, environments, deployment |
| `DATABASE_SCHEMA.md` | Schema review, improved collections, indexes, validation, privacy |
| `API_DESIGN.md` | REST conventions, endpoint catalog, examples, error codes |
| `AUTHENTICATION_AND_AUTHORIZATION.md` | Better Auth integration, sessions, roles, permission matrix |
| `PARCEL_WORKFLOW.md` | State machine, pricing algorithm, COD, cancellation, edge cases |
| `DEVELOPMENT_ROADMAP.md` | Milestones, acceptance criteria, estimates, risks |
| `TECHNICAL_DECISIONS.md` | ADR-style decisions and open decisions |

---

## 11. Success Criteria

### Functional

- A customer can register, book a prepaid or COD parcel, pay, and track it.
- An operator can move a parcel through every allowed state, only within their branch.
- An admin can manage branches/operators, handle exceptions, and see accurate reports.
- Illegal transitions are rejected by the server, not just hidden in the UI.

### Quality

- TypeScript strict mode, no `any` in domain code without justification.
- Unit tests for pricing and the state machine; integration tests for every protected route.
- Consistent API envelope and error codes.
- No duplicated business rules between frontend and backend.

### Security

- Server-side authorization on every protected route.
- No IDOR: ownership and branch scope enforced in queries.
- Payment verification only through SSLCommerz server-to-server validation.
- No secrets in the repository or client bundle.
- Rate limits on auth, tracking, and payment endpoints.
- Tracking history and audit logs cannot be edited through the application.

### Operations

- Health checks, structured logs, error monitoring, backups, and a documented restore procedure.
- Reproducible local setup and CI pipeline.

---

## 12. Approval Checklist

Before implementation begins, the following must be confirmed:

- [ ] The 30 assumptions in section 8 are accepted or corrected.
- [ ] The open questions in `TECHNICAL_DECISIONS.md` are answered.
- [ ] The proposed database schema is approved.
- [ ] The role/permission matrix is approved.
- [ ] The parcel state machine is approved.
- [ ] The repository strategy is chosen (two repos vs root monorepo).
- [ ] The server module system is chosen (CommonJS vs ESM).
- [ ] The MVP scope and non-goals are accepted.

**No code will be written until this checklist is complete.**
