# ParcelPro — API Design

> **Status:** Proposed REST contract. No endpoints are implemented yet.
> **Base URL:** `https://api.parcelpro.com/api/v1`
> **Auth endpoints:** `https://api.parcelpro.com/api/auth/*` (Better Auth)
> **Related:** `SYSTEM_ARCHITECTURE.md`, `AUTHENTICATION_AND_AUTHORIZATION.md`, `PARCEL_WORKFLOW.md`

---

## 1. Conventions

### 1.1 Protocol

| Item | Rule |
|---|---|
| Style | REST over HTTPS |
| Versioning | URL prefix `/api/v1`; auth is library-owned at `/api/auth` |
| Format | JSON (`application/json; charset=utf-8`) except SSLCommerz IPN (form-encoded) |
| IDs | Strings in JSON; `ObjectId` internally |
| Dates | ISO 8601 UTC strings, e.g. `2026-12-08T10:15:30.000Z` |
| Display timezone | `Asia/Dhaka` handled by the client |
| Money | Integer BDT, e.g. `100` means 100 BDT |
| Weight | Integer grams, e.g. `2400`; chargeable kg returned separately |
| Pagination | `page` (1-based) and `limit` (default 20, max 100) |
| Sorting | `sort` whitelist per endpoint, e.g. `createdAt:desc` |
| Filtering | Explicit whitelisted query params per endpoint |
| Idempotency | `Idempotency-Key` header on booking, payment initiation, and refunds |
| Cookies | `credentials: "include"` from the browser |
| CORS | Exact origin allowlist; credentials enabled; no wildcard |

### 1.2 Success Envelope

```json
{
  "success": true,
  "data": {},
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 123,
    "totalPages": 7
  }
}
```

`meta` is present only for list endpoints.

### 1.3 Error Envelope

```json
{
  "success": false,
  "error": {
    "code": "INVALID_STATE_TRANSITION",
    "message": "Parcel cannot be dispatched from its current status.",
    "details": [
      { "field": "status", "message": "Expected RECEIVED_AT_ORIGIN." }
    ]
  },
  "requestId": "req_01J8Z3K4M5"
}
```

### 1.4 HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 204 | No content (rare; prefer 200 with data) |
| 400 | Validation error |
| 401 | Not authenticated / expired session |
| 402 | Payment required (e.g., COD cash insufficient) |
| 403 | Authenticated but not allowed (role, branch, ownership) |
| 404 | Not found or intentionally hidden |
| 409 | Conflict (invalid state transition, duplicate, concurrent update, duplicate scan, idempotency reuse) |
| 422 | Business rule violation that is not a state conflict (valid request, illegal operation) |
| 429 | Rate limited |
| 500 | Internal error |
| 502/503 | Upstream (gateway/DB) unavailable |

### 1.5 Error Codes (initial catalog)

```text
VALIDATION_ERROR
UNAUTHENTICATED
SESSION_EXPIRED
FORBIDDEN
NOT_FOUND
CONFLICT
IDEMPOTENCY_KEY_REUSED
INVALID_STATE_TRANSITION
BUSINESS_RULE_VIOLATION
BRANCH_INACTIVE
BRANCH_MISMATCH
OWNERSHIP_VIOLATION
PARCEL_NOT_PAYABLE
PARCEL_ALREADY_PAID
PAYMENT_REQUIRED
PAYMENT_VERIFICATION_FAILED
PAYMENT_AMOUNT_MISMATCH
PAYMENT_CURRENCY_MISMATCH
DUPLICATE_PAYMENT
GATEWAY_UNAVAILABLE
RATE_LIMITED
INTERNAL_ERROR
```

### 1.6 Pagination

Request:

```text
GET /api/v1/me/parcels?page=2&limit=20&status=IN_TRANSIT&sort=createdAt:desc
```

Response:

```json
{
  "success": true,
  "data": [ ... ],
  "meta": { "page": 2, "limit": 20, "total": 57, "totalPages": 3 }
}
```

Rules:

- `limit` is clamped to 100.
- Unknown `sort` fields are rejected with `VALIDATION_ERROR`.
- Cursor pagination is not needed for MVP.

### 1.7 Idempotency

Required for:

- `POST /api/v1/parcels`
- `POST /api/v1/parcels/:id/payments`
- `POST /api/v1/admin/payments/:id/refund`

Behavior:

