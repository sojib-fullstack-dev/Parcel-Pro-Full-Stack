# ParcelPro — Parcel Workflow

> **Status:** Proposed business workflow. No implementation yet.
> **Related:** `DATABASE_SCHEMA.md`, `API_DESIGN.md`, `AUTHENTICATION_AND_AUTHORIZATION.md`

---

## 1. Actors

| Actor | Responsibility |
|---|---|
| Customer | Books, pays, cancels before hand-over, tracks |
| Origin Operator | Receives the parcel, verifies it, dispatches it |
| Destination Operator | Receives the parcel, delivers it, collects COD |
| Admin | Handles exceptions, post-receipt cancellations, refunds, configuration |
| System | Payment verification, expiry, reconciliation, audit |

---

## 2. Parcel States

| State | Meaning | Terminal? |
|---|---|---|
| `PENDING_PAYMENT` | Prepaid booking created; waiting for verified payment | No |
| `BOOKED` | Confirmed; waiting for the origin branch to receive it | No |
| `RECEIVED_AT_ORIGIN` | Origin branch physically has the parcel | No |
| `IN_TRANSIT` | Moving from origin to destination branch | No |
| `AT_DESTINATION_BRANCH` | Destination branch physically has the parcel | No |
| `OUT_FOR_DELIVERY` | With the delivery operator | No |
| `DELIVERED` | Handed to the receiver; payment settled | **Yes** |
| `CANCELLED` | Cancelled before completion | **Yes** |
| `RETURNED` | Returned to sender (reserved, not in MVP) | **Yes** |

### 2.1 State Diagram

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT: Prepaid booking created
    [*] --> BOOKED: COD booking created

    PENDING_PAYMENT --> BOOKED: Payment verified (IPN/validation)
    PENDING_PAYMENT --> CANCELLED: Customer/Admin/Expiry

    BOOKED --> RECEIVED_AT_ORIGIN: Operator receives
    BOOKED --> CANCELLED: Customer/Admin

    RECEIVED_AT_ORIGIN --> IN_TRANSIT: Operator dispatches
    RECEIVED_AT_ORIGIN --> CANCELLED: Admin only

    IN_TRANSIT --> AT_DESTINATION_BRANCH: Destination receives
    IN_TRANSIT --> CANCELLED: Admin only

    AT_DESTINATION_BRANCH --> OUT_FOR_DELIVERY: Operator assigns
    AT_DESTINATION_BRANCH --> CANCELLED: Admin only

    OUT_FOR_DELIVERY --> DELIVERED: Proof + payment guard
    OUT_FOR_DELIVERY --> AT_DESTINATION_BRANCH: Failed attempt

    DELIVERED --> [*]
    CANCELLED --> [*]
    RETURNED --> [*]
