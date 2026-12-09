# ParcelPro — Database Schema

> **Status:** Proposed. Nothing in this document has been implemented.
> **Database:** MongoDB (replica set required for transactions) with Mongoose.
> **Related:** `PROJECT_OVERVIEW.md`, `SYSTEM_ARCHITECTURE.md`, `PARCEL_WORKFLOW.md`

---

## 1. Design Principles

1. **Better Auth owns authentication data.** We do not create a second user/password system.
2. **Snapshot what must not change.** Sender/receiver addresses and the price breakdown are copied into the parcel at booking time.
3. **Reference what can change.** Branches, users, and parcels are referenced by `ObjectId`.
4. **Money is an integer.** All amounts are whole BDT. No floating-point arithmetic.
5. **Weight is an integer.** Store grams; derive chargeable kilograms.
6. **History is append-only.** Tracking and audit records are never updated or deleted.
7. **The database is the last line of defense.** Unique indexes, enums, and required fields back up service-layer validation.
8. **No hard deletes for business records.** Deactivate branches/users; cancel parcels; never remove financial history.
9. **Store UTC, display `Asia/Dhaka`.**
10. **Public data is a projection.** Never return a raw document to an unauthenticated client.

---

## 2. Review of the Proposed Schemas

The original proposal is a good starting point but is not safe to implement as-is. The table below lists every issue found and the recommended fix.

### 2.1 Users

| # | Issue | Why it matters | Recommended fix |
|---|---|---|---|
| U1 | No auth fields defined, but Better Auth will create its own `user` collection | A second custom user/auth model would conflict and cause duplicate identities | Use Better Auth's `user` collection as the single source; add app fields via `additionalFields` |
| U2 | `role` has no default, no enum, no index | Invalid roles, slow role checks | Enum `CUSTOMER`, `OPERATOR`, `ADMIN`; default `CUSTOMER`; index |
| U3 | `employeeId` is not unique or conditional | Duplicate staff IDs; customers could have one | Unique partial index; required only for `OPERATOR`; enforced in service |
| U4 | No branch relationship | An operator could act on any branch | `branchId` (ObjectId string) required for `OPERATOR`; index; server-derived scope |
| U5 | No account status | Cannot deactivate a compromised/former operator | Use Better Auth admin plugin `banned`, `banReason`, `banExpires`; revoke sessions on ban |
| U6 | `phone` has no format/normalization/uniqueness rule | Duplicate or unusable phone numbers | Store E.164 (`+8801XXXXXXXXX`); unique partial index; normalize on write |
| U7 | No timestamps/index on role | Reports and admin lists are slow | `timestamps: true`; index `{ role: 1 }` |
| U8 | No clear ownership boundary with Better Auth | Future developer may add `password` to the app model | Document and enforce: auth writes go through Better Auth only |

### 2.2 Branches

| # | Issue | Why it matters | Recommended fix |
|---|---|---|---|
| B1 | No `isActive` | Deleted or closed branches can still be selected | `isActive: boolean` default `true`; only active branches in booking |
| B2 | `branchCode` is not normalized | `dhk-01` and `DHK-01` become different branches | Trim + uppercase before save; unique index |
| B3 | No timestamps in the TypeScript interface | Type errors and missing audit data | Add `createdAt`, `updatedAt`; `timestamps: true` |
| B4 | `district` and `area` are free text | Typos split reporting and pricing | Trim; validate `division`, `district`, and `area` against a seeded location list; index `{division, district}` and `{district, area}` |
| B5 | Hard delete is possible | Parcels would reference a missing branch | No delete route; deactivate only; block deletion if referenced |
| B6 | No contact email or postcode | Operational gaps | Optional `email`, `postcode` |
| B7 | No creator/audit link | Cannot tell who opened/closed a branch | `createdBy`, `deactivatedBy`, `deactivatedAt` |

### 2.3 ContactAddress

| # | Issue | Why it matters | Recommended fix |
|---|---|---|---|
| C1 | Described as a collection but used as a value | Unnecessary joins and orphan records | Embed as a subdocument with `_id: false` |
| C2 | No email/postcode | Incomplete delivery data | Optional `email`, `postcode` |
| C3 | No length/format validation | Garbage data, abuse | Name 2–80, phone E.164, address 10–300, district/area from list |
| C4 | Not explicitly a snapshot | Editing a customer profile could rewrite history | Copy values into the parcel at booking; never reference a profile address |

### 2.4 Parcels

| # | Issue | Why it matters | Recommended fix |
|---|---|---|---|
| P1 | No `paymentType` | Cannot distinguish prepaid from COD | Enum `PREPAID`, `COD`, required |
| P2 | `paymentStatus` is ambiguous | "Pending" means different things for prepaid/COD | Enum `UNPAID`, `PENDING`, `PAID`, `REFUND_PENDING`, `REFUNDED`, `FAILED`; `PENDING` means a gateway session is active; define transitions in §5.5 |
| P3 | `parcelStatus` has no enum | Typos and illegal states | Central enum + state machine; see `PARCEL_WORKFLOW.md` |
| P4 | `weight` has no unit/type rule | 2.4 kg stored as float; rounding disputes | `weightGrams` integer; `chargeableWeightKg` integer snapshot |
| P5 | `deliveryCharge` and `totalPayable` have no type/validation | Floating-point money, client tampering | Integer BDT; computed server-side; reject client-supplied price |
| P6 | No price breakdown | Cannot audit or explain a charge after rules change | Embedded `pricing` snapshot with rule version |
| P7 | `currentBranchId` nullability undefined | "In transit" has no clear meaning | Nullable; `null` while moving; `inTransitToBranchId` records the destination of the current leg |
| P8 | No cancellation metadata | Cannot audit who cancelled or why | `cancellation` subdocument |
| P9 | No delivery proof | Disputes cannot be resolved | `delivery` subdocument (receiver name, relation, note, operator, time) |
| P10 | No booking source/bookedBy | Cannot distinguish online vs counter bookings | `bookingSource` (`ONLINE`, `BRANCH`), `bookedBy` |
| P11 | `trackingId` generation undefined | Guessable IDs, collisions | Random Crockford Base32 ID; unique index; retry on collision |
| P12 | No indexes | Slow dashboards and tracking | See §7 |
| P13 | No concurrency control | Two operators can both "receive" a parcel | Atomic conditional updates + `optimisticConcurrency` |
| P14 | Sender/receiver are references or unclear | Address changes rewrite history | Embedded snapshots |
| P15 | No declared-value currency/limits | Invalid values | Integer BDT, min 0, max configurable |
| P16 | No max weight/dimension rules | Abuse and unpriceable parcels | Max 50 kg (proposed); reject outside range |
| P17 | No `lastStatusAt` | SLA/reporting gaps | Timestamp updated on every transition |
| P18 | Category is a free string | Inconsistent reporting | Enum (proposed list in §6) |
| P19 | Public tracking derives districts from live branch documents | Editing a branch district rewrites historical tracking | Snapshot `originDistrict` and `destinationDistrict` at booking |