| Situation | Result |
|---|---|
| New key | Process normally; store key + response |
| Same key, same request hash | Return the stored response (same status code) |
| Same key, different request hash | `409 IDEMPOTENCY_KEY_REUSED` |
| Missing key | `400 VALIDATION_ERROR` |
| Expired key (>24h) | Treat as new |

### 1.8 Concurrency

Status-changing endpoints use the current status as an implicit precondition. No client-supplied `status` field is accepted.

Optional future enhancement: `If-Match` with `updatedAt` for optimistic UI. Not required for MVP.

### 1.9 Security Headers and CORS

- `Authorization` header is not used for browser sessions; the HTTP-only cookie is.
- `Access-Control-Allow-Origin` echoes an allowlisted origin only.
- `Access-Control-Allow-Credentials: true`.
- Allowed methods and headers are explicit.
- Preflight requests are handled before auth.
- Every response includes an `X-Request-Id` header matching the request ID in logs/errors.
- Auth, customer, operator, and admin responses use `Cache-Control: no-store`.

### 1.10 Data Exposure

- Never return password hashes, session tokens, verification/reset tokens, full gateway payloads, or internal tracking notes.
- Use explicit projections; never serialize a raw Mongoose document.
- Admin user responses may include `role`, `banned`, `employeeId`, and `branchId` but never credential/account secrets.
- Public tracking uses the dedicated sanitized projection (`API_DESIGN.md` §3.5, `DATABASE_SCHEMA.md` §11).

---

## 2. Endpoint Catalog

### 2.1 Health

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/health/live` | None | Process is alive |
| GET | `/health/ready` | None | DB/auth dependencies ready |

> Health endpoints live outside `/api/v1` (e.g., `/health/live`) so infrastructure can probe them without versioning.

### 2.2 Authentication (Better Auth)

These are owned by Better Auth. The exact paths are library-defined; the list below reflects the expected surface.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/sign-up/email` | Customer registration |
| POST | `/api/auth/sign-in/email` | Email/password login |
| POST | `/api/auth/sign-in/social` | Google sign-in initiation |
| GET | `/api/auth/callback/google` | Google OAuth callback |
| GET | `/api/auth/get-session` | Current session + user |
| POST | `/api/auth/sign-out` | Revoke current session |
| POST | `/api/auth/send-verification-email` | Resend verification |
| POST | `/api/auth/verify-email` | Verify email token |
| POST | `/api/auth/forget-password` | Request reset |
| POST | `/api/auth/reset-password` | Reset with token |
| GET | `/api/auth/list-sessions` | Active sessions |
| POST | `/api/auth/revoke-session` | Revoke one session |
| POST | `/api/auth/revoke-other-sessions` | Revoke others |

**Admin plugin endpoints** (used internally by the admin service, not the primary UI contract):

```text
/api/auth/admin/create-user
/api/auth/admin/list-users
/api/auth/admin/update-user
/api/auth/admin/set-role
/api/auth/admin/ban-user
/api/auth/admin/unban-user
/api/auth/admin/revoke-user-sessions
```

> Operator creation is exposed through `POST /api/v1/admin/operators`, which validates `branchId` and `employeeId` before calling Better Auth. Do not let the frontend call raw admin plugin endpoints for operator creation.

### 2.3 Public

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/v1/public/branches` | None | Active branches; filters `division`, `district`, `area`, `q` |
| GET | `/api/v1/public/branches/:id` | None | Active branch detail |
| GET | `/api/v1/public/pricing/quote` | None | Delivery charge quote |
| GET | `/api/v1/public/tracking/:trackingId` | None | Sanitized tracking timeline |

### 2.4 Customer (role `CUSTOMER`)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/me` | Current profile + role |
| PATCH | `/api/v1/me` | Update name/phone (not role/branch/email) |
| GET | `/api/v1/me/parcels` | Own parcels, paginated |
| GET | `/api/v1/me/parcels/:id` | Own parcel detail + timeline |
| POST | `/api/v1/parcels` | Create booking (idempotent) |
| POST | `/api/v1/parcels/:id/cancel` | Cancel before origin receipt |
| POST | `/api/v1/parcels/:id/payments` | Initiate/retry prepaid payment (idempotent) |
| GET | `/api/v1/me/payments` | Own payment history |
| GET | `/api/v1/me/payments/:id` | Own payment detail |
| GET | `/api/v1/me/parcels/:id/tracking` | Own parcel timeline (optional; detail includes it) |