```

### 2.2 Transition Matrix

| # | From | Action | To | Actor | Guards | Side Effects | Public Tracking Message |
|---|---|---|---|---|---|---|---|
| 1 | — | Create prepaid booking | `PENDING_PAYMENT` | Customer | Active branches; valid input; price computed | Insert parcel + initial tracking | "Booking created — awaiting payment" |
| 2 | — | Create COD booking | `BOOKED` | Customer | Active branches; valid input; price computed | Insert parcel + initial tracking | "Booking confirmed" |
| 3 | `PENDING_PAYMENT` | Payment verified | `BOOKED` | System | Gateway validation; amount/currency match; not cancelled | Update payment; set `paymentStatus=PAID`; update parcel; tracking | "Payment received — booking confirmed" |
| 4 | `PENDING_PAYMENT` | Customer cancel | `CANCELLED` | Customer | Owner; no successful payment | Cancel pending gateway session; tracking; audit | "Booking cancelled" |
| 5 | `PENDING_PAYMENT` | Admin cancel | `CANCELLED` | Admin | Reason | Cancel pending gateway session; tracking; audit; any late capture goes to the refund path | "Booking cancelled" |
| 6 | `PENDING_PAYMENT` | Expiry job | `CANCELLED` | System | Payment window elapsed (proposed 24h) | Cancel pending session; tracking; audit | "Booking expired" |
| 7 | `BOOKED` | Receive | `RECEIVED_AT_ORIGIN` | Operator (origin) | Operator branch = origin; status `BOOKED` | Set `currentBranchId`; tracking | "Parcel received at origin branch" |
| 8 | `BOOKED` | Customer cancel | `CANCELLED` | Customer | Owner; reason | Tracking; refund if paid | "Booking cancelled" |
| 9 | `BOOKED` | Admin cancel | `CANCELLED` | Admin | Reason | Tracking; audit; refund if paid | "Booking cancelled" |
| 10 | `RECEIVED_AT_ORIGIN` | Dispatch | `IN_TRANSIT` | Operator (origin) | Branch match; destination active; direct route | `inTransitToBranchId`; `currentBranchId=null`; tracking | "Dispatched to destination" |
| 11 | `RECEIVED_AT_ORIGIN` | Admin cancel | `CANCELLED` | Admin | Reason; permitted state | Tracking; audit; refund workflow | "Parcel cancelled" |
| 12 | `IN_TRANSIT` | Arrive | `AT_DESTINATION_BRANCH` | Operator (destination) | Inbound branch match | `currentBranchId=destination`; clear inbound; tracking | "Arrived at destination branch" |
| 13 | `IN_TRANSIT` | Admin cancel | `CANCELLED` | Admin | Reason; permitted state | Tracking; audit; refund workflow | "Parcel cancelled" |
| 14 | `AT_DESTINATION_BRANCH` | Out for delivery | `OUT_FOR_DELIVERY` | Operator (destination) | Branch match | Tracking | "Out for delivery" |
| 15 | `AT_DESTINATION_BRANCH` | Admin cancel | `CANCELLED` | Admin | Reason; permitted state | Tracking; audit; refund workflow | "Parcel cancelled" |
| 16 | `OUT_FOR_DELIVERY` | Deliver (prepaid) | `DELIVERED` | Operator (destination) | Branch match; `paymentStatus=PAID`; proof | Delivery metadata; tracking; audit | "Delivered" |
| 17 | `OUT_FOR_DELIVERY` | Deliver (COD) | `DELIVERED` | Operator (destination) | Branch match; cash >= `totalPayable`; proof | Insert COD payment; update parcel; tracking; audit | "Delivered" |
| 18 | `OUT_FOR_DELIVERY` | Failed attempt | `AT_DESTINATION_BRANCH` | Operator (destination) | Branch match; reason | Tracking; increment `deliveryAttempts` | "Delivery attempted — receiver unavailable" |
| 19 | `OUT_FOR_DELIVERY` | Admin cancel | `CANCELLED` | Admin | **Proposed: not allowed** until returned to branch | — | — |
| 20 | `DELIVERED` / `CANCELLED` / `RETURNED` | Any | — | — | Terminal | Reject | — |

**Invariant:** no endpoint accepts a raw `status` value. Every change is an explicit action with its own guards.

---

## 3. Pricing Algorithm

### 3.1 Inputs

- `originBranch.district`
- `destinationBranch.district`
- `weightGrams`
- Active `pricing_rules` document

### 3.2 Rules

```text
chargeableWeightKg = max(1, ceil(weightGrams / 1000))

if originDistrict == "Dhaka" and destinationDistrict == "Dhaka":
    routeType = INTRA_DHAKA
    baseCharge = rule.intraDhakaBaseCharge      # default 60
else:
    routeType = INTER_DISTRICT
    baseCharge = rule.interDistrictBaseCharge   # default 120