### 2.5 Payments

| # | Issue | Why it matters | Recommended fix |
|---|---|---|---|
| M1 | No status enum | Cannot reconcile gateway states | `INITIATED`, `PENDING`, `SUCCESS`, `FAILED`, `CANCELLED`, `REFUND_PENDING`, `REFUNDED` |
| M2 | No gateway transaction/validation IDs | Cannot verify or deduplicate | `providerTranId` (internal reference), `providerTransactionId`, `providerValidationId`; unique partial on string type |
| M3 | No idempotency key | Double-click creates two payments | Unique `idempotencyKey`; request replay |
| M4 | No COD collector/tendered/change fields | Cash reconciliation is impossible | `collectedBy`, `tenderedAmount`, `changeAmount` |
| M5 | No refund fields | Refund history is lost | `originalPaymentId`, `refundAmount`, `refundReason`, `refundedBy`, `refundedAt` |
| M6 | No unique success constraint | Two successful payments for one parcel | Partial unique index on `{parcelId, type}` where `status = SUCCESS`; duplicate/late captures are stored as `REFUND_PENDING`, not `SUCCESS` |
| M7 | `amount` type undefined | Float errors | Integer BDT |
| M8 | No currency constraint | Gateway mismatch | `currency: "BDT"`; validate gateway currency |
| M9 | Raw gateway response could leak sensitive data | PCI/PII risk | Sanitize and store only necessary fields; never store card data |
| M10 | No link to the customer who paid | Reports/ownership gaps | `customerId` required, indexed |

### 2.6 Tracking Histories

| # | Issue | Why it matters | Recommended fix |
|---|---|---|---|
| T1 | No actor | Cannot tell who moved the parcel | `actorId`, `actorRole`, `actorName` snapshot, `source` |
| T2 | No previous status | Timeline is hard to audit | `previousStatus` |
| T3 | No event time separate from insert time | Backfilled/imported events are wrong | `occurredAt` (event) + `createdAt` (insert) |
| T4 | No public/internal note separation | Internal notes could leak | `publicNote` and `internalNote`; public projection excludes internal |
| T5 | Mutable by default | Violates the business rule | Append-only service + Mongoose hooks + restricted DB user |
| T6 | No indexes | Tracking timeline queries scan the collection | `{parcelId: 1, occurredAt: 1, _id: 1}` |
| T7 | No request correlation | Hard to debug duplicate events | `requestId` |

### 2.7 Missing Collections

| Collection | Why it is needed |
|---|---|
| `pricing_rules` | Prices must be versioned, auditable, and changeable without a deploy |
| `audit_logs` | Admin actions (cancel, refund, role change, branch deactivation) need accountability |
| `idempotency_keys` | Safe retries for booking, payment initiation, and refunds |
| `locations` (optional) | Consistent division/district/area dropdowns and validation |

### 2.8 Relationship and Constraint Gaps

- No explicit `user → branch` relationship for operators.
- No unique constraint on `trackingId`.
- No unique constraint on `branchCode` normalization.
- No unique constraint on successful payments.
- No indexes for branch queues, customer lists, or tracking lookups.
- No rule preventing a parcel from referencing an inactive branch at booking.
- No rule preventing a customer from reading another customer's parcel (must be enforced in queries).
- No rule preventing an operator from reading another branch's parcel (must be enforced in queries).

### 2.9 Security Concerns

| Concern | Mitigation |
|---|---|
| PII in parcels and users | Field-level projection; public tracking never returns raw documents |
| NoSQL injection | Zod validation; cast IDs to `ObjectId`; never pass `req.query` directly to Mongoose |
| Mass assignment | Zod whitelists; Mongoose `strict: "throw"`; never spread `req.body` into a model |
| Price tampering | Server computes price; client price ignored |
| Duplicate payments | Unique partial index + idempotency + IPN dedupe |
| Tracking enumeration | Random tracking IDs + rate limiting |
| Sensitive gateway data | Sanitize provider responses; never store card numbers/CVVs |
| Audit tampering | Append-only + least-privilege DB user in production |
| Over-posting role/branch | `role` and `branchId` are not client-editable fields |

---

## 3. Ownership Map: Better Auth vs Application

| Data | Owner | Collection | Writable by app? |
|---|---|---|---|
| Identity, email, password hash, OAuth accounts, sessions, verification tokens | Better Auth | `user`, `account`, `session`, `verification` | Only through Better Auth APIs |
| Role, ban state | Better Auth admin plugin | `user` | Through Better Auth admin APIs only |
| Phone, employee ID, branch assignment | Application fields on `user` | `user` | Phone via Better Auth profile update; employee ID/branch via admin service only |
| Branches, parcels, tracking, payments, pricing, audit | Application | App collections | Through services |

**Rule:** never add `password`, `passwordHash`, `resetToken`, or `sessionToken` to an application Mongoose model. Authentication writes must go through the Better Auth instance.

> The MongoDB adapter maps Better Auth's `id` to MongoDB `_id`. Session user IDs arrive as strings; cast to `ObjectId` when querying app collections.

---