### 2.5 Operator (role `OPERATOR`, branch-scoped)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/operator/branch` | Own branch summary |
| GET | `/api/v1/operator/parcels` | Branch queue; filters `status`, `q`, `direction` |
| GET | `/api/v1/operator/parcels/:id` | Parcel at own branch (or inbound to it) |
| POST | `/api/v1/operator/parcels/:id/receive` | `BOOKED → RECEIVED_AT_ORIGIN` |
| POST | `/api/v1/operator/parcels/:id/dispatch` | `RECEIVED_AT_ORIGIN → IN_TRANSIT` |
| POST | `/api/v1/operator/parcels/:id/arrive` | `IN_TRANSIT → AT_DESTINATION_BRANCH` |
| POST | `/api/v1/operator/parcels/:id/out-for-delivery` | `AT_DESTINATION_BRANCH → OUT_FOR_DELIVERY` |
| POST | `/api/v1/operator/parcels/:id/deliver` | `OUT_FOR_DELIVERY → DELIVERED` (COD guard) |
| POST | `/api/v1/operator/parcels/:id/delivery-failed` | `OUT_FOR_DELIVERY → AT_DESTINATION_BRANCH` |
| POST | `/api/v1/operator/parcels` | Optional: book on behalf of a customer at the counter |

### 2.6 Admin (role `ADMIN`)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/admin/branches` | All branches incl. inactive |
| POST | `/api/v1/admin/branches` | Create branch |
| GET | `/api/v1/admin/branches/:id` | Branch detail |
| PATCH | `/api/v1/admin/branches/:id` | Update branch |
| POST | `/api/v1/admin/branches/:id/deactivate` | Deactivate |
| POST | `/api/v1/admin/branches/:id/reactivate` | Reactivate |
| GET | `/api/v1/admin/operators` | List operators |
| POST | `/api/v1/admin/operators` | Create operator (Better Auth + branch) |
| GET | `/api/v1/admin/operators/:id` | Operator detail |
| PATCH | `/api/v1/admin/operators/:id` | Update employee ID/name/phone |
| POST | `/api/v1/admin/operators/:id/reassign` | Move to another branch |
| POST | `/api/v1/admin/operators/:id/deactivate` | Ban + revoke sessions |
| POST | `/api/v1/admin/operators/:id/reactivate` | Unban + require a branch assignment |
| GET | `/api/v1/admin/users` | List users |
| GET | `/api/v1/admin/users/:id` | User detail |
| POST | `/api/v1/admin/users/:id/ban` | Ban user |
| POST | `/api/v1/admin/users/:id/unban` | Unban user |
| POST | `/api/v1/admin/users/:id/role` | Change role (last-admin guard) |
| POST | `/api/v1/admin/users/:id/revoke-sessions` | Revoke all sessions for a user |
| GET | `/api/v1/admin/parcels` | All parcels with filters |
| GET | `/api/v1/admin/parcels/:id` | Full parcel detail |
| POST | `/api/v1/admin/parcels/:id/cancel` | Post-receipt cancellation (reason required) |
| POST | `/api/v1/admin/parcels/:id/reprice` | Proposed: admin-only weight correction/reprice with audit; gated by Q6 |
| GET | `/api/v1/admin/payments` | Payments list |
| GET | `/api/v1/admin/payments/:id` | Payment detail |
| POST | `/api/v1/admin/payments/:id/refund` | Refund a successful prepaid payment (idempotent) |
| GET | `/api/v1/admin/reports/overview` | KPI summary |
| GET | `/api/v1/admin/reports/parcels` | Volume/status breakdown |
| GET | `/api/v1/admin/reports/revenue` | Revenue by day/branch/route |
| GET | `/api/v1/admin/reports/cod` | COD collected/outstanding |
| GET | `/api/v1/admin/reports/cod-outstanding` | COD parcels not yet collected (list) |
| GET | `/api/v1/admin/pricing-rules` | List rules |
| POST | `/api/v1/admin/pricing-rules` | Create + activate a rule |
| GET | `/api/v1/admin/audit-logs` | Audit trail with filters |