extraKgCount = max(0, chargeableWeightKg - 1)
extraKgCharge = extraKgCount * rule.perExtraKgCharge   # default 20
deliveryCharge = baseCharge + extraKgCharge
totalPayable = deliveryCharge
```

### 3.3 Worked Examples

| Route | Declared Weight | Chargeable Kg | Base | Extra Kg | Extra Charge | Total |
|---|---|---|---|---|---|---|
| Dhaka → Dhaka | 0.4 kg | 1 | 60 | 0 | 0 | **60** |
| Dhaka → Dhaka | 1.0 kg | 1 | 60 | 0 | 0 | **60** |
| Dhaka → Dhaka | 1.01 kg | 2 | 60 | 1 | 20 | **80** |
| Dhaka → Dhaka | 2.4 kg | 3 | 60 | 2 | 40 | **100** |
| Dhaka → Dhaka | 5.0 kg | 5 | 60 | 4 | 80 | **140** |
| Dhaka → Chattogram | 0.5 kg | 1 | 120 | 0 | 0 | **120** |
| Dhaka → Chattogram | 3.0 kg | 3 | 120 | 2 | 40 | **160** |
| Dhaka → Gazipur | 2.4 kg | 3 | 120 | 2 | 40 | **160** |
| Chattogram → Sylhet | 10.0 kg | 10 | 120 | 9 | 180 | **300** |

### 3.4 Rules and Safeguards

- The server computes the price. The client may display a quote but cannot submit a price.
- The active pricing rule is snapshotted into `parcel.pricing`. The 60/120/20 values above are defaults, not hard-coded constants.
- Changing pricing rules never reprices existing parcels.
- `weightGrams` must be 1–50,000 (proposed).
- `Math.ceil` is applied once to grams; no floating-point kg arithmetic.
- Same-branch delivery (origin = destination) is still valid and uses the route rule (both Dhaka = 60).
- Declared value does not affect the charge in MVP.
- Currency is always BDT.
- If the pricing rule is missing/inactive, booking fails with a configuration error (500) and alerts operations.

### 3.5 Weight Verification (Open)

The business rules do not say what happens if the physical weight differs from the declared weight.

Proposed MVP behavior:

1. Operator visually confirms the parcel and may record a measured weight.
2. If the measured weight implies a different charge, the operator cannot reprice directly.
3. The parcel is held and an admin reviews/reprises with an audit log.
4. The customer is notified and may pay the difference or cancel.

This needs your decision. A simpler MVP option is: use declared weight only, and treat discrepancies as an operational exception handled outside the system.

---

## 4. Booking Flow

### 4.1 Prepaid Booking

```mermaid
sequenceDiagram
    participant C as Customer
    participant UI as Next.js
    participant API as Express API
    participant DB as MongoDB
    participant G as SSLCommerz

    C->>UI: Fill booking form
    UI->>API: GET /public/pricing/quote
    API-->>UI: Price breakdown
    C->>UI: Confirm + pay
    UI->>API: POST /parcels (Idempotency-Key)
    API->>DB: Transaction: insert parcel + initial tracking
    API-->>UI: 201 PENDING_PAYMENT (paymentStatus UNPAID)
    UI->>API: POST /parcels/:id/payments
    API->>DB: Set paymentStatus PENDING; create payment record (providerTranId)
    API->>G: Create payment session
    API-->>UI: gatewayUrl
    UI->>G: Redirect customer
    G->>API: IPN (server-to-server)
    API->>G: Validate val_id
    API->>DB: Transaction: payment SUCCESS + parcel BOOKED + tracking
    API-->>G: 200 OK
    G-->>UI: Browser redirect (UX only)
    UI->>API: GET /me/parcels/:id
    API-->>UI: BOOKED