## 4. Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ PARCEL : places
    USER ||--o{ PAYMENT : makes
    USER }o--o| BRANCH : "operator assigned to"
    BRANCH ||--o{ USER : employs
    BRANCH ||--o{ PARCEL : "origin / destination / current"
    PARCEL ||--o{ TRACKING_HISTORY : has
    PARCEL ||--o{ PAYMENT : has
    USER ||--o{ TRACKING_HISTORY : acts
    USER ||--o{ AUDIT_LOG : performs
    PRICING_RULE ||--o{ PARCEL : "priced by snapshot"
    USER ||--o{ IDEMPOTENCY_KEY : owns
    PAYMENT ||--o| PAYMENT : "refund or duplicate of"
    BRANCH ||--o{ TRACKING_HISTORY : "located at"

    USER {
      ObjectId _id
      string name
      string email
      string role
      string phone
      string employeeId
      string branchId
      boolean banned
    }
    BRANCH {
      ObjectId _id
      string branchCode
      string name
      string district
      string area
      boolean isActive
    }
    PARCEL {
      ObjectId _id
      string trackingId
      ObjectId customerId
      ObjectId originBranchId
      ObjectId destinationBranchId
      ObjectId currentBranchId
      string originDistrict
      string destinationDistrict
      string parcelStatus
      string paymentType
      string paymentStatus
      int totalPayable
      int deliveryAttempts
    }
    TRACKING_HISTORY {
      ObjectId _id
      ObjectId parcelId
      string status
      string location
      date occurredAt
    }
    PAYMENT {
      ObjectId _id
      ObjectId parcelId
      ObjectId customerId
      ObjectId originalPaymentId
      string providerTranId
      string type
      string status
      int amount
    }
    PRICING_RULE {
      ObjectId _id
      int version
      int intraDhakaBaseCharge
      int interDistrictBaseCharge
      int perExtraKgCharge
    }
    AUDIT_LOG {
      ObjectId _id
      ObjectId actorId
      string action
      string entityType
      ObjectId entityId
    }
```

> Better Auth's `session`, `account`, and `verification` collections are intentionally omitted from the ERD; they are managed by the library.

---

## 5. Collection Schemas

### 5.1 `user` (Better Auth-managed)

The app does **not** define a competing auth schema. It configures Better Auth's `user` model with additional fields and uses a read-only Mongoose projection for joins.

> **Implementation warning:** do not define a writable Mongoose schema on the `user` collection. Use a read-only model with `strict: false` (or the native collection) for joins, and never write through it. Better Auth owns the schema, validation, and indexes. The `ensure-indexes` script may add the app indexes listed below, but it must not alter Better Auth fields.

**Core fields (Better Auth):**

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | Primary key; Better Auth exposes it as `id` string |
| `name` | string | Required, 2–80 |
| `email` | string | Required, unique, lowercase, verified via Better Auth |
| `emailVerified` | boolean | Managed by Better Auth |
| `image` | string, nullable | Google avatar or uploaded image (future) |
| `createdAt` | date | Managed |
| `updatedAt` | date | Managed |

**Admin plugin fields:**

| Field | Type | Notes |
|---|---|---|
| `role` | enum `CUSTOMER`, `OPERATOR`, `ADMIN` | Default `CUSTOMER`; index; never client-writable |
| `banned` | boolean | Default `false` |
| `banReason` | string, nullable | Required when banning |
| `banExpires` | date, nullable | Optional temporary ban |

**Application additional fields:**

| Field | Type | Notes |
|---|---|---|
| `phone` | string, nullable | E.164 format; unique partial index; normalized on write |
| `employeeId` | string, nullable | Unique partial index; required for `OPERATOR` (service-enforced) |
| `branchId` | string, nullable | ObjectId hex; required for `OPERATOR`; index; never client-writable |

**Indexes:**

```text
{ email: 1 } unique            (Better Auth)
{ role: 1 }
{ branchId: 1 }
{ phone: 1 } unique, partial { phone: { $type: "string" } }
{ employeeId: 1 } unique, partial { employeeId: { $type: "string" } }
```

**Validation:**

- `role` must be one of the three values.
- `OPERATOR` must have `branchId` and `employeeId`.
- `branchId` must reference an existing branch (service check).
- `phone` must match `^\+8801[3-9]\d{8}$`.
- `employeeId` format to be confirmed (proposed `^EMP-\d{4,6}$`).
- Demoting/deactivating the last active `ADMIN` is forbidden.

**Why no separate `profiles` collection?** The additional fields are small and stable. A separate profile table would add joins without benefit. If the profile grows (multiple addresses, preferences), add `customer_profiles` later keyed by `userId`.

### 5.2 `session`, `account`, `verification` (Better Auth-managed)

Do not modify these schemas manually. Configure behavior through Better Auth:

- Session expiry (proposed 7 days, update age 1 day).
- Cookie cache disabled or very short so role/branch changes take effect quickly.
- Account linking for trusted Google emails.
- Email verification and password reset callbacks.

### 5.3 `branches`

| Field | Type | Required | Constraints / Default | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | | |
| `branchCode` | string | yes | unique, uppercase, trim, 2–20 | Public identifier, e.g. `DHK-001` |
| `name` | string | yes | 2–100, trim | |
| `address` | string | yes | 10–300, trim | |
| `division` | string | yes | from location list | Reporting/filtering; must match `district` |
| `district` | string | yes | from location list | Pricing uses this |
| `area` | string | yes | from location list | |
| `postcode` | string | no | 4–6 digits | |
| `phone` | string | yes | E.164 | |
| `email` | string | no | valid email | |
| `isActive` | boolean | yes | default `true` | Only active branches bookable |
| `deactivatedAt` | date | no | | |
| `deactivatedBy` | ObjectId → user | no | | |
| `createdBy` | ObjectId → user | no | | |
| `createdAt` | date | auto | | |
| `updatedAt` | date | auto | | |

**Indexes:**

```text
{ branchCode: 1 } unique
{ division: 1, district: 1 }
{ district: 1, area: 1 }
{ isActive: 1 }
{ name: 1 }
```

**Rules:**

- No hard delete.
- Cannot deactivate a branch with parcels currently `RECEIVED_AT_ORIGIN`, `IN_TRANSIT`, `AT_DESTINATION_BRANCH`, or `OUT_FOR_DELIVERY` without an explicit admin override + audit log (proposed).
- New bookings require `isActive: true` for both origin and destination.

### 5.4 `contactAddress` (embedded, not a collection)

Used inside `parcels.sender` and `parcels.receiver` with `_id: false`.

| Field | Type | Required | Constraints |
|---|---|---|---|
| `name` | string | yes | 2–80 |
| `phone` | string | yes | E.164 |
| `email` | string | no | valid email |
| `address` | string | yes | 10–300 |
| `district` | string | yes | from location list |
| `area` | string | yes | from location list |
| `postcode` | string | no | 4–6 digits |

> This is a **snapshot**. Changing the customer's profile later must not change existing parcels.

### 5.5 `parcels`

| Field | Type | Required | Constraints / Default | Notes |
|---|---|---|---|---|
| `_id` | ObjectId | auto | | Internal ID |
| `trackingId` | string | yes | unique, immutable, `PP` + 10 Crockford Base32 chars | Public identifier |
| `customerId` | ObjectId → user | yes | index | Owner; immutable |
| `bookedBy` | ObjectId → user | yes | | Customer or operator |
| `bookingSource` | enum `ONLINE`, `BRANCH` | yes | | Counter bookings later |
| `sender` | `contactAddress` | yes | embedded | Snapshot |
| `receiver` | `contactAddress` | yes | embedded | Snapshot |
| `originBranchId` | ObjectId → branch | yes | index | Must be active at booking |
| `destinationBranchId` | ObjectId → branch | yes | index | Must be active at booking |
| `originDistrict` | string | yes | snapshot | Copied from origin branch at booking; used by public tracking/reporting |
| `destinationDistrict` | string | yes | snapshot | Copied from destination branch at booking; used by public tracking/reporting |
| `currentBranchId` | ObjectId → branch | no | default `null` | `null` while in transit |
| `inTransitToBranchId` | ObjectId → branch | no | default `null` | Destination of current leg |
| `category` | enum (see §6) | yes | | |
| `description` | string | no | max 500 | |
| `weightGrams` | int | yes | 1–50000 | Declared weight |
| `chargeableWeightKg` | int | yes | computed | `ceil(weightGrams / 1000)` |
| `declaredValue` | int | yes | min 0, max configurable | BDT |
| `deliveryInstructions` | string | no | max 500 | |
| `parcelStatus` | enum (see §6) | yes | no default; set by service | |
| `paymentType` | enum `PREPAID`, `COD` | yes | | |
| `paymentStatus` | enum (see §6) | yes | default `UNPAID` | |
| `deliveryCharge` | int | yes | min 0 | BDT |
| `totalPayable` | int | yes | min 0 | BDT; equals deliveryCharge in MVP |
| `codCollectedAmount` | int | yes | default 0 | Equals `totalPayable` after COD delivery; tendered/change are stored on the payment record |
| `pricing` | subdocument | yes | see below | Immutable snapshot |
| `cancellation` | subdocument | no | | |
| `delivery` | subdocument | no | | |
| `estimatedDeliveryDate` | date | no | | Optional SLA |
| `deliveryAttempts` | int | yes | default 0, max configurable | Incremented on each failed delivery |
| `lastDeliveryAttemptAt` | date | no | | Last failed attempt |
| `lastStatusAt` | date | yes | default now | Updated on every transition |
| `createdAt` | date | auto | | |
| `updatedAt` | date | auto | | |

**`pricing` subdocument (`_id: false`):**

| Field | Type | Notes |
|---|---|---|
| `routeType` | enum `INTRA_DHAKA`, `INTER_DISTRICT` | Derived from branch districts |
| `chargeableWeightKg` | int | Snapshot |
| `baseCharge` | int | 60 or 120 |
| `extraKgCount` | int | `max(0, chargeable - 1)` |
| `perExtraKgCharge` | int | 20 |
| `extraKgCharge` | int | `extraKgCount * perExtraKgCharge` |
| `pricingRuleId` | ObjectId → pricing_rule | |
| `pricingVersion` | int | |
| `calculatedAt` | date | |

**`cancellation` subdocument (`_id: false`):**

| Field | Type | Notes |
|---|---|---|
| `cancelledAt` | date | |
| `cancelledBy` | ObjectId → user | |
| `cancelledByRole` | enum | Snapshot |
| `reason` | string | 5–500, required |
| `fromStatus` | enum | Status before cancellation |
| `refundRequired` | boolean | Default `false`; `true` when a captured prepaid payment must be refunded |

**`delivery` subdocument (`_id: false`):**

| Field | Type | Notes |
|---|---|---|
| `deliveredAt` | date | |
| `deliveredBy` | ObjectId → user | Operator |
| `receivedByName` | string | 2–80 |
| `receivedByRelation` | string | 2–50 |
| `note` | string | max 300 |

**Indexes:**

```text
{ trackingId: 1 } unique
{ customerId: 1, createdAt: -1 }
{ currentBranchId: 1, parcelStatus: 1, updatedAt: -1 }
{ originBranchId: 1, parcelStatus: 1, createdAt: -1 }
{ destinationBranchId: 1, parcelStatus: 1, createdAt: -1 }
{ inTransitToBranchId: 1, parcelStatus: 1 }
{ parcelStatus: 1, createdAt: -1 }
{ paymentType: 1, paymentStatus: 1 }
{ paymentType: 1, paymentStatus: 1, parcelStatus: 1 }
{ paymentStatus: 1, updatedAt: -1 }
{ receiver.phone: 1 }
{ createdAt: -1 }
```

**Immutability:**

- `trackingId`, `customerId`, `sender`, `receiver`, `pricing`, `createdAt` never change after creation.
- `parcelStatus` changes only through the state machine.
- `deliveryCharge`/`totalPayable` never change after creation in MVP. If a weight correction is needed, it must be an admin-only, audited reprice (open question).

**Concurrency:**

- Enable Mongoose `optimisticConcurrency`.
- Every transition uses a conditional update:
  ```text
  findOneAndUpdate(
    { _id, parcelStatus: expectedFrom },
    { $set: { parcelStatus: to, lastStatusAt: now, ... } },
    { new: true, runValidators: true }
  )
  ```
- If no document matches, return `409 CONFLICT` (someone else changed it).

**Parcel `paymentStatus` transitions (must be explicit and tested):**

| From | Trigger | To | Notes |
|---|---|---|---|
| `UNPAID` | Prepaid booking created | `UNPAID` | No gateway session yet |
| `UNPAID` | Payment session initiated | `PENDING` | Set atomically with the payment record |
| `PENDING` | Verified payment success | `PAID` | Parcel moves `PENDING_PAYMENT → BOOKED` |
| `PENDING` | Gateway failure/cancel/expiry | `FAILED` | Customer may retry |
| `FAILED` | Retry initiated | `PENDING` | Reuse or create a payment attempt |
| `PAID` | Parcel cancelled before receipt | `REFUND_PENDING` | Refund task created |
| `PAID` | Admin refund completed | `REFUNDED` | Refund record linked to original payment |
| `UNPAID` (COD) | Delivery with cash | `PAID` | Atomic with delivery |
| `UNPAID` (COD) | Cancelled before delivery | `UNPAID` | No money collected |
| `PAID` | Late/duplicate verified payment for cancelled/delivered parcel | `REFUND_PENDING` | Never resurrect the parcel |
| `UNPAID`/`FAILED` (cancelled parcel) | Late verified payment | `REFUND_PENDING` | Money captured after cancellation; refund path |
| `REFUND_PENDING` | Refund completed | `REFUNDED` | Terminal for payment status |

### 5.6 `tracking_histories`

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | auto | |
| `parcelId` | ObjectId → parcel | yes | Index |
| `status` | enum | yes | Status **after** the event |
| `previousStatus` | enum, nullable | no | `null` for the booking event |
| `location` | string | yes | Human-readable snapshot, e.g. `Dhaka — Mirpur Branch` |
| `branchId` | ObjectId → branch, nullable | no | `null` for system events |
| `actorId` | ObjectId → user, nullable | no | `null` for system events |
| `actorRole` | enum `CUSTOMER`, `OPERATOR`, `ADMIN`, `SYSTEM` | yes | Snapshot |
| `actorName` | string | yes | Snapshot; never shown publicly |
| `source` | enum `CUSTOMER`, `OPERATOR`, `ADMIN`, `SYSTEM` | yes | |
| `publicNote` | string, max 200 | no | Safe for public tracking |
| `internalNote` | string, max 500 | no | Staff/admin only |
| `occurredAt` | date | yes | Event time (UTC) |
| `requestId` | string | no | Correlation |
| `createdAt` | date | auto | Insert time |

> System events (payment verified, expiry) use `location = "System"`, `branchId = null`, `actorId = null`, and `actorName = "System"`. Booking events use the origin branch display name.

**Indexes:**

```text
{ parcelId: 1, occurredAt: 1, _id: 1 }
{ branchId: 1, occurredAt: -1 }
{ actorId: 1, occurredAt: -1 }
```

**Append-only enforcement:**

- No update/delete routes or service methods.
- Mongoose `pre("findOneAndUpdate")`, `pre("updateOne")`, `pre("deleteOne")`, etc. throw.
- Production DB user has `insert` and `find` but **not** `update`/`delete` on this collection (documented operational step).
- No TTL index.

### 5.7 `payments`

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | auto | |
| `parcelId` | ObjectId → parcel | yes | Index |
| `customerId` | ObjectId → user | yes | Index |
| `originalPaymentId` | ObjectId → payment, nullable | no | For `REFUND` records and duplicate/late captures; points to the primary successful payment |
| `type` | enum `PREPAID`, `COD`, `REFUND` | yes | |
| `method` | enum `SSLCOMMERZ`, `CASH` | yes | |
| `status` | enum `INITIATED`, `PENDING`, `SUCCESS`, `FAILED`, `CANCELLED`, `REFUND_PENDING`, `REFUNDED` | yes | |
| `amount` | int | yes | BDT; required amount |
| `currency` | string | yes | `BDT` |
| `providerTranId` | string, nullable | no | Required for `SSLCOMMERZ`; server-generated; unique partial on string type; used to match the IPN. Omitted (not `null`) for COD. |
| `providerTransactionId` | string, nullable | no | SSLCommerz `bank_tran_id` or equivalent; unique partial on string type |
| `providerValidationId` | string, nullable | no | SSLCommerz `val_id` |
| `providerSessionKey` | string, nullable | no | Gateway session key |
| `providerStatus` | string, nullable | no | Raw gateway status (sanitized) |
| `providerResponse` | object, nullable | no | Sanitized subset only |
| `idempotencyKey` | string, nullable | no | Unique partial on string type |
| `failureReason` | string, nullable | no | |
| `tenderedAmount` | int, nullable | no | Cash received (COD) |
| `changeAmount` | int, nullable | no | Cash returned (COD) |
| `collectedBy` | ObjectId → user, nullable | no | COD collector |
| `refundAmount` | int, nullable | no | On the original payment: total refunded so far; on a `REFUND` record: amount returned |
| `refundReason` | string, nullable | no | Required when a refund is created (5–500) |
| `refundedBy` | ObjectId → user, nullable | no | Admin who approved the refund |
| `refundedAt` | date, nullable | no | Completion time |
| `initiatedAt` | date | yes | |
| `paidAt` | date, nullable | no | |
| `failedAt` | date, nullable | no | |
| `createdAt` | date | auto | |
| `updatedAt` | date | auto | |

**Indexes:**

```text
{ providerTranId: 1 } unique, partial { providerTranId: { $type: "string" } }
{ providerTransactionId: 1 } unique, partial { providerTransactionId: { $type: "string" } }
{ idempotencyKey: 1 } unique, partial { idempotencyKey: { $type: "string" } }
{ parcelId: 1, type: 1 } unique, partial { status: "SUCCESS" }
{ originalPaymentId: 1 }
{ originalPaymentId: 1 } unique, partial { type: "REFUND" }   # MVP: one refund record per original payment
{ customerId: 1, createdAt: -1 }
{ status: 1, createdAt: -1 }
{ type: 1, status: 1 }
{ parcelId: 1, createdAt: -1 }
```

**Rules:**

- Exactly one successful `PREPAID` payment and one successful `COD` payment per parcel.
- `providerTranId` is generated server-side before the gateway call for `SSLCOMMERZ` payments and is unique; it is the lookup key for the IPN. It is **omitted** for `COD`.
- Unique provider/idempotency indexes use a partial filter on string type, not `sparse`. MongoDB's `sparse` still indexes explicit `null` values, so a second `null` would violate the unique index; always omit the field instead of writing `null`.
- A `REFUND` record may be added; the original success record is not deleted. It must set `originalPaymentId`.
- A verified payment that arrives for a cancelled/delivered parcel, or a second verified payment for an already-paid parcel/type, is recorded with `status = REFUND_PENDING` and `originalPaymentId` set to the primary payment. It is **never** recorded as a second `SUCCESS`.
- `amount` must equal `parcel.totalPayable` for prepaid and COD in MVP. For `REFUND` records, `amount` is the amount being returned and must be `<=` the original captured amount.
- `tenderedAmount >= amount` for COD; `changeAmount = tenderedAmount - amount`.
- Never store card numbers, CVV, full gateway payloads, or credentials.
- Gateway amount/currency must match the expected values before marking success.
- Refund creation requires `refundReason`, `refundedBy`, and an `Idempotency-Key`; a completed refund cannot be replayed into a second refund.
- MVP creates **one** `REFUND` record per original payment (its `amount` may be less than the captured amount, i.e. a single partial refund). Enforce this with a partial unique index on `{ originalPaymentId: 1 }` where `type = "REFUND"`. Multi-tranche partial refunds are deferred and would require dropping that index.

**Payment record status transitions:**

| From | Trigger | To |
|---|---|---|
| `INITIATED` | Gateway session created | `PENDING` |
| `PENDING` | Verified success, first payment | `SUCCESS` |
| `PENDING` | Gateway failure | `FAILED` |
| `PENDING` | Customer/admin cancels session | `CANCELLED` |
| `INITIATED` (new `REFUND` record) | Admin approves refund | `REFUND_PENDING` |
| `REFUND_PENDING` (the `REFUND` record) | Gateway confirms refund | `REFUNDED` |
| `PENDING` (new attempt) | Duplicate or late verified capture | `REFUND_PENDING` on the new record (`originalPaymentId` set); the existing `SUCCESS` record is unchanged |

> **Refund accounting:** the original captured payment keeps `status = SUCCESS`; its `refundAmount` is incremented. The separate `REFUND` record owns the refund lifecycle. Parcel `paymentStatus` moves to `REFUND_PENDING` and then `REFUNDED`.

### 5.8 `pricing_rules`

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | auto | |
| `version` | int | yes | Unique, monotonic |
| `name` | string | no | Human-readable label for admins |
| `currency` | string | yes | `BDT` |
| `intraDhakaBaseCharge` | int | yes | Default 60 |
| `interDistrictBaseCharge` | int | yes | Default 120 |
| `perExtraKgCharge` | int | yes | Default 20 |
| `maxWeightGrams` | int | yes | Default 50000 |
| `effectiveFrom` | date | yes | |
| `effectiveTo` | date, nullable | no | |
| `activatedAt` | date, nullable | no | When this rule became the active rule |
| `deactivatedAt` | date, nullable | no | When a newer rule replaced it |
| `isActive` | boolean | yes | Only one active rule |
| `createdBy` | ObjectId → user | yes | |
| `createdAt` | date | auto | |
| `updatedAt` | date | auto | |

**Indexes:**

```text
{ version: 1 } unique
{ isActive: 1 } unique, partial { isActive: true }
{ effectiveFrom: -1 }
```

**Rules:**

- Charges are non-negative integers.
- `effectiveFrom < effectiveTo` when both exist.
- Only one active rule; creating a new active rule deactivates the previous one in a transaction.
- Existing parcels keep their `pricing` snapshot; changing rules never reprices history.

### 5.9 `audit_logs`

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | auto | |
| `actorId` | ObjectId → user, nullable | no | `null` for system |
| `actorRole` | enum `CUSTOMER`, `OPERATOR`, `ADMIN`, `SYSTEM` | yes | Snapshot |
| `action` | string | yes | E.g. `PARCEL_CANCELLED`, `PAYMENT_REFUNDED` |
| `entityType` | string | yes | E.g. `PARCEL`, `USER`, `BRANCH` |
| `entityId` | ObjectId, nullable | no | |
| `before` | object, nullable | no | Sanitized diff |
| `after` | object, nullable | no | Sanitized diff |
| `reason` | string, nullable | no | Required for cancellations/refunds |
| `requestId` | string, nullable | no | |
| `ipHash` | string, nullable | no | HMAC-SHA256 with a server-side salt; never the raw IP |
| `userAgent` | string, nullable | no | Truncated |
| `createdAt` | date | auto | |

**Indexes:**

```text
{ entityType: 1, entityId: 1, createdAt: -1 }
{ actorId: 1, createdAt: -1 }
{ createdAt: -1 }
```

**Append-only**, same enforcement as tracking. Retention period to be confirmed (proposed 2 years). Retention is enforced by archiving to cold storage, **not** by a TTL index, so audit history is not silently destroyed.

### 5.10 `idempotency_keys`

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | auto | |
| `key` | string | yes | Client-provided UUID |
| `userId` | ObjectId → user | yes | |
| `endpoint` | string | yes | E.g. `POST /api/v1/parcels` |
| `requestHash` | string | yes | Hash of normalized request body |
| `status` | enum `IN_PROGRESS`, `COMPLETED` | yes | |
| `responseStatus` | int, nullable | no | |
| `responseBody` | object, nullable | no | Sanitized response for replay |
| `createdAt` | date | yes | |
| `expiresAt` | date | yes | TTL index, proposed 24 hours |

**Indexes:**

```text
{ userId: 1, endpoint: 1, key: 1 } unique
{ expiresAt: 1 } TTL, expireAfterSeconds: 0
```

**Rules:**

- Same key + same request hash → replay stored response.
- Same key + different request hash → `409 IDEMPOTENCY_KEY_REUSED`.
- Booking, payment initiation, and refunds require this header.

### 5.11 `locations` (optional, recommended)

| Field | Type | Required | Notes |
|---|---|---|---|
| `_id` | ObjectId | auto | |
| `division` | string | yes | E.g. `Dhaka` |
| `district` | string | yes | Unique |
| `areas` | string[] | yes | Sorted, non-empty |
| `isActive` | boolean | yes | Default `true` |
| `createdAt` | date | auto | |
| `updatedAt` | date | auto | |

**Indexes:**

```text
{ district: 1 } unique
{ division: 1, district: 1 }
```

Seed from an authoritative Bangladesh location dataset. If this is deferred, use a shared static JSON file and validate against it.

---

## 6. Enum Catalog

### 6.1 Roles

```text
CUSTOMER | OPERATOR | ADMIN
```

### 6.2 Parcel Status

```text
PENDING_PAYMENT
BOOKED
RECEIVED_AT_ORIGIN
IN_TRANSIT
AT_DESTINATION_BRANCH
OUT_FOR_DELIVERY
DELIVERED
CANCELLED
RETURNED        (reserved, not implemented in MVP)
```

**Public `statusLabel` mapping (computed, not stored):**

| Status | Public label |
|---|---|
| `PENDING_PAYMENT` | Awaiting payment |
| `BOOKED` | Booking confirmed |
| `RECEIVED_AT_ORIGIN` | Received at origin |
| `IN_TRANSIT` | In transit |
| `AT_DESTINATION_BRANCH` | At destination branch |
| `OUT_FOR_DELIVERY` | Out for delivery |
| `DELIVERED` | Delivered |
| `CANCELLED` | Cancelled |
| `RETURNED` | Returned |

The public API maps `tracking_histories.publicNote` to the response field `message`; internal notes are never exposed.

### 6.3 Payment Type

```text
PREPAID | COD
```

### 6.4 Parcel Payment Status

```text
UNPAID | PENDING | PAID | REFUND_PENDING | REFUNDED | FAILED
```

### 6.5 Payment Record Status

```text
INITIATED | PENDING | SUCCESS | FAILED | CANCELLED | REFUND_PENDING | REFUNDED
```

### 6.6 Payment Method

```text
SSLCOMMERZ | CASH
```

### 6.7 Booking Source

```text
ONLINE | BRANCH
```

### 6.8 Route Type

```text
INTRA_DHAKA | INTER_DISTRICT
```

### 6.9 Parcel Category (proposed)

```text
DOCUMENT | ELECTRONICS | CLOTHING | FOOD | FRAGILE | COSMETICS | BOOKS | OTHER
```

### 6.10 Actor / Source

```text
CUSTOMER | OPERATOR | ADMIN | SYSTEM
```

### 6.11 Audit Actions (initial set)

```text
USER_ROLE_CHANGED
USER_BANNED
USER_UNBANNED
OPERATOR_CREATED
OPERATOR_REASSIGNED
OPERATOR_DEACTIVATED
BRANCH_CREATED
BRANCH_UPDATED
BRANCH_DEACTIVATED
BRANCH_REACTIVATED
PARCEL_CANCELLED
PARCEL_REPRICED
PAYMENT_REFUNDED
COD_COLLECTED
PRICING_RULE_CREATED
PRICING_RULE_ACTIVATED
```

---

## 7. Index Plan and Rationale

| Collection | Index | Query it supports |
|---|---|---|
| `user` | `{ email: 1 }` unique | Login (Better Auth) |
| `user` | `{ role: 1 }` | Admin user lists |
| `user` | `{ branchId: 1 }` | Branch operator lists |
| `user` | `{ phone: 1 }` unique partial | Duplicate prevention |
| `user` | `{ employeeId: 1 }` unique partial | Staff lookup |
| `branches` | `{ branchCode: 1 }` unique | Public lookup/booking |
| `branches` | `{ division: 1, district: 1 }` | Admin filters/reporting |
| `branches` | `{ district: 1, area: 1 }` | Branch locator |
| `branches` | `{ isActive: 1 }` | Booking dropdown |
| `parcels` | `{ trackingId: 1 }` unique | Public tracking |
| `parcels` | `{ customerId: 1, createdAt: -1 }` | Customer dashboard |
| `parcels` | `{ currentBranchId: 1, parcelStatus: 1, updatedAt: -1 }` | Operator queue |
| `parcels` | `{ originBranchId: 1, parcelStatus: 1, createdAt: -1 }` | Origin receive queue |
| `parcels` | `{ destinationBranchId: 1, parcelStatus: 1, createdAt: -1 }` | Destination queue |
| `parcels` | `{ inTransitToBranchId: 1, parcelStatus: 1 }` | Inbound queue |
| `parcels` | `{ parcelStatus: 1, createdAt: -1 }` | Admin filters/reports |
| `parcels` | `{ paymentType: 1, paymentStatus: 1 }` | COD outstanding |
| `parcels` | `{ paymentType: 1, paymentStatus: 1, parcelStatus: 1 }` | COD outstanding, non-terminal |
| `parcels` | `{ receiver.phone: 1 }` | Support lookup |
| `tracking_histories` | `{ parcelId: 1, occurredAt: 1, _id: 1 }` | Timeline |
| `payments` | `{ providerTranId: 1 }` unique partial `{ $type: "string" }` | IPN lookup |
| `payments` | `{ providerTransactionId: 1 }` unique partial `{ $type: "string" }` | IPN dedupe |
| `payments` | `{ originalPaymentId: 1 }` | Refund/duplicate linkage |
| `payments` | `{ originalPaymentId: 1 }` unique partial `{ type: "REFUND" }` | One refund record per original (MVP) |
| `payments` | `{ idempotencyKey: 1 }` unique partial `{ $type: "string" }` | Retry safety |
| `payments` | `{ parcelId: 1, type: 1 }` unique partial `{ status: "SUCCESS" }` | One success per type |
| `payments` | `{ customerId: 1, createdAt: -1 }` | Payment history |
| `payments` | `{ status: 1, createdAt: -1 }` | Reconciliation |
| `payments` | `{ type: 1, status: 1 }` | COD reports |
| `pricing_rules` | `{ version: 1 }` unique | Version lookup |
| `pricing_rules` | `{ isActive: 1 }` unique partial | Active rule |
| `audit_logs` | `{ entityType: 1, entityId: 1, createdAt: -1 }` | Entity history |
| `audit_logs` | `{ actorId: 1, createdAt: -1 }` | Actor history |
| `idempotency_keys` | `{ userId: 1, endpoint: 1, key: 1 }` unique | Replay |
| `idempotency_keys` | `{ expiresAt: 1 }` TTL | Cleanup |

**Index policy:**

- `autoIndex` is fine in development, **off** in production.
- Create indexes with a reviewed `ensure-indexes` script during deploy.
- Every new query pattern must be checked with `explain()` before adding an index.
- Avoid unbounded regex queries; use anchored prefixes or text indexes deliberately.

---

## 8. Validation Rules

| Field | Rule |
|---|---|
| `branchCode` | Trim, uppercase, `^[A-Z0-9-]{2,20}$`, unique |
| `originBranchId` | Must exist and be active at booking; sender district may differ from the branch district |
| `destinationBranchId` | Must exist and be active at booking; its district should equal `receiver.district` (proposed) |
| `originDistrict` / `destinationDistrict` | Must equal the respective branch districts at booking; immutable snapshot |
| `division` | Must match the selected `district` in the location list |
| `providerTranId` | Server-generated, unique, immutable; required for `SSLCOMMERZ`, omitted for `COD` |
| `originalPaymentId` | Required for `REFUND` records; for duplicate/late captures, required when a primary successful payment exists. Must reference a payment on the same parcel. |
| `estimatedDeliveryDate` | Optional; if present, must be a valid date and not in the past at booking |
| `deliveryAttempts` | Integer, `0 <= n <= maxAttempts` (configurable; proposed 3) |
| `phone` | E.164 Bangladesh: `^\+8801[3-9]\d{8}$` |
| `email` | Valid email, lowercase, max 254 |
| `name` | 2–80 chars, trimmed, no control characters |
| `address` | 10–300 chars |
| `district` / `area` | Must exist in the location list |
| `weightGrams` | Integer, 1–50000 |
| `declaredValue` | Integer, 0–1,000,000 (configurable) |
| `description` | Max 500 chars, trimmed |
| `deliveryInstructions` | Max 500 chars |
| `trackingId` | `^PP[0-9A-HJKMNP-TV-Z]{10}$` (Crockford Base32, no I/L/O/U) |
| `employeeId` | `^EMP-\d{4,6}$` (proposed) |
| `pricing.version` | Positive integer, unique |
| `payment.amount` | Positive integer, equals `parcel.totalPayable` |
| `refundAmount` | On a `REFUND` record: positive integer `<=` captured amount. On the original payment: accumulator, `0 <= n <= captured amount` |
| `cancelReason` | 5–500 chars, required for admin cancellation |
| ObjectId params | Validate with `mongoose.isValidObjectId` before querying |

**Mongoose settings:**

- `strict: "throw"` — reject unknown fields instead of silently dropping them.
- `runValidators: true` on updates.
- `timestamps: true`.
- `toJSON` transform: `_id → id`, remove `__v`, remove internal notes.
- `optimisticConcurrency: true` on `parcels`.

---

## 9. Data Integrity and Transactions

### 9.1 Operations That Must Be Transactional

| Operation | Writes |
|---|---|
| Create booking | `parcels` insert + initial `tracking_histories` insert (+ `idempotency_keys` update) |
| Prepaid payment success | `payments` update + `parcels.paymentStatus` + `parcels.parcelStatus` (`PENDING_PAYMENT → BOOKED`) + tracking insert |
| Parcel transition | `parcels` conditional update + tracking insert (+ audit if admin) |
| COD delivery | `parcels` update + `payments` insert + tracking insert |
| Cancel with refund | `parcels` update + `payments` update + tracking insert + audit insert |
| Refund completion | `payments` update + `parcels.paymentStatus` + audit insert |
| Duplicate/late verified payment | `payments` insert (`REFUND_PENDING`) + `parcels.paymentStatus` + audit insert |
| Failed delivery attempt | `parcels` update (`deliveryAttempts`, status) + tracking insert |
| Pricing rule activation | deactivate old rule + insert new rule + audit |
| Operator creation | Better Auth user create + branch/employee validation + audit |

### 9.2 Transaction Pattern

```text
const session = await mongoose.startSession();
try {
  await session.withTransaction(async () => {
    // 1. conditional parcel update
    // 2. tracking insert
    // 3. payment insert/update if needed
    // 4. audit insert if needed
  }, {
    readConcern: { level: "snapshot" },
    writeConcern: { w: "majority" }
  });
} finally {
  await session.endSession();
}
```

**Requirements:**

- MongoDB must be a replica set (Atlas or Docker replica set).
- All reads/writes inside the transaction must pass `{ session }`.
- Do not call external APIs (SSLCommerz, email) inside a transaction. Do the external call first, then transact the result.

### 9.3 Idempotency and Duplicate Protection

- Unique index on `trackingId`.
- Unique partial index on successful payment per parcel/type.
- Unique `providerTranId` for the internal transaction reference.
- Unique `providerTransactionId` for IPN dedupe.
- Idempotency keys for booking, payment initiation, and refunds.
- Conditional status updates for transitions.

### 9.4 Ordering Guarantees

- Tracking timeline sorts by `occurredAt`, then `_id`.
- Server timestamps are authoritative; client timestamps are ignored.
- If two events share a timestamp, `_id` provides a stable tiebreaker.

---

## 10. Immutability and Retention

| Data | Rule |
|---|---|
| `tracking_histories` | Append-only; no update/delete; no TTL |
| `audit_logs` | Append-only; no update/delete; retention proposed 2 years |
| `payments` | Never delete; refunds are new records/fields; provider IDs immutable after success |
| `parcels` | Never hard delete; cancel only; terminal states immutable |
| `branches` | Never hard delete; deactivate |
| `user` | Never hard delete if referenced; ban/deactivate; anonymize on legal request |
| `sessions` | Expire naturally; revoke on ban/password change |
| `idempotency_keys` | TTL 24 hours |

---

## 11. Privacy Classification

| Data | Classification | Who can see it |
|---|---|---|
| Tracking ID | Public | Anyone (rate-limited) |
| Parcel status, location, event time | Public | Anyone with the tracking ID |
| Sender/receiver name, phone, address | Confidential | Owner customer, branch operator handling it, admin |
| Customer email | Confidential | Owner, admin |
| Operator name/employee ID | Internal | Admin, the operator themself |
| Payment provider IDs | Internal | Admin, payment service |
| Gateway raw response | Restricted | Backend only; sanitized subset for admin |
| Audit logs | Restricted | Admin |
| Session tokens | Secret | Never returned or logged |
| Password hashes | Secret | Better Auth only |
| IP addresses | Personal | Hashed in audit; not exposed |

**Public tracking projection must include only:** `trackingId`, `parcelStatus`, `statusLabel`, `originDistrict`, `destinationDistrict`, `events[{ status, location, occurredAt, message }]`, and optional `estimatedDeliveryDate`. `message` is the sanitized `publicNote`; internal notes are never included. No names, phones, addresses, branch IDs, actor IDs, or internal notes.

---

## 12. Seed Data (Development Only)

| Data | Value |
|---|---|
| Admin user | Seeded via script from env; forced password change |
| Branches | `DHK-001` Dhaka Mirpur, `CTG-001` Chattogram Agrabad (examples) |
| Pricing rule v1 | 60 / 120 / 20, active |
| Locations | Bangladesh districts/areas subset for development |
| Demo customers/operators | Optional, clearly marked, never in production |

**Rules:**

- Seed script is idempotent (`upsert` by natural key).
- No production seeding of demo parcels or demo passwords.
- Admin password comes from an environment variable, never hard-coded.

---

## 13. Open Questions Affecting the Schema

1. Must every destination have a branch, or can delivery be addressed to a district without a branch?
2. Is the declared weight final, or can an operator record a measured weight that changes the price?
3. What is the maximum parcel weight and are there dimension/volumetric rules?
4. Is there a COD payout/remittance flow to senders, or does ParcelPro keep COD funds?
5. Should partial refunds be supported?
6. What is the audit-log retention period?
7. Is a separate `customer_profiles` collection needed for saved addresses/contacts?
8. Are multiple admins allowed, and is there a super-admin concept?
9. Should phone numbers be unique across users?
10. What is the official employee ID format?
11. Are parcel categories fixed as proposed?
12. Is the location list managed in the database or as static JSON?
13. Should `RETURNED` be implemented in MVP?
14. Do we need a `delivery_attempts` collection for failed deliveries?
15. Should duplicate/late verified payments be refunded automatically or require admin approval?