### 2.7 Payment Callbacks

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/v1/payments/sslcommerz/ipn` | None (verified) | Server-to-server notification |
| GET | `/api/v1/payments/sslcommerz/success` | None | Browser redirect; UX only |
| GET | `/api/v1/payments/sslcommerz/fail` | None | Browser redirect; UX only |
| GET | `/api/v1/payments/sslcommerz/cancel` | None | Browser redirect; UX only |

> The success/fail/cancel redirects must **never** mark a payment as paid. They redirect the browser to the client result page. Only the IPN/validation path may change payment state.

**Route registration order (Express 5):**

- Register static segments before parameterized ones of the same method (for example `/admin/reports/cod-outstanding` before any `/admin/:id`-style route).
- Mount the Better Auth handler before `express.json()`.
- Mount the SSLCommerz IPN route with `express.urlencoded({ extended: false })` before the JSON parser or with a route-scoped parser.
- Unknown `/api/*` paths return the standard `NOT_FOUND` envelope, not Express's HTML error page.

---

## 3. Detailed Endpoint Contracts

### 3.1 Get Delivery Quote

```http
GET /api/v1/public/pricing/quote?originBranchId=65f...&destinationBranchId=65f...&weightGrams=2400
```

**Response 200**

```json
{
  "success": true,
  "data": {
    "routeType": "INTRA_DHAKA",
    "originDistrict": "Dhaka",
    "destinationDistrict": "Dhaka",
    "weightGrams": 2400,
    "chargeableWeightKg": 3,
    "baseCharge": 60,
    "extraKgCount": 2,
    "perExtraKgCharge": 20,
    "extraKgCharge": 40,
    "deliveryCharge": 100,
    "currency": "BDT",
    "pricingVersion": 1
  }
}
```

**Errors:** `VALIDATION_ERROR`, `NOT_FOUND` (branch), `BRANCH_INACTIVE`.

### 3.2 Create Booking

```http
POST /api/v1/parcels
Content-Type: application/json
Idempotency-Key: 6f1c2a7e-...
Cookie: better-auth.session_token=...
```

```json
{
  "sender": {
    "name": "Rahim Uddin",
    "phone": "+8801712345678",
    "email": "rahim@example.com",
    "address": "House 12, Road 5, Mirpur 10",
    "district": "Dhaka",
    "area": "Mirpur"
  },
  "receiver": {
    "name": "Karim Ahmed",
    "phone": "+8801812345678",
    "address": "Agrabad, Chattogram",
    "district": "Chattogram",
    "area": "Agrabad"
  },
  "originBranchId": "65f...",
  "destinationBranchId": "65f...",
  "category": "DOCUMENT",
  "description": "University certificates",
  "weightGrams": 2400,
  "declaredValue": 5000,
  "deliveryInstructions": "Call before delivery",
  "paymentType": "PREPAID"
}
```

**Response 201**

```json
{
  "success": true,
  "data": {
    "id": "65f...",
    "trackingId": "PP7K2M9QX4T1",
    "parcelStatus": "PENDING_PAYMENT",
    "paymentType": "PREPAID",
    "paymentStatus": "UNPAID",
    "chargeableWeightKg": 3,
    "deliveryCharge": 100,
    "totalPayable": 100,
    "currency": "BDT",
    "paymentRequired": true,
    "createdAt": "2026-12-08T10:15:30.000Z"
  }
}
```

**COD variant:** `parcelStatus: "BOOKED"`, `paymentStatus: "UNPAID"`, `paymentRequired: false`.

**Rules:**

- Server recomputes price from the active pricing rule. Any client-sent price is ignored.
- The customer must be authenticated, have `emailVerified = true` (assumption A13), and pass the rate limit.
- Both branches must be active.
- The destination branch's district must match `receiver.district` (proposed).
- `originBranchId !== destinationBranchId` is allowed (same-branch delivery is a valid Dhaka-to-Dhaka case).
- Snapshot `originDistrict` and `destinationDistrict` from the branch documents; later branch edits must not change history.
- Initial tracking history is created in the same transaction.
- Response never includes another customer's data.

**Errors:** `VALIDATION_ERROR`, `BRANCH_INACTIVE`, `BRANCH_MISMATCH`, `IDEMPOTENCY_KEY_REUSED`, `RATE_LIMITED`.

### 3.3 Initiate or Retry Prepaid Payment

```http
POST /api/v1/parcels/:id/payments
Idempotency-Key: 9a2b...
```

```json
{ "returnUrl": "https://app.parcelpro.com/dashboard/payments/result" }
```

**Response 200**

```json
{
  "success": true,
  "data": {
    "paymentId": "65f...",
    "status": "PENDING",
    "parcelPaymentStatus": "PENDING",
    "amount": 100,
    "currency": "BDT",
    "gatewayUrl": "https://sandbox.sslcommerz.com/gwprocess/v4/...",
    "expiresAt": "2026-12-08T11:15:30.000Z"
  }
}
```

**Rules:**

- Only the owning customer may initiate.
- Only `PREPAID` parcels with `paymentStatus` in `UNPAID`, `PENDING`, or `FAILED` are payable.
- `PARCEL_ALREADY_PAID` if a successful prepaid payment exists.
- `PARCEL_NOT_PAYABLE` if the parcel is cancelled or delivered.
- On success, set `parcel.paymentStatus = PENDING` and create/reuse a `type = PREPAID`, `method = SSLCOMMERZ` payment record with a unique `providerTranId`. The record is created as `INITIATED` and becomes `PENDING` once the gateway session exists, so the response reports `PENDING`.
- Reuses an existing `INITIATED`/`PENDING` attempt when possible instead of creating duplicates.
- The amount is taken from `parcel.totalPayable`, never from the request.
- `returnUrl` must be an allowlisted client origin/path; never redirect to an arbitrary URL.
- The gateway session expires after **1 hour**; the booking itself expires after **24 hours**. A customer may retry within the booking window.

**Errors:** `FORBIDDEN`, `NOT_FOUND`, `PARCEL_NOT_PAYABLE`, `PARCEL_ALREADY_PAID`, `DUPLICATE_PAYMENT`, `GATEWAY_UNAVAILABLE`.

### 3.4 SSLCommerz IPN

```http
POST /api/v1/payments/sslcommerz/ipn
Content-Type: application/x-www-form-urlencoded
```

Fields include `val_id`, `status`, `tran_id`, `amount`, `currency`, `bank_tran_id`, `store_id`, etc.

**Processing order:**

1. Parse and validate required form fields. This route must use `express.urlencoded({ extended: false, limit: "32kb" })` (or a raw-body parser); `express.json` alone will not parse it.
2. Look up the payment by `providerTranId` (the gateway's `tran_id`).
3. If that payment is already terminal (`SUCCESS`, `REFUND_PENDING`, or `REFUNDED`) with the same `providerTransactionId`, return `200 OK` immediately (idempotent). Do not create a second refund record for a retried IPN.
4. Call SSLCommerz **validation API** with `val_id` server-to-server.
5. Verify `status`, `amount`, `currency`, and `store_id`.
6. In a transaction, branch on the parcel state:
   - `PENDING_PAYMENT` and no successful payment exists: mark payment `SUCCESS`, set parcel `paymentStatus = PAID`, transition to `BOOKED`, insert tracking.
   - `CANCELLED` or `DELIVERED`: record the captured payment as `REFUND_PENDING` (set `originalPaymentId` if a primary success exists), set parcel `paymentStatus = REFUND_PENDING`, keep the parcel status unchanged, insert audit + refund task.
   - Another successful payment already exists for this parcel/type: record this attempt as `REFUND_PENDING` with `originalPaymentId` set to the primary payment; never double-credit.
7. Return `200 OK` (plain text or JSON) so the gateway stops retrying.

> The duplicate/late record is **not** stored as a second `SUCCESS`. The partial unique index would reject it, and treating it as a success would corrupt reporting. `REFUND_PENDING` records the money and queues the refund without violating the one-success constraint.

**Never** trust `status=VALID` from the browser redirect. The IPN/validation response is the authority.

**Errors:** always respond quickly; log and return a non-2xx only when a retry is genuinely useful. Do not leak verification details.

### 3.5 Public Tracking

```http
GET /api/v1/public/tracking/PP7K2M9QX4T1
```

**Response 200**

```json
{
  "success": true,
  "data": {
    "trackingId": "PP7K2M9QX4T1",
    "parcelStatus": "IN_TRANSIT",
    "statusLabel": "In transit",
    "originDistrict": "Dhaka",
    "destinationDistrict": "Chattogram",
    "estimatedDeliveryDate": null,
    "events": [
      {
        "status": "BOOKED",
        "location": "Dhaka — Mirpur Branch",
        "occurredAt": "2026-12-08T10:15:30.000Z",
        "message": "Booking confirmed"
      },
      {
        "status": "RECEIVED_AT_ORIGIN",
        "location": "Dhaka — Mirpur Branch",
        "occurredAt": "2026-12-08T12:00:00.000Z",
        "message": "Parcel received at origin branch"
      },
      {
        "status": "IN_TRANSIT",
        "location": "Dhaka — Mirpur Branch",
        "occurredAt": "2026-12-08T15:30:00.000Z",
        "message": "Dispatched to Chattogram"
      }
    ]
  }
}
```

**Must not include:** names, phones, emails, street addresses, actor IDs, branch IDs, internal notes, payment details.

**Caching:** send `Cache-Control: no-store` (or a very short private cache) so tracking data and any future fields are not cached by shared proxies.

**Errors:** `NOT_FOUND` for unknown IDs; `RATE_LIMITED`.

### 3.6 Operator: Receive at Origin

```http
POST /api/v1/operator/parcels/:id/receive
```

```json
{ "note": "Sealed box, 2.4 kg verified" }
```

**Guards:**

- Operator's branch must equal `parcel.originBranchId`.
- Current status must be `BOOKED`.
- Parcel must not be cancelled.

**Response 200**

```json
{
  "success": true,
  "data": {
    "id": "65f...",
    "trackingId": "PP7K2M9QX4T1",
    "parcelStatus": "RECEIVED_AT_ORIGIN",
    "currentBranchId": "65f...",
    "lastStatusAt": "2026-12-08T12:00:00.000Z"
  }
}
```

### 3.7 Operator: Dispatch

```http
POST /api/v1/operator/parcels/:id/dispatch
```

```json
{ "toBranchId": "65f...", "note": "Van 3, driver 017..." }
```

**Guards:**

- Current status `RECEIVED_AT_ORIGIN`.
- Operator branch equals `currentBranchId`.
- `toBranchId` is active and not equal to the current branch.
- In MVP, `toBranchId` must equal `destinationBranchId` (direct routing).

**Effects:** status `IN_TRANSIT`, `inTransitToBranchId = toBranchId`, `currentBranchId = null`, tracking entry.

### 3.8 Operator: Arrive at Destination

```http
POST /api/v1/operator/parcels/:id/arrive
```

**Guards:**

- Status `IN_TRANSIT`.
- `inTransitToBranchId` equals the operator's branch.
- The branch equals `destinationBranchId`.

**Effects:** status `AT_DESTINATION_BRANCH`, `currentBranchId = branchId`, `inTransitToBranchId = null`, tracking entry.

### 3.9 Operator: Out for Delivery

```http
POST /api/v1/operator/parcels/:id/out-for-delivery
```

**Guards:** status `AT_DESTINATION_BRANCH`, operator branch equals `currentBranchId`.

**Effects:** status `OUT_FOR_DELIVERY`, tracking entry.

### 3.10 Operator: Deliver

```http
POST /api/v1/operator/parcels/:id/deliver
```

```json
{
  "receivedByName": "Karim Ahmed",
  "receivedByRelation": "Self",
  "note": "Received in person",
  "cod": { "tenderedAmount": 200 }
}
```

**Guards:**

- Status `OUT_FOR_DELIVERY`.
- Operator branch equals `currentBranchId`.
- If `paymentType = PREPAID`, `paymentStatus` must be `PAID`.
- If `paymentType = COD`, `cod.tenderedAmount >= totalPayable`; otherwise `PAYMENT_REQUIRED`.

**Effects (transaction):**

- **COD only:** insert a `payments` record with `type = COD`, `method = CASH`, `status = SUCCESS`, `amount = totalPayable`, `tenderedAmount`, `changeAmount`, `collectedBy`.
- **Prepaid:** no new payment record; the existing prepaid payment must already be `SUCCESS`/`PAID`.
- Update parcel: `paymentStatus = PAID`, `codCollectedAmount = totalPayable` (COD; `0` for prepaid), `parcelStatus = DELIVERED`, `delivery` subdocument.
- Insert tracking entry.

**Response 200**

```json
{
  "success": true,
  "data": {
    "id": "65f...",
    "parcelStatus": "DELIVERED",
    "paymentStatus": "PAID",
    "codCollectedAmount": 160,
    "changeAmount": 40,
    "deliveredAt": "2026-12-09T09:45:00.000Z"
  }
}
```

### 3.11 Operator: Failed Delivery

```http
POST /api/v1/operator/parcels/:id/delivery-failed
```

```json
{ "reason": "Receiver unreachable", "note": "Called 3 times" }
```

**Effects:** increment `deliveryAttempts`, set `lastDeliveryAttemptAt`, return status to `AT_DESTINATION_BRANCH`, insert tracking entry with public note "Delivery attempted". The maximum attempt count and return-to-sender policy remain open (proposed 3).

### 3.12 Customer: Cancel

```http
POST /api/v1/parcels/:id/cancel
```

```json
{ "reason": "Booked by mistake" }
```

**Guards:**

- Customer must own the parcel.
- Status must be `PENDING_PAYMENT` or `BOOKED`.
- After `RECEIVED_AT_ORIGIN`, only an admin endpoint may cancel.

**Effects:**

- Status `CANCELLED`, `cancellation` subdocument (`refundRequired = true` when money was captured), tracking entry.
- If prepaid and `PAID`, set `paymentStatus = REFUND_PENDING` and create a full-refund task (assumption A22: full refund when the parcel was never received at origin; subject to gateway support).
- If a payment is `PENDING`, cancel/expire the gateway session where possible.

### 3.13 Admin: Cancel After Receipt

```http
POST /api/v1/admin/parcels/:id/cancel
```

```json
{ "reason": "Damaged in transit; customer notified", "refund": true }
```

**Guards:**

- Admin role.
- Status in `RECEIVED_AT_ORIGIN`, `IN_TRANSIT`, or `AT_DESTINATION_BRANCH` (proposed; not `OUT_FOR_DELIVERY`).
- Reason required (5–500 chars).

**Effects:** status `CANCELLED`, cancellation metadata, tracking entry, audit log, optional refund workflow.

### 3.14 Admin: Create Operator

```http
POST /api/v1/admin/operators
```

```json
{
  "name": "Nusrat Jahan",
  "email": "nusrat@parcelpro.com",
  "phone": "+8801912345678",
  "employeeId": "EMP-1042",
  "branchId": "65f..."
}
```

**Rules:**

- Admin only.
- Branch must exist and be active.
- Email and employee ID must be unique.
- Creates the Better Auth user with role `OPERATOR`, `branchId`, `employeeId`.
- If Better Auth requires separate create/set-role/additional-field calls, compensate on partial failure (ban or remove the half-created user) and never leave an operator without a branch.
- Sends an invite/reset email; no plaintext password is returned.
- Audit log entry.

**Response 201**

```json
{
  "success": true,
  "data": {
    "id": "65f...",
    "name": "Nusrat Jahan",
    "email": "nusrat@parcelpro.com",
    "role": "OPERATOR",
    "employeeId": "EMP-1042",
    "branchId": "65f...",
    "inviteSent": true
  }
}
```

### 3.15 Admin: Refund Payment

```http
POST /api/v1/admin/payments/:id/refund
Idempotency-Key: 4c7e...
```

```json
{ "amount": 100, "reason": "Parcel cancelled before hand-over" }
```

**Rules:**

- Admin only; the payment must be `SUCCESS` (or `REFUND_PENDING` for a duplicate/late capture).
- `amount` is a positive integer and must not exceed the captured amount. MVP creates at most **one** refund record per original payment (partial or full); multiple partial refunds require dropping the unique partial index and are deferred.
- `reason` is required (5–500 chars).
- If the target payment is `SUCCESS`: create a new `REFUND` record with `originalPaymentId`, `refundReason`, `refundedBy`, and `status = REFUND_PENDING`.
- If the target payment is already `REFUND_PENDING` (a duplicate/late capture): process the refund on **that** record; do not create another.
- Call the gateway refund API outside the transaction, then mark the refund record `REFUNDED` and set the parcel `paymentStatus = REFUNDED` when confirmed. The original `SUCCESS` payment stays `SUCCESS` and its `refundAmount` is incremented.
- If the gateway does not support refunds, record the refund as a manual payout with an audit note instead of faking a gateway success.
- Every refund is audited and idempotent; replaying the same key returns the stored result.

**Response 200**

```json
{
  "success": true,
  "data": {
    "refundId": "65f...",
    "originalPaymentId": "65f...",
    "amount": 100,
    "currency": "BDT",
    "status": "REFUND_PENDING",
    "parcelPaymentStatus": "REFUND_PENDING"
  }
}
```

### 3.16 Admin: Reports Overview

```http
GET /api/v1/admin/reports/overview?from=2026-12-01&to=2026-12-08
```

```json
{
  "success": true,
  "data": {
    "parcels": {
      "total": 1240,
      "delivered": 980,
      "inTransit": 120,
      "cancelled": 40
    },
    "revenue": {
      "prepaidCollected": 84500,
      "codCollected": 62300,
      "refunded": 1200,
      "currency": "BDT"
    },
    "codOutstanding": 4300,
    "deliverySuccessRate": 0.91,
    "averageDeliveryHours": 31.4
  }
}
```

Reports are read-only and computed from source collections. Heavy reports may be cached later.

---

## 4. Status Transition Endpoint Summary

| Action endpoint | From | To | Actor | Key guard |
|---|---|---|---|---|
| (booking) | — | `PENDING_PAYMENT` | Customer | Prepaid |
| (booking) | — | `BOOKED` | Customer | COD |
| payment IPN | `PENDING_PAYMENT` | `BOOKED` | System | Verified payment |
| `receive` | `BOOKED` | `RECEIVED_AT_ORIGIN` | Operator (origin) | Branch match |
| `dispatch` | `RECEIVED_AT_ORIGIN` | `IN_TRANSIT` | Operator (origin) | Destination active |
| `arrive` | `IN_TRANSIT` | `AT_DESTINATION_BRANCH` | Operator (destination) | Inbound match |
| `out-for-delivery` | `AT_DESTINATION_BRANCH` | `OUT_FOR_DELIVERY` | Operator (destination) | Branch match |
| `deliver` | `OUT_FOR_DELIVERY` | `DELIVERED` | Operator (destination) | Payment/COD guard |
| `delivery-failed` | `OUT_FOR_DELIVERY` | `AT_DESTINATION_BRANCH` | Operator (destination) | Reason |
| `cancel` | `PENDING_PAYMENT`, `BOOKED` | `CANCELLED` | Customer | Ownership |
| `cancel` | `RECEIVED_AT_ORIGIN`, `IN_TRANSIT`, `AT_DESTINATION_BRANCH` | `CANCELLED` | Admin | Reason + audit |
| `reprice` (proposed) | Any non-terminal | unchanged | Admin | Q6 policy + reason + audit |
| expiry job | `PENDING_PAYMENT` | `CANCELLED` | System | Payment deadline passed |

No endpoint accepts a raw `status` field. This prevents illegal transitions and mass assignment.

---

## 5. Rate Limits (Initial)

| Scope | Limit |
|---|---|
| Global per IP | 300 requests/minute |
| `POST /api/auth/sign-in/*` | Better Auth built-in + 10/minute/IP |
| `POST /api/auth/sign-up/*` | 5/hour/IP |
| `GET /api/v1/public/tracking/:id` | 30/minute/IP |
| `GET /api/v1/public/pricing/quote` | 60/minute/IP |
| `POST /api/v1/parcels` | 10/minute/user |
| `POST /api/v1/parcels/:id/cancel` | 10/minute/user |
| `POST /api/v1/parcels/:id/payments` | 5/minute/parcel |
| Operator actions | 60/minute/operator |
| Admin mutations | 30/minute/admin |
| `POST /api/v1/admin/payments/:id/refund` | 10/minute/admin |
| SSLCommerz IPN | 120/minute/IP |
| Admin reports | 30/minute/admin |

Use an in-memory store in development and Redis in production. Rate-limit responses include `Retry-After`.

---

## 6. OpenAPI and Documentation

- Generate an OpenAPI 3.1 document from Zod schemas (e.g., `zod-to-openapi`) or maintain a hand-written spec.
- Serve Swagger UI at `/api/docs` only when `NODE_ENV !== "production"`.
- Every endpoint must document: auth, role, request schema, response schema, error codes, rate limit.
- Contract tests compare the spec with actual responses.

---

## 7. API Versioning and Compatibility

- Breaking changes require `/api/v2`.
- Additive changes (new optional fields) are allowed in `v1`.
- Deprecations are announced in the OpenAPI spec and logs.
- The client pins the API version in one config constant.
- Auth paths are versioned by Better Auth, not by us; treat upgrades as dependency upgrades with tests.

---

## 8. Open API Questions

1. Should operators be able to create bookings at the counter in MVP?
2. Should customers be able to edit receiver details after booking (before receipt)?
3. Is a public quote endpoint acceptable without authentication, or should it be rate-limited more strictly?
4. Should tracking show the destination branch name or only the district?
5. Are refunds automatic or admin-approved?
6. Do we need a `GET /api/v1/me/parcels/:id/invoice` endpoint in MVP?
7. Should admin reports support CSV export in MVP?
8. Confirm the gateway session expiry (proposed 1 hour) and the booking expiry window (proposed 24 hours).
9. Should a cancelled parcel's tracking page remain public? (Proposed: yes, with `CANCELLED` status.)
10. Should API responses include a `requestId` header as well as the error body? (Proposed: yes, `X-Request-Id`.)
11. Should duplicate/late verified payments be auto-refunded or admin-approved?