```

**Important:** the browser redirect is not proof of payment. The parcel becomes `BOOKED` only after server-to-server verification.

### 4.2 COD Booking

1. Customer submits the booking with `paymentType = COD`.
2. Server computes the price and creates the parcel directly as `BOOKED`.
3. Initial tracking: public note "Booking confirmed"; internal note records the COD amount (not exposed publicly).
4. Customer drops the parcel at the origin branch.
5. No payment record exists until delivery.

### 4.3 Booking Validation

- Customer is authenticated and email-verified (proposed).
- Origin and destination branches exist and are active.
- The destination branch's district matches the receiver's district (proposed).
- Snapshot `originDistrict` and `destinationDistrict` from the branches; later branch edits do not rewrite history.
- Sender/receiver fields pass validation.
- Category is in the enum.
- Weight is within limits.
- Declared value is within limits.
- `paymentType` is `PREPAID` or `COD`.
- Request has an idempotency key.
- Server ignores any client-supplied price, status, customer ID, or tracking ID.

### 4.4 Initial Tracking Entry

Created in the same transaction as the parcel:

| Field | Value |
|---|---|
| `status` | `PENDING_PAYMENT` or `BOOKED` |
| `previousStatus` | `null` |
| `location` | Origin branch display name |
| `branchId` | `originBranchId` |
| `actorId` | Customer user ID |
| `actorRole` | `CUSTOMER` |
| `actorName` | Customer name snapshot |
| `source` | `CUSTOMER` |
| `publicNote` | "Booking created — awaiting payment" or "Booking confirmed" |

---

## 5. Origin Branch Flow

### 5.1 Receive

**Who:** Operator whose branch is `parcel.originBranchId`.

**Preconditions:**

- Status `BOOKED`.
- Parcel physically presented at the branch.
- Tracking ID matches.

**Steps:**

1. Operator scans or searches the tracking ID.
2. System verifies branch and status.
3. Operator optionally confirms weight/condition and adds a note.
4. System performs an atomic conditional update `BOOKED → RECEIVED_AT_ORIGIN`.
5. System sets `currentBranchId = originBranchId` and `lastStatusAt`.
6. System inserts a tracking entry.
7. Response shows the updated parcel.

**Failure cases:**

- Wrong branch → `403 BRANCH_MISMATCH`.
- Already received → `409 INVALID_STATE_TRANSITION`.
- Cancelled → `409 INVALID_STATE_TRANSITION`.
- Concurrent scan → one succeeds, the other gets `409`.

### 5.2 Dispatch

**Who:** Operator at `currentBranchId`.

**Preconditions:**

- Status `RECEIVED_AT_ORIGIN`.
- `toBranchId` is active.
- In MVP, `toBranchId` equals `destinationBranchId` (direct routing).
- `toBranchId` is not the current branch.

**Steps:**

1. Operator selects the destination/next branch.
2. System performs `RECEIVED_AT_ORIGIN → IN_TRANSIT`.
3. `currentBranchId = null`, `inTransitToBranchId = toBranchId`.
4. Tracking: "Dispatched from {origin} to {destination}".

**Why `currentBranchId = null`?** The parcel is physically between branches. Keeping the old branch would make it appear available in that branch's queue.

---

## 6. Destination Branch Flow

### 6.1 Arrive

**Who:** Operator whose branch equals `inTransitToBranchId` and `destinationBranchId`.

**Steps:**

1. Operator scans the parcel.
2. System performs `IN_TRANSIT → AT_DESTINATION_BRANCH`.
3. `currentBranchId = destinationBranchId`, `inTransitToBranchId = null`.
4. Tracking: "Arrived at destination branch".

**Failure cases:**

- Wrong destination → `403 BRANCH_MISMATCH`.
- Not in transit → `409`.

### 6.2 Out for Delivery

**Who:** Operator at the destination branch.

**Steps:**

1. Operator assigns the parcel to a delivery run.
2. System performs `AT_DESTINATION_BRANCH → OUT_FOR_DELIVERY`.
3. Tracking: "Out for delivery".

### 6.3 Deliver

**Who:** Operator at the destination branch.

**Preconditions:**

- Status `OUT_FOR_DELIVERY`.
- Operator branch equals `currentBranchId`.
- Receiver proof captured: name + relation (+ optional note).
- Payment guard satisfied:
  - Prepaid: `paymentStatus = PAID`.
  - COD: `tenderedAmount >= totalPayable`.

**Prepaid delivery steps:**

1. Verify payment status.
2. Perform `OUT_FOR_DELIVERY → DELIVERED`.
3. Store `delivery` metadata.
4. Tracking: "Delivered".

**COD delivery steps (transaction):**

1. Validate `tenderedAmount >= totalPayable`.
2. Compute `changeAmount = tenderedAmount - totalPayable`.
3. Insert `payments`:
   - `type = COD`
   - `method = CASH`
   - `status = SUCCESS`
   - `amount = totalPayable`
   - `tenderedAmount`
   - `changeAmount`
   - `collectedBy = operator`
   - `paidAt = now`
4. Update parcel:
   - `parcelStatus = DELIVERED`
   - `paymentStatus = PAID`
   - `codCollectedAmount = totalPayable`
   - `delivery` metadata
5. Insert tracking: "Delivered — COD collected".
6. Insert audit log.
7. Commit.

**Why atomic?** If the parcel were marked delivered but the cash record failed, money would be unaccounted for. Both must succeed or neither.

**Overpayment:** accepted; change is recorded. **Underpayment:** rejected with `PAYMENT_REQUIRED`; the parcel remains `OUT_FOR_DELIVERY`.

### 6.4 Failed Delivery

**Who:** Operator at the destination branch.

**Steps:**

1. Operator records a reason (unreachable, refused, wrong address, etc.).
2. System increments `deliveryAttempts` and sets `lastDeliveryAttemptAt`.
3. System performs `OUT_FOR_DELIVERY → AT_DESTINATION_BRANCH`.
4. Tracking: "Delivery attempted — {public reason}".
5. The parcel can be retried or escalated to admin once `maxAttempts` is reached.

**Open questions:**

- Maximum attempts before returning to sender?
- Is there a re-delivery fee?
- Who decides to return?

---

## 7. COD Rules in Detail

### 7.1 Amount

- COD amount = `parcel.totalPayable` = delivery charge in MVP.
- No separate COD fee.
- The customer sees the amount before booking and on the tracking page (if authenticated or via a safe public field? Proposed: show only to the owner and operator, not public).

### 7.2 Collection

- Cash is collected by the delivery operator at the door.
- The operator records the tendered amount in the app.
- The system calculates change.
- A payment record is created atomically with delivery.
- The operator cannot mark a COD parcel delivered without recording cash.

### 7.3 Reconciliation

- Daily COD report: expected vs collected vs outstanding.
- Each collection is linked to an operator and a parcel.
- Discrepancies are audited.
- Future: remittance to sender/merchant (open question).

### 7.4 Refunds for COD

- No refund is needed before delivery because no money was collected.
- After delivery, a refund is a separate admin process (if the business allows it).

---

## 8. Cancellation Rules

### 8.1 Who Can Cancel

| State | Customer | Operator | Admin |
|---|---|---|---|
| `PENDING_PAYMENT` | ✅ own | ❌ | ✅ |
| `BOOKED` | ✅ own | ❌ | ✅ |
| `RECEIVED_AT_ORIGIN` | ❌ | ❌ | ✅ (reason) |
| `IN_TRANSIT` | ❌ | ❌ | ✅ (reason) |
| `AT_DESTINATION_BRANCH` | ❌ | ❌ | ✅ (reason) |
| `OUT_FOR_DELIVERY` | ❌ | ❌ | ❌ proposed |
| `DELIVERED` | ❌ | ❌ | ❌ |
| `CANCELLED` | ❌ | ❌ | ❌ |
| `RETURNED` | ❌ | ❌ | ❌ |

### 8.2 Cancellation Effects

- Set `parcelStatus = CANCELLED`.
- Store `cancellation` metadata (who, when, reason, from status, `refundRequired`).
- Insert tracking entry.
- Insert audit log.
- If prepaid and paid: set `paymentStatus = REFUND_PENDING`, set `refundRequired = true`, and create a refund task.
- If a gateway payment is pending: attempt to cancel/expire it.
- If COD: no refund.
- Cancelled parcels cannot be received, dispatched, or delivered.

### 8.3 Refund Policy (Open)

Proposed:

- Cancelled before origin receipt: full refund of the prepaid delivery charge.
- Cancelled after origin receipt by admin: refund is case-by-case (e.g., service failure), approved by admin.
- MVP: full refund with no gateway-fee deduction (A22); fee handling is a later business decision.
- Refunds are recorded as `REFUND` payments linked to the original payment.

---

## 9. Tracking History Rules

### 9.1 Creation

Exactly one tracking entry per successful state transition:

- Booking created.
- Payment confirmed (if prepaid).
- Received at origin.
- Dispatched.
- Arrived at destination.
- Out for delivery.
- Delivery failed (each attempt).
- Delivered.
- Cancelled.
- Expired (system).

### 9.2 Content

| Field | Public? | Notes |
|---|---|---|
| `status` | Yes | Machine status |
| `statusLabel` | Yes | Computed from `status` (see `DATABASE_SCHEMA.md` §6.2) |
| `location` | Yes | Branch display name / city |
| `occurredAt` | Yes | UTC; displayed in Asia/Dhaka |
| `publicNote` | Yes | Safe message; the public API exposes it as `message` |
| `internalNote` | No | Staff/admin only |
| `actorId` / `actorName` | No | Internal accountability |
| `branchId` | No | Internal |
| `requestId` | No | Debugging |

### 9.3 Public Projection

```text
{
  trackingId,
  parcelStatus,
  statusLabel,
  originDistrict,
  destinationDistrict,
  estimatedDeliveryDate,
  events: [{ status, location, occurredAt, message }]
}
```

No names, phones, emails, street addresses, staff identities, payment details, or internal IDs.

### 9.4 Immutability

- No update/delete API.
- Service layer exposes only `append`.
- Mongoose hooks reject update/delete operations.
- Production DB user lacks update/delete permission on the collection.
- Corrections are made by appending a new event with an internal note, never by editing history.

---

## 10. Concurrency and Idempotency

### 10.1 Concurrent Scans

Two operators scan the same parcel at the same time:

```text
Operator A: findOneAndUpdate({ _id, parcelStatus: "BOOKED" }, { $set: { parcelStatus: "RECEIVED_AT_ORIGIN" } })
Operator B: findOneAndUpdate({ _id, parcelStatus: "BOOKED" }, { $set: { parcelStatus: "RECEIVED_AT_ORIGIN" } })
```

- MongoDB applies one update first.
- The second matches zero documents.
- The service returns `409 CONFLICT` with a message telling the operator to refresh.
- Only one tracking entry is created.

### 10.2 Duplicate IPN

- First IPN: verify, mark success, transition.
- Second IPN for the same `providerTransactionId`: find the payment; if it is already `SUCCESS`, `REFUND_PENDING`, or `REFUNDED`, return `200 OK` without writing.
- A **different** verified payment for an already-paid parcel/type: record it as `REFUND_PENDING` with `originalPaymentId` set; do not double-credit.
- Unique index prevents a second `SUCCESS` row even under a race.

### 10.3 Retry After Timeout

- Booking, payment initiation, and refunds use `Idempotency-Key`.
- Same key + same body returns the stored response.
- Same key + different body returns `409`.
- Payment initiation reuses an existing `INITIATED`/`PENDING` attempt where safe.

### 10.4 Payment After Cancellation

- If a verified payment arrives for a cancelled or already-delivered parcel:
  - Record the captured payment as `REFUND_PENDING` (set `originalPaymentId` if a primary success exists).
  - Do **not** resurrect the parcel or create a second `SUCCESS`.
  - Set the parcel's `paymentStatus = REFUND_PENDING` and audit.
  - Notify the customer and queue a refund.

### 10.5 Amount Mismatch

- If the gateway amount or currency does not match:
  - Do not mark the parcel paid.
  - Record the attempt as `FAILED`; if funds were actually captured, record it as `REFUND_PENDING` with an audit note.
  - Audit and alert.
  - Return a safe response to the gateway.

---

## 11. Edge Cases

| Case | Expected Behavior |
|---|---|
| Customer books 0.4 kg | Chargeable 1 kg |
| Customer books 50.1 kg | Rejected (over max) |
| Origin and destination are the same branch | Allowed; Dhaka-to-Dhaka pricing |
| Origin is Dhaka, destination is Gazipur | Inter-district pricing (120 base) |
| Destination branch deactivated after booking | Existing parcel continues; new bookings blocked; admin alerted |
| Operator reassigned mid-flight | Old branch access revoked; parcel workflow continues at the branch |
| Customer cancels while payment is pending | Cancel parcel; attempt gateway cancel; late payment goes to refund path |
| Payment succeeds twice | Second capture recorded as `REFUND_PENDING`; unique index prevents a second `SUCCESS`; IPN idempotent |
| Verified payment arrives after delivery | Recorded as `REFUND_PENDING`; parcel stays `DELIVERED`; refund queued |
| Operator scans at wrong branch | 403, no state change |
| Operator scans an already delivered parcel | 409, no state change |
| Receiver refuses the parcel | Failed delivery → back to destination branch → admin decision |
| Wrong address | Failed delivery; admin/customer correction policy TBD |
| Parcel lost or damaged | Admin exception flow + audit + refund/claim policy TBD |
| Customer enters a fake weight | Operator verification; admin-only audited reprice if Q6 is approved; otherwise declared weight is final |
| Tracking ID guessed | Random IDs + rate limiting |
| Branch code duplicated | Unique index + 409 |
| Last admin tries to demote self | Rejected |
| System clock differs across servers | Server timestamps only; NTP required |
| Payment IPN delayed by hours | Reconciliation job picks it up; late payment handled |
| Gateway is down | Booking stays `PENDING_PAYMENT`; retry allowed; expiry job cleans up |

---

## 12. Worked End-to-End Examples

### 12.1 Prepaid, Dhaka → Dhaka, 2.4 kg

| Step | Actor | State | Amount | Tracking |
|---|---|---|---|---|
| 1 | Customer | — | — | — |
| 2 | Customer books | `PENDING_PAYMENT` | 100 BDT | "Booking created — awaiting payment" |
| 3 | Customer initiates payment | `PENDING_PAYMENT` (`paymentStatus=PENDING`) | 100 BDT | — |
| 4 | System verifies IPN | `BOOKED` | 100 BDT | "Payment received — booking confirmed" |
| 5 | Origin operator receives | `RECEIVED_AT_ORIGIN` | — | "Parcel received at origin branch" |
| 6 | Origin operator dispatches | `IN_TRANSIT` | — | "Dispatched to destination" |
| 7 | Destination operator arrives | `AT_DESTINATION_BRANCH` | — | "Arrived at destination branch" |
| 8 | Destination operator out for delivery | `OUT_FOR_DELIVERY` | — | "Out for delivery" |
| 9 | Destination operator delivers | `DELIVERED` | — | "Delivered" |

### 12.2 COD, Dhaka → Chattogram, 3 kg

| Step | Actor | State | Cash | Tracking |
|---|---|---|---|---|
| 1 | Customer books | `BOOKED` | — | "Booking confirmed" (COD amount stored internally) |
| 2 | Origin operator receives | `RECEIVED_AT_ORIGIN` | — | "Parcel received at origin branch" |
| 3 | Origin operator dispatches | `IN_TRANSIT` | — | "Dispatched to destination" |
| 4 | Destination operator arrives | `AT_DESTINATION_BRANCH` | — | "Arrived at destination branch" |
| 5 | Destination operator out for delivery | `OUT_FOR_DELIVERY` | — | "Out for delivery" |
| 6 | Receiver tenders 200 BDT | — | 200 | — |
| 7 | Operator records delivery | `DELIVERED` | 160 collected, 40 change | "Delivered — COD collected" |

If the receiver tenders 100 BDT, the delivery is rejected with `PAYMENT_REQUIRED`; the parcel stays `OUT_FOR_DELIVERY`.

### 12.3 Customer Cancels Before Receipt

| Step | Actor | State | Payment |
|---|---|---|---|
| 1 | Customer books prepaid | `PENDING_PAYMENT` | Unpaid |
| 2 | Customer cancels | `CANCELLED` | Unpaid |
| 3 | Gateway session cancelled | `CANCELLED` | — |
| 4 | Late payment arrives | `CANCELLED` | Recorded + refund pending |

### 12.4 Admin Cancels In Transit

| Step | Actor | State | Effect |
|---|---|---|---|
| 1 | Parcel dispatched | `IN_TRANSIT` | — |
| 2 | Admin cancels with reason | `CANCELLED` | Tracking + audit + refund workflow |
| 3 | Destination operator scans | `CANCELLED` | 409; no state change |

---

## 13. Open Workflow Questions

1. Is home pickup supported, or only branch drop-off?
2. Are intermediate hubs used, or is routing always direct?
3. What happens when the measured weight differs from the declared weight?
4. What is the maximum weight and are dimensions/volumetric weight considered?
5. What is the maximum number of delivery attempts?
6. Who pays for return shipping?
7. Is the COD amount remitted to the sender, or retained by ParcelPro?
8. Are partial refunds allowed?
9. Can an admin cancel an `OUT_FOR_DELIVERY` parcel?
10. Can a customer edit receiver details after booking?
11. Is there a re-delivery fee?
12. What is the payment window before `PENDING_PAYMENT` expires? (Proposed: 24h per A28.)
13. Should the public tracking page show the COD amount? (Proposed: no, per A27.)
14. Is a delivery OTP or signature required in a later phase?
15. Are parcels insured by declared value?
16. Should duplicate/late verified payments be refunded automatically or require admin approval?
