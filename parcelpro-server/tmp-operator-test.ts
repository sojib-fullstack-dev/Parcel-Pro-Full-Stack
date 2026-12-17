import dotenv from "dotenv";
import mongoose, { Types } from "mongoose";

import { Branch } from "./src/modules/branch/branch.model.js";
import { Parcel } from "./src/modules/parcel/parcel.model.js";
import { Payment } from "./src/modules/payment/payment.model.js";
import { TrackingHistory } from "./src/modules/tracking/tracking.model.js";

dotenv.config();

const API = process.env.TEST_API_URL ?? "http://localhost:8000";
const CLIENT_ORIGIN = "http://localhost:3000";

let passed = 0;
const failures: string[] = [];

function check(name: string, condition: boolean, details?: unknown) {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failures.push(name);
    console.log(
      `  FAIL  ${name}${details === undefined ? "" : ` -> ${JSON.stringify(details)}`}`
    );
  }
}

interface ApiResult<T = any> {
  status: number;
  body: T;
}

async function api<T = any>(
  path: string,
  options: {
    token?: string;
    method?: string;
    body?: unknown;
  } = {}
): Promise<ApiResult<T>> {
  const response = await fetch(`${API}${path}`, {
    method: options.method ?? "GET",
    headers: {
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      ...(options.body !== undefined
        ? { "Content-Type": "application/json" }
        : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const body = await response.json().catch(() => null);

  return { status: response.status, body };
}

interface TestUser {
  id: string;
  rawId: unknown;
  email: string;
  token: string;
}

async function createUser(
  db: NonNullable<typeof mongoose.connection.db>,
  input: {
    name: string;
    role: "CUSTOMER" | "OPERATOR";
    branchId?: string | null;
    employeeId?: string | null;
  }
): Promise<TestUser> {
  const email = `tmp.op.${Date.now()}.${Math.random()
    .toString(36)
    .slice(2, 8)}@example.test`;
  const password = "TempPass123!";

  const signUp = await fetch(`${API}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: CLIENT_ORIGIN },
    body: JSON.stringify({ name: input.name, email, password }),
  });

  if (!signUp.ok) {
    throw new Error(`Sign up failed (${signUp.status}): ${await signUp.text()}`);
  }

  const userDoc = await db.collection("user").findOne({ email });

  if (!userDoc) {
    throw new Error("User was not created.");
  }

  await db.collection("user").updateOne(
    { _id: userDoc._id },
    {
      $set: {
        role: input.role,
        branchId: input.branchId ?? null,
        employeeId: input.employeeId ?? null,
        banned: false,
      },
    }
  );

  const signIn = await fetch(`${API}/api/auth/sign-in/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: CLIENT_ORIGIN },
    body: JSON.stringify({ email, password }),
  });

  if (!signIn.ok) {
    throw new Error(`Sign in failed (${signIn.status}): ${await signIn.text()}`);
  }

  const setCookies =
    typeof signIn.headers.getSetCookie === "function"
      ? signIn.headers.getSetCookie()
      : [signIn.headers.get("set-cookie")].filter(
          (value): value is string => Boolean(value)
        );
  const cookie = setCookies.map((item) => item.split(";")[0]).join("; ");

  const tokenResponse = await fetch(`${API}/api/auth/token`, {
    headers: { cookie },
  });
  const tokenBody = (await tokenResponse.json().catch(() => null)) as {
    token?: string;
  } | null;

  if (!tokenResponse.ok || !tokenBody?.token) {
    throw new Error(
      `Token request failed (${tokenResponse.status}): ${JSON.stringify(tokenBody)}`
    );
  }

  return {
    id: String(userDoc._id),
    rawId: userDoc._id,
    email,
    token: tokenBody.token,
  };
}

let trackingSeq = 0;

async function createParcel(input: {
  trackingId?: string;
  originBranchId: Types.ObjectId;
  destinationBranchId: Types.ObjectId;
  originDistrict?: string;
  destinationDistrict?: string;
  customerId: string;
  paymentType?: "PREPAID" | "COD";
  paymentStatus?: "UNPAID" | "PAID" | "PENDING";
  status?: string;
  totalPayable?: number;
  deliveryCharge?: number;
  currentBranchId?: Types.ObjectId | null;
  inTransitToBranchId?: Types.ObjectId | null;
  receiverName?: string;
  receiverPhone?: string;
}) {
  trackingSeq += 1;
  const trackingId =
    input.trackingId ??
    `TP${Date.now().toString(36).toUpperCase()}${String(trackingSeq).padStart(
      2,
      "0"
    )}`;
  const totalPayable = input.totalPayable ?? 1200;

  const parcel = await Parcel.create({
    trackingId,
    customerId: input.customerId,
    originBranchId: input.originBranchId,
    destinationBranchId: input.destinationBranchId,
    currentBranchId: input.currentBranchId ?? null,
    inTransitToBranchId: input.inTransitToBranchId ?? null,
    originDistrict: input.originDistrict ?? "Dhaka",
    destinationDistrict: input.destinationDistrict ?? "Chattogram",
    sender: {
      name: "Temp Sender",
      phone: "01700000001",
      address: "House 1, Road 1",
      district: "Dhaka",
      area: "Dhanmondi",
    },
    receiver: {
      name: input.receiverName ?? "Temp Receiver",
      phone: input.receiverPhone ?? "01800000002",
      address: "House 2, Road 2",
      district: "Chattogram",
      area: "Agrabad",
    },
    weightKg: 1,
    chargeableWeightKg: 1,
    description: "Temp operator test parcel",
    paymentType: input.paymentType ?? "COD",
    paymentStatus: input.paymentStatus ?? "UNPAID",
    status: input.status ?? "BOOKED",
    deliveryCharge: input.deliveryCharge ?? 100,
    totalPayable,
  });

  return parcel;
}

async function countTracking(parcelId: Types.ObjectId | string) {
  return TrackingHistory.countDocuments({
    parcelId: new Types.ObjectId(String(parcelId)),
  });
}

async function latestTracking(parcelId: Types.ObjectId | string) {
  return TrackingHistory.findOne({
    parcelId: new Types.ObjectId(String(parcelId)),
  })
    .sort({ occurredAt: -1, _id: -1 })
    .lean();
}

async function countPayments(parcelId: Types.ObjectId | string) {
  return Payment.countDocuments({
    parcelId: new Types.ObjectId(String(parcelId)),
  });
}

async function main() {
  await mongoose.connect(process.env.DATABASE_URL!);
  const db = mongoose.connection.db!;

  const health = await api("/");
  if (health.status !== 200) {
    throw new Error(
      `API is not healthy at ${API} (status ${health.status}). Start the server first.`
    );
  }

  const runTag = `${Date.now().toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`.toUpperCase();

  const branchIds: Types.ObjectId[] = [];
  const parcelIds: Types.ObjectId[] = [];
  const userIds: TestUser[] = [];

  try {
    console.log("\n[setup] Creating temp branches and users...");

    const originBranch = await Branch.create({
      branchCode: `TMP-O-${runTag}`,
      name: `Temp Origin ${runTag}`,
      address: "Origin Test Address",
      district: "Dhaka",
      area: "Dhanmondi",
      phone: "01711111111",
      isActive: true,
    });
    const destBranch = await Branch.create({
      branchCode: `TMP-D-${runTag}`,
      name: `Temp Destination ${runTag}`,
      address: "Destination Test Address",
      district: "Chattogram",
      area: "Agrabad",
      phone: "01722222222",
      isActive: true,
    });
    const otherBranch = await Branch.create({
      branchCode: `TMP-X-${runTag}`,
      name: `Temp Other ${runTag}`,
      address: "Other Test Address",
      district: "Sylhet",
      area: "Zindabazar",
      phone: "01733333333",
      isActive: true,
    });
    const inactiveBranch = await Branch.create({
      branchCode: `TMP-I-${runTag}`,
      name: `Temp Inactive ${runTag}`,
      address: "Inactive Test Address",
      district: "Khulna",
      area: "Sonadanga",
      phone: "01744444444",
      isActive: false,
    });

    branchIds.push(
      originBranch._id as Types.ObjectId,
      destBranch._id as Types.ObjectId,
      otherBranch._id as Types.ObjectId,
      inactiveBranch._id as Types.ObjectId
    );

    const opOrigin = await createUser(db, {
      name: "Origin Operator",
      role: "OPERATOR",
      branchId: String(originBranch._id),
      employeeId: `EMP-O-${runTag}`,
    });
    const opDest = await createUser(db, {
      name: "Destination Operator",
      role: "OPERATOR",
      branchId: String(destBranch._id),
      employeeId: `EMP-D-${runTag}`,
    });
    const opOther = await createUser(db, {
      name: "Other Operator",
      role: "OPERATOR",
      branchId: String(otherBranch._id),
      employeeId: `EMP-X-${runTag}`,
    });
    const opInactive = await createUser(db, {
      name: "Inactive Operator",
      role: "OPERATOR",
      branchId: String(inactiveBranch._id),
      employeeId: `EMP-I-${runTag}`,
    });
    const opNoBranch = await createUser(db, {
      name: "Unassigned Operator",
      role: "OPERATOR",
      branchId: null,
      employeeId: `EMP-N-${runTag}`,
    });
    const customer = await createUser(db, {
      name: "Temp Customer",
      role: "CUSTOMER",
      branchId: null,
    });

    userIds.push(
      opOrigin,
      opDest,
      opOther,
      opInactive,
      opNoBranch,
      customer
    );

    console.log("\n[auth & context]");
    const noAuth = await api("/api/v1/operator/branch");
    check("no token -> 401", noAuth.status === 401, noAuth.body);

    const customerAccess = await api("/api/v1/operator/branch", {
      token: customer.token,
    });
    check("customer token -> 403", customerAccess.status === 403, customerAccess.body);

    const unassigned = await api("/api/v1/operator/branch", {
      token: opNoBranch.token,
    });
    check(
      "operator without branch -> 403 FORBIDDEN",
      unassigned.status === 403 && unassigned.body?.error?.code === "FORBIDDEN",
      unassigned.body
    );

    const inactive = await api("/api/v1/operator/branch", {
      token: opInactive.token,
    });
    check(
      "inactive branch operator -> 403 BRANCH_INACTIVE",
      inactive.status === 403 &&
        inactive.body?.error?.code === "BRANCH_INACTIVE",
      inactive.body
    );

    const summaryOrigin = await api("/api/v1/operator/branch", {
      token: opOrigin.token,
    });
    check("origin summary 200", summaryOrigin.status === 200, summaryOrigin.body);
    check(
      "summary returns branch name/code",
      summaryOrigin.body?.data?.branch?.name === originBranch.name &&
        summaryOrigin.body?.data?.branch?.branchCode === originBranch.branchCode,
      summaryOrigin.body?.data?.branch
    );
    check(
      "new branch queue counts are zero",
      JSON.stringify(summaryOrigin.body?.data?.queues) ===
        JSON.stringify({
          toReceive: 0,
          arriving: 0,
          readyToDispatch: 0,
          atDestination: 0,
          outForDelivery: 0,
          failedDelivery: 0,
          delivered: 0,
        }),
      summaryOrigin.body?.data?.queues
    );
    check(
      "new branch recent activity is empty",
      Array.isArray(summaryOrigin.body?.data?.recentActivity) &&
        summaryOrigin.body.data.recentActivity.length === 0,
      summaryOrigin.body?.data?.recentActivity
    );

    const badDirection = await api("/api/v1/operator/parcels?direction=bogus", {
      token: opOrigin.token,
    });
    check(
      "invalid direction -> 400",
      badDirection.status === 400 &&
        badDirection.body?.error?.code === "VALIDATION_ERROR",
      badDirection.body
    );

    const badStatus = await api("/api/v1/operator/parcels?status=BOGUS", {
      token: opOrigin.token,
    });
    check(
      "invalid status -> 400",
      badStatus.status === 400 &&
        badStatus.body?.error?.code === "VALIDATION_ERROR",
      badStatus.body
    );

    const badId = await api("/api/v1/operator/parcels/not-an-id", {
      token: opOrigin.token,
    });
    check(
      "invalid parcel id -> 404 NOT_FOUND",
      badId.status === 404 && badId.body?.error?.code === "NOT_FOUND",
      badId.body
    );

    console.log("\n[COD happy path]");
    const p1 = await createParcel({
      originBranchId: originBranch._id as Types.ObjectId,
      destinationBranchId: destBranch._id as Types.ObjectId,
      customerId: customer.id,
      receiverName: "Receiver One",
      receiverPhone: "01912345678",
      totalPayable: 1200,
    });
    parcelIds.push(p1._id as Types.ObjectId);

    const originAfterCreate = await api("/api/v1/operator/branch", {
      token: opOrigin.token,
    });
    check(
      "origin toReceive=1 after booking",
      originAfterCreate.body?.data?.queues?.toReceive === 1,
      originAfterCreate.body?.data?.queues
    );

    const originIncoming = await api("/api/v1/operator/parcels?direction=incoming", {
      token: opOrigin.token,
    });
    check(
      "origin incoming queue lists P1",
      originIncoming.status === 200 &&
        originIncoming.body.data.some((item: any) => item.id === String(p1._id)),
      originIncoming.body
    );

    const destIncomingBefore = await api(
      "/api/v1/operator/parcels?direction=incoming",
      { token: opDest.token }
    );
    check(
      "destination incoming queue does not list P1 yet",
      !destIncomingBefore.body.data.some(
        (item: any) => item.id === String(p1._id)
      ),
      destIncomingBefore.body
    );

    const otherAll = await api("/api/v1/operator/parcels?direction=all", {
      token: opOther.token,
    });
    check(
      "other branch parcel list does not include P1",
      otherAll.status === 200 &&
        !otherAll.body.data.some((item: any) => item.id === String(p1._id)),
      otherAll.body
    );

    const originDetailBefore = await api(`/api/v1/operator/parcels/${p1._id}`, {
      token: opOrigin.token,
    });
    check(
      "origin detail availableActions = receive",
      originDetailBefore.status === 200 &&
        JSON.stringify(originDetailBefore.body.data.availableActions) ===
          JSON.stringify(["receive"]),
      originDetailBefore.body
    );

    const destDetailBefore = await api(`/api/v1/operator/parcels/${p1._id}`, {
      token: opDest.token,
    });
    check(
      "cross-branch detail -> 403 BRANCH_MISMATCH",
      destDetailBefore.status === 403 &&
        destDetailBefore.body?.error?.code === "BRANCH_MISMATCH",
      destDetailBefore.body
    );

    const crossReceive = await api(
      `/api/v1/operator/parcels/${p1._id}/receive`,
      { token: opDest.token, method: "POST", body: {} }
    );
    check(
      "cross-branch receive -> 403 BRANCH_MISMATCH",
      crossReceive.status === 403 &&
        crossReceive.body?.error?.code === "BRANCH_MISMATCH",
      crossReceive.body
    );

    const earlyDispatch = await api(
      `/api/v1/operator/parcels/${p1._id}/dispatch`,
      {
        token: opOrigin.token,
        method: "POST",
        body: { toBranchId: String(destBranch._id) },
      }
    );
    check(
      "dispatch before receive -> 409 INVALID_STATE_TRANSITION",
      earlyDispatch.status === 409 &&
        earlyDispatch.body?.error?.code === "INVALID_STATE_TRANSITION",
      earlyDispatch.body
    );

    const receiveP1 = await api(
      `/api/v1/operator/parcels/${p1._id}/receive`,
      {
        token: opOrigin.token,
        method: "POST",
        body: { note: "Sealed box checked" },
      }
    );
    check(
      "receive P1 -> 200 RECEIVED_AT_ORIGIN",
      receiveP1.status === 200 &&
        receiveP1.body?.data?.parcelStatus === "RECEIVED_AT_ORIGIN" &&
        receiveP1.body?.data?.currentBranchId === String(originBranch._id) &&
        receiveP1.body?.data?.inTransitToBranchId === null,
      receiveP1.body
    );

    let p1Tracking = await countTracking(p1._id as Types.ObjectId);
    check("receive creates exactly one tracking event", p1Tracking === 1, p1Tracking);
    const firstEvent = await latestTracking(p1._id as Types.ObjectId);
    check(
      "receive tracking event fields correct",
      firstEvent?.status === "RECEIVED_AT_ORIGIN" &&
        firstEvent?.previousStatus === "BOOKED" &&
        firstEvent?.source === "OPERATOR" &&
        firstEvent?.actorRole === "OPERATOR" &&
        firstEvent?.actorName === "Origin Operator" &&
        firstEvent?.publicNote === "Parcel received at origin branch" &&
        firstEvent?.internalNote === "Sealed box checked" &&
        String(firstEvent?.branchId) === String(originBranch._id) &&
        firstEvent?.location === `Dhaka — ${originBranch.name}`,
      firstEvent
    );

    const originAfterReceive = await api("/api/v1/operator/branch", {
      token: opOrigin.token,
    });
    check(
      "origin readyToDispatch=1 after receive",
      originAfterReceive.body?.data?.queues?.readyToDispatch === 1 &&
        originAfterReceive.body?.data?.queues?.toReceive === 0,
      originAfterReceive.body?.data?.queues
    );

    const duplicateReceive = await api(
      `/api/v1/operator/parcels/${p1._id}/receive`,
      { token: opOrigin.token, method: "POST", body: {} }
    );
    check(
      "duplicate receive -> 409 INVALID_STATE_TRANSITION",
      duplicateReceive.status === 409 &&
        duplicateReceive.body?.error?.code === "INVALID_STATE_TRANSITION",
      duplicateReceive.body
    );
    p1Tracking = await countTracking(p1._id as Types.ObjectId);
    check("duplicate receive does not add tracking", p1Tracking === 1, p1Tracking);

    const crossDispatch = await api(
      `/api/v1/operator/parcels/${p1._id}/dispatch`,
      {
        token: opDest.token,
        method: "POST",
        body: { toBranchId: String(destBranch._id) },
      }
    );
    check(
      "cross-branch dispatch -> 403 BRANCH_MISMATCH",
      crossDispatch.status === 403 &&
        crossDispatch.body?.error?.code === "BRANCH_MISMATCH",
      crossDispatch.body
    );

    const wrongDestination = await api(
      `/api/v1/operator/parcels/${p1._id}/dispatch`,
      {
        token: opOrigin.token,
        method: "POST",
        body: { toBranchId: String(otherBranch._id) },
      }
    );
    check(
      "dispatch to non-destination branch -> 422 BUSINESS_RULE_VIOLATION",
      wrongDestination.status === 422 &&
        wrongDestination.body?.error?.code === "BUSINESS_RULE_VIOLATION",
      wrongDestination.body
    );

    const invalidBranchId = await api(
      `/api/v1/operator/parcels/${p1._id}/dispatch`,
      {
        token: opOrigin.token,
        method: "POST",
        body: { toBranchId: "abc" },
      }
    );
    check(
      "dispatch invalid toBranchId -> 400",
      invalidBranchId.status === 400 &&
        invalidBranchId.body?.error?.code === "VALIDATION_ERROR",
      invalidBranchId.body
    );

    const missingToBranch = await api(
      `/api/v1/operator/parcels/${p1._id}/dispatch`,
      { token: opOrigin.token, method: "POST", body: {} }
    );
    check(
      "dispatch missing toBranchId -> 400",
      missingToBranch.status === 400 &&
        missingToBranch.body?.error?.code === "VALIDATION_ERROR",
      missingToBranch.body
    );

    const parcelAfterWrongDispatch = await Parcel.findById(p1._id).lean();
    check(
      "rejected dispatch leaves status unchanged",
      parcelAfterWrongDispatch?.status === "RECEIVED_AT_ORIGIN",
      parcelAfterWrongDispatch?.status
    );

    const dispatchP1 = await api(
      `/api/v1/operator/parcels/${p1._id}/dispatch`,
      {
        token: opOrigin.token,
        method: "POST",
        body: { toBranchId: String(destBranch._id), note: "Van 7" },
      }
    );
    check(
      "dispatch P1 -> 200 IN_TRANSIT",
      dispatchP1.status === 200 &&
        dispatchP1.body?.data?.parcelStatus === "IN_TRANSIT" &&
        dispatchP1.body?.data?.currentBranchId === null &&
        dispatchP1.body?.data?.inTransitToBranchId === String(destBranch._id),
      dispatchP1.body
    );
    p1Tracking = await countTracking(p1._id as Types.ObjectId);
    check("dispatch adds one tracking event (total 2)", p1Tracking === 2, p1Tracking);
    const dispatchEvent = await latestTracking(p1._id as Types.ObjectId);
    check(
      "dispatch tracking event fields correct",
      dispatchEvent?.status === "IN_TRANSIT" &&
        dispatchEvent?.previousStatus === "RECEIVED_AT_ORIGIN" &&
        dispatchEvent?.publicNote ===
          `Dispatched from ${originBranch.name} to ${destBranch.name}` &&
        dispatchEvent?.internalNote === "Van 7",
      dispatchEvent
    );

    const destAfterDispatch = await api("/api/v1/operator/branch", {
      token: opDest.token,
    });
    check(
      "destination arriving=1 after dispatch",
      destAfterDispatch.body?.data?.queues?.arriving === 1,
      destAfterDispatch.body?.data?.queues
    );

    const originIncomingWhileTransit = await api(
      "/api/v1/operator/parcels?direction=incoming",
      { token: opOrigin.token }
    );
    check(
      "in-transit parcel leaves origin incoming queue",
      !originIncomingWhileTransit.body.data.some(
        (item: any) => item.id === String(p1._id)
      ),
      originIncomingWhileTransit.body
    );

    const crossArrive = await api(
      `/api/v1/operator/parcels/${p1._id}/arrive`,
      { token: opOrigin.token, method: "POST", body: {} }
    );
    check(
      "origin operator arrive -> 403 BRANCH_MISMATCH",
      crossArrive.status === 403 &&
        crossArrive.body?.error?.code === "BRANCH_MISMATCH",
      crossArrive.body
    );

    const arriveP1 = await api(`/api/v1/operator/parcels/${p1._id}/arrive`, {
      token: opDest.token,
      method: "POST",
      body: { note: "Reached hub" },
    });
    check(
      "arrive P1 -> 200 AT_DESTINATION_BRANCH",
      arriveP1.status === 200 &&
        arriveP1.body?.data?.parcelStatus === "AT_DESTINATION_BRANCH" &&
        arriveP1.body?.data?.currentBranchId === String(destBranch._id) &&
        arriveP1.body?.data?.inTransitToBranchId === null,
      arriveP1.body
    );
    p1Tracking = await countTracking(p1._id as Types.ObjectId);
    check("arrive adds one tracking event (total 3)", p1Tracking === 3, p1Tracking);
    const arriveEvent = await latestTracking(p1._id as Types.ObjectId);
    check(
      "arrive tracking event fields correct",
      arriveEvent?.status === "AT_DESTINATION_BRANCH" &&
        arriveEvent?.previousStatus === "IN_TRANSIT" &&
        arriveEvent?.publicNote === "Arrived at destination branch" &&
        arriveEvent?.internalNote === "Reached hub",
      arriveEvent
    );

    const deliverBeforeOut = await api(
      `/api/v1/operator/parcels/${p1._id}/deliver`,
      {
        token: opDest.token,
        method: "POST",
        body: {
          receivedByName: "Receiver One",
          receivedByRelation: "Self",
          cod: { tenderedAmount: 1200 },
        },
      }
    );
    check(
      "deliver before out-for-delivery -> 409 INVALID_STATE_TRANSITION",
      deliverBeforeOut.status === 409 &&
        deliverBeforeOut.body?.error?.code === "INVALID_STATE_TRANSITION",
      deliverBeforeOut.body
    );

    const outP1 = await api(
      `/api/v1/operator/parcels/${p1._id}/out-for-delivery`,
      { token: opDest.token, method: "POST", body: { note: "Route A" } }
    );
    check(
      "out-for-delivery P1 -> 200",
      outP1.status === 200 &&
        outP1.body?.data?.parcelStatus === "OUT_FOR_DELIVERY",
      outP1.body
    );
    p1Tracking = await countTracking(p1._id as Types.ObjectId);
    check("out-for-delivery adds one tracking event (total 4)", p1Tracking === 4, p1Tracking);

    const destWhileOut = await api("/api/v1/operator/branch", {
      token: opDest.token,
    });
    check(
      "destination outForDelivery=1",
      destWhileOut.body?.data?.queues?.outForDelivery === 1 &&
        destWhileOut.body?.data?.queues?.atDestination === 0,
      destWhileOut.body?.data?.queues
    );

    const underpaid = await api(`/api/v1/operator/parcels/${p1._id}/deliver`, {
      token: opDest.token,
      method: "POST",
      body: {
        receivedByName: "Receiver One",
        receivedByRelation: "Self",
        cod: { tenderedAmount: 1000 },
      },
    });
    check(
      "COD underpayment -> 402 PAYMENT_REQUIRED",
      underpaid.status === 402 &&
        underpaid.body?.error?.code === "PAYMENT_REQUIRED",
      underpaid.body
    );
    const p1AfterUnderpaid = await Parcel.findById(p1._id).lean();
    check(
      "underpayment leaves parcel OUT_FOR_DELIVERY and no payment",
      p1AfterUnderpaid?.status === "OUT_FOR_DELIVERY" &&
        (await countPayments(p1._id as Types.ObjectId)) === 0 &&
        (await countTracking(p1._id as Types.ObjectId)) === 4,
      {
        status: p1AfterUnderpaid?.status,
        payments: await countPayments(p1._id as Types.ObjectId),
        tracking: await countTracking(p1._id as Types.ObjectId),
      }
    );

    const missingCash = await api(
      `/api/v1/operator/parcels/${p1._id}/deliver`,
      {
        token: opDest.token,
        method: "POST",
        body: { receivedByName: "Receiver One", receivedByRelation: "Self" },
      }
    );
    check(
      "COD deliver without tenderedAmount -> 400",
      missingCash.status === 400 &&
        missingCash.body?.error?.code === "VALIDATION_ERROR",
      missingCash.body
    );

    const fractionalCash = await api(
      `/api/v1/operator/parcels/${p1._id}/deliver`,
      {
        token: opDest.token,
        method: "POST",
        body: {
          receivedByName: "Receiver One",
          receivedByRelation: "Self",
          cod: { tenderedAmount: 1200.5 },
        },
      }
    );
    check(
      "COD non-integer tenderedAmount -> 400",
      fractionalCash.status === 400,
      fractionalCash.body
    );

    const missingReceiver = await api(
      `/api/v1/operator/parcels/${p1._id}/deliver`,
      {
        token: opDest.token,
        method: "POST",
        body: { receivedByRelation: "Self", cod: { tenderedAmount: 1500 } },
      }
    );
    check(
      "deliver without receiver name -> 400",
      missingReceiver.status === 400 &&
        missingReceiver.body?.error?.code === "VALIDATION_ERROR",
      missingReceiver.body
    );

    const deliverP1 = await api(
      `/api/v1/operator/parcels/${p1._id}/deliver`,
      {
        token: opDest.token,
        method: "POST",
        body: {
          receivedByName: "Receiver One",
          receivedByRelation: "Self",
          note: "Handed over",
          cod: { tenderedAmount: 1500 },
        },
      }
    );
    check(
      "deliver P1 COD -> 200 with correct change",
      deliverP1.status === 200 &&
        deliverP1.body?.data?.parcelStatus === "DELIVERED" &&
        deliverP1.body?.data?.paymentStatus === "PAID" &&
        deliverP1.body?.data?.codCollectedAmount === 1200 &&
        deliverP1.body?.data?.changeAmount === 300 &&
        typeof deliverP1.body?.data?.deliveredAt === "string",
      deliverP1.body
    );

    const p1Doc = await Parcel.findById(p1._id).lean();
    check(
      "P1 document delivery fields persisted",
      p1Doc?.status === "DELIVERED" &&
        p1Doc?.paymentStatus === "PAID" &&
        p1Doc?.codCollectedAmount === 1200 &&
        p1Doc?.delivery?.receivedByName === "Receiver One" &&
        p1Doc?.delivery?.receivedByRelation === "Self" &&
        p1Doc?.delivery?.note === "Handed over" &&
        String(p1Doc?.delivery?.deliveredBy) === opDest.id &&
        String(p1Doc?.currentBranchId) === String(destBranch._id),
      {
        status: p1Doc?.status,
        paymentStatus: p1Doc?.paymentStatus,
        codCollectedAmount: p1Doc?.codCollectedAmount,
        delivery: p1Doc?.delivery,
        currentBranchId: p1Doc?.currentBranchId,
      }
    );

    const p1Payments = await Payment.find({ parcelId: p1._id }).lean();
    check("P1 has exactly one COD payment", p1Payments.length === 1, p1Payments);
    const codPayment = p1Payments[0];
    check(
      "COD payment fields correct",
      codPayment?.type === "COD" &&
        codPayment?.method === "CASH" &&
        codPayment?.status === "SUCCESS" &&
        codPayment?.amount === 1200 &&
        codPayment?.currency === "BDT" &&
        codPayment?.tenderedAmount === 1500 &&
        codPayment?.changeAmount === 300 &&
        String(codPayment?.collectedBy) === opDest.id &&
        Boolean(codPayment?.paidAt),
      codPayment
    );

    p1Tracking = await countTracking(p1._id as Types.ObjectId);
    check("deliver adds one tracking event (total 5)", p1Tracking === 5, p1Tracking);
    const deliveredEvent = await latestTracking(p1._id as Types.ObjectId);
    check(
      "delivered tracking event fields correct",
      deliveredEvent?.status === "DELIVERED" &&
        deliveredEvent?.previousStatus === "OUT_FOR_DELIVERY" &&
        deliveredEvent?.publicNote === "Delivered — COD collected" &&
        deliveredEvent?.internalNote ===
          "Received by Receiver One (Self) — Handed over" &&
        deliveredEvent?.actorName === "Destination Operator",
      deliveredEvent
    );

    const duplicateDeliver = await api(
      `/api/v1/operator/parcels/${p1._id}/deliver`,
      {
        token: opDest.token,
        method: "POST",
        body: {
          receivedByName: "Receiver One",
          receivedByRelation: "Self",
          cod: { tenderedAmount: 1200 },
        },
      }
    );
    check(
      "duplicate deliver -> 409 INVALID_STATE_TRANSITION",
      duplicateDeliver.status === 409 &&
        duplicateDeliver.body?.error?.code === "INVALID_STATE_TRANSITION",
      duplicateDeliver.body
    );
    check(
      "duplicate deliver adds no payment or tracking",
      (await countPayments(p1._id as Types.ObjectId)) === 1 &&
        (await countTracking(p1._id as Types.ObjectId)) === 5,
      {
        payments: await countPayments(p1._id as Types.ObjectId),
        tracking: await countTracking(p1._id as Types.ObjectId),
      }
    );

    const destAfterDeliver = await api("/api/v1/operator/branch", {
      token: opDest.token,
    });
    check(
      "destination delivered=1, outForDelivery=0",
      destAfterDeliver.body?.data?.queues?.delivered === 1 &&
        destAfterDeliver.body?.data?.queues?.outForDelivery === 0 &&
        destAfterDeliver.body?.data?.queues?.failedDelivery === 0,
      destAfterDeliver.body?.data?.queues
    );
    check(
      "recent activity contains branch events",
      destAfterDeliver.body?.data?.recentActivity?.length >= 4 &&
        destAfterDeliver.body.data.recentActivity.every(
          (event: any) =>
            typeof event.message === "string" &&
            typeof event.location === "string" &&
            typeof event.occurredAt === "string"
        ),
      destAfterDeliver.body?.data?.recentActivity
    );

    const destDetailAfter = await api(`/api/v1/operator/parcels/${p1._id}`, {
      token: opDest.token,
    });
    check(
      "delivered detail has no available actions",
      destDetailAfter.status === 200 &&
        Array.isArray(destDetailAfter.body?.data?.availableActions) &&
        destDetailAfter.body.data.availableActions.length === 0,
      destDetailAfter.body?.data?.availableActions
    );
    check(
      "delivered detail shows delivery confirmation",
      destDetailAfter.body?.data?.delivery?.receivedByName === "Receiver One" &&
        destDetailAfter.body?.data?.delivery?.deliveredByName ===
          "Destination Operator" &&
        destDetailAfter.body?.data?.codCollectedAmount === 1200,
      destDetailAfter.body?.data?.delivery
    );
    check(
      "detail timeline has 5 chronological events",
      JSON.stringify(
        (destDetailAfter.body?.data?.timeline ?? []).map(
          (event: any) => event.status
        )
      ) ===
        JSON.stringify([
          "RECEIVED_AT_ORIGIN",
          "IN_TRANSIT",
          "AT_DESTINATION_BRANCH",
          "OUT_FOR_DELIVERY",
          "DELIVERED",
        ]),
      destDetailAfter.body?.data?.timeline
    );

    const publicTracking = await api(
      `/api/v1/public/tracking/${p1.trackingId}`
    );
    check(
      "public tracking returns sanitized DELIVERED timeline",
      publicTracking.status === 200 &&
        publicTracking.body?.data?.parcelStatus === "DELIVERED" &&
        publicTracking.body?.data?.statusLabel === "Delivered" &&
        publicTracking.body?.data?.events?.length === 5 &&
        !JSON.stringify(publicTracking.body).includes("01912345678") &&
        !JSON.stringify(publicTracking.body).includes("Temp Receiver"),
      publicTracking.body
    );

    const originDetailAfter = await api(`/api/v1/operator/parcels/${p1._id}`, {
      token: opOrigin.token,
    });
    check(
      "origin operator loses access once parcel delivered at destination",
      originDetailAfter.status === 403 &&
        originDetailAfter.body?.error?.code === "BRANCH_MISMATCH",
      originDetailAfter.body
    );

    const otherDeliver = await api(
      `/api/v1/operator/parcels/${p1._id}/deliver`,
      {
        token: opOther.token,
        method: "POST",
        body: {
          receivedByName: "Someone",
          receivedByRelation: "Self",
          cod: { tenderedAmount: 1200 },
        },
      }
    );
    check(
      "cross-branch action on another branch parcel -> 403 BRANCH_MISMATCH",
      otherDeliver.status === 403 &&
        otherDeliver.body?.error?.code === "BRANCH_MISMATCH",
      otherDeliver.body
    );

    console.log("\n[queue filters & search]");
    const deliveredList = await api(
      "/api/v1/operator/parcels?direction=delivered",
      { token: opDest.token }
    );
    check(
      "delivered queue lists P1",
      deliveredList.status === 200 &&
        deliveredList.body.data.length === 1 &&
        deliveredList.body.data[0].id === String(p1._id),
      deliveredList.body
    );

    const failedListP1 = await api(
      "/api/v1/operator/parcels?direction=failed-delivery",
      { token: opDest.token }
    );
    check(
      "failed-delivery queue excludes successfully delivered P1",
      failedListP1.body.data.length === 0,
      failedListP1.body
    );

    const searchTracking = await api(
      `/api/v1/operator/parcels?direction=delivered&q=${p1.trackingId.toLowerCase()}`,
      { token: opDest.token }
    );
    check(
      "search matches trackingId case-insensitively",
      searchTracking.body.data.length === 1 &&
        searchTracking.body.data[0].id === String(p1._id),
      searchTracking.body
    );

    const searchPhone = await api(
      "/api/v1/operator/parcels?direction=delivered&q=0191234",
      { token: opDest.token }
    );
    check(
      "search matches receiver phone",
      searchPhone.body.data.length === 1 &&
        searchPhone.body.data[0].id === String(p1._id),
      searchPhone.body
    );

    const searchRegexLiteral = await api(
      "/api/v1/operator/parcels?direction=all&q=.*",
      { token: opDest.token }
    );
    check(
      "regex characters in search are escaped",
      searchRegexLiteral.status === 200 &&
        searchRegexLiteral.body.data.length === 0,
      searchRegexLiteral.body
    );

    const statusFilter = await api(
      "/api/v1/operator/parcels?direction=all&status=DELIVERED",
      { token: opDest.token }
    );
    check(
      "status filter returns delivered parcels",
      statusFilter.body.data.length === 1 &&
        statusFilter.body.data[0].status === "DELIVERED",
      statusFilter.body
    );

    console.log("\n[failed delivery + retry]");
    const p2 = await createParcel({
      originBranchId: originBranch._id as Types.ObjectId,
      destinationBranchId: destBranch._id as Types.ObjectId,
      customerId: customer.id,
      totalPayable: 500,
    });
    parcelIds.push(p2._id as Types.ObjectId);

    await api(`/api/v1/operator/parcels/${p2._id}/receive`, {
      token: opOrigin.token,
      method: "POST",
      body: {},
    });
    await api(`/api/v1/operator/parcels/${p2._id}/dispatch`, {
      token: opOrigin.token,
      method: "POST",
      body: { toBranchId: String(destBranch._id) },
    });
    await api(`/api/v1/operator/parcels/${p2._id}/arrive`, {
      token: opDest.token,
      method: "POST",
      body: {},
    });
    await api(`/api/v1/operator/parcels/${p2._id}/out-for-delivery`, {
      token: opDest.token,
      method: "POST",
      body: {},
    });

    const failNoReason = await api(
      `/api/v1/operator/parcels/${p2._id}/delivery-failed`,
      { token: opDest.token, method: "POST", body: {} }
    );
    check(
      "delivery-failed without reason -> 400",
      failNoReason.status === 400 &&
        failNoReason.body?.error?.code === "VALIDATION_ERROR",
      failNoReason.body
    );

    const failedP2 = await api(
      `/api/v1/operator/parcels/${p2._id}/delivery-failed`,
      {
        token: opDest.token,
        method: "POST",
        body: {
          reason: "Receiver phone unreachable",
          note: "Try again after 6pm",
        },
      }
    );
    check(
      "delivery-failed -> 200 AT_DESTINATION_BRANCH with attempt count",
      failedP2.status === 200 &&
        failedP2.body?.data?.parcelStatus === "AT_DESTINATION_BRANCH" &&
        failedP2.body?.data?.deliveryAttempts === 1 &&
        failedP2.body?.data?.lastDeliveryAttemptReason ===
          "Receiver phone unreachable",
      failedP2.body
    );

    const failedEvent = await latestTracking(p2._id as Types.ObjectId);
    check(
      "failure tracking event fields correct",
      failedEvent?.status === "AT_DESTINATION_BRANCH" &&
        failedEvent?.previousStatus === "OUT_FOR_DELIVERY" &&
        failedEvent?.publicNote === "Delivery attempted" &&
        failedEvent?.internalNote ===
          "Reason: Receiver phone unreachable — Try again after 6pm" &&
        (await countTracking(p2._id as Types.ObjectId)) === 5,
      failedEvent
    );

    const destAfterFail = await api("/api/v1/operator/branch", {
      token: opDest.token,
    });
    check(
      "destination failedDelivery=1, atDestination=1",
      destAfterFail.body?.data?.queues?.failedDelivery === 1 &&
        destAfterFail.body?.data?.queues?.atDestination === 1 &&
        destAfterFail.body?.data?.queues?.outForDelivery === 0,
      destAfterFail.body?.data?.queues
    );

    const failedList = await api(
      "/api/v1/operator/parcels?direction=failed-delivery",
      { token: opDest.token }
    );
    check(
      "failed-delivery queue lists P2 with reason",
      failedList.body.data.length === 1 &&
        failedList.body.data[0].id === String(p2._id) &&
        failedList.body.data[0].deliveryAttempts === 1 &&
        failedList.body.data[0].lastDeliveryAttemptReason ===
          "Receiver phone unreachable",
      failedList.body
    );

    const failedDetail = await api(`/api/v1/operator/parcels/${p2._id}`, {
      token: opDest.token,
    });
    check(
      "failed parcel detail exposes retry action and attempt info",
      JSON.stringify(failedDetail.body?.data?.availableActions) ===
        JSON.stringify(["out-for-delivery"]) &&
        failedDetail.body?.data?.deliveryAttempts === 1 &&
        failedDetail.body?.data?.lastDeliveryAttemptReason ===
          "Receiver phone unreachable",
      failedDetail.body?.data
    );

    const retryOut = await api(
      `/api/v1/operator/parcels/${p2._id}/out-for-delivery`,
      { token: opDest.token, method: "POST", body: {} }
    );
    check("retry out-for-delivery -> 200", retryOut.status === 200, retryOut.body);

    const deliverP2 = await api(
      `/api/v1/operator/parcels/${p2._id}/deliver`,
      {
        token: opDest.token,
        method: "POST",
        body: {
          receivedByName: "Receiver Two",
          receivedByRelation: "Brother",
          cod: { tenderedAmount: 500 },
        },
      }
    );
    check(
      "retry delivery with exact cash -> 200 change 0",
      deliverP2.status === 200 &&
        deliverP2.body?.data?.changeAmount === 0 &&
        deliverP2.body?.data?.codCollectedAmount === 500,
      deliverP2.body
    );
    const p2Doc = await Parcel.findById(p2._id).lean();
    check(
      "retry delivery keeps deliveryAttempts=1",
      p2Doc?.deliveryAttempts === 1 &&
        p2Doc?.status === "DELIVERED" &&
        p2Doc?.lastDeliveryAttemptReason === "Receiver phone unreachable",
      {
        deliveryAttempts: p2Doc?.deliveryAttempts,
        status: p2Doc?.status,
        lastDeliveryAttemptReason: p2Doc?.lastDeliveryAttemptReason,
      }
    );
    check(
      "P2 tracking has 7 events after retry",
      (await countTracking(p2._id as Types.ObjectId)) === 7,
      await countTracking(p2._id as Types.ObjectId)
    );

    const destAfterRetry = await api("/api/v1/operator/branch", {
      token: opDest.token,
    });
    check(
      "destination failedDelivery=0 after retry delivery",
      destAfterRetry.body?.data?.queues?.failedDelivery === 0 &&
        destAfterRetry.body?.data?.queues?.delivered === 2,
      destAfterRetry.body?.data?.queues
    );

    console.log("\n[inactive destination branch guard]");
    const p3 = await createParcel({
      originBranchId: originBranch._id as Types.ObjectId,
      destinationBranchId: inactiveBranch._id as Types.ObjectId,
      customerId: customer.id,
      destinationDistrict: "Khulna",
      totalPayable: 700,
    });
    parcelIds.push(p3._id as Types.ObjectId);

    const receiveP3 = await api(
      `/api/v1/operator/parcels/${p3._id}/receive`,
      { token: opOrigin.token, method: "POST", body: {} }
    );
    check("receive parcel bound for inactive branch works", receiveP3.status === 200, receiveP3.body);

    const dispatchInactive = await api(
      `/api/v1/operator/parcels/${p3._id}/dispatch`,
      {
        token: opOrigin.token,
        method: "POST",
        body: { toBranchId: String(inactiveBranch._id) },
      }
    );
    check(
      "dispatch to inactive branch -> 422 BRANCH_INACTIVE",
      dispatchInactive.status === 422 &&
        dispatchInactive.body?.error?.code === "BRANCH_INACTIVE",
      dispatchInactive.body
    );
    const p3Doc = await Parcel.findById(p3._id).lean();
    check(
      "failed inactive dispatch leaves parcel RECEIVED_AT_ORIGIN + 1 tracking event",
      p3Doc?.status === "RECEIVED_AT_ORIGIN" &&
        (await countTracking(p3._id as Types.ObjectId)) === 1,
      {
        status: p3Doc?.status,
        tracking: await countTracking(p3._id as Types.ObjectId),
      }
    );

    console.log("\n[prepaid parcels]");
    const p4 = await createParcel({
      originBranchId: originBranch._id as Types.ObjectId,
      destinationBranchId: destBranch._id as Types.ObjectId,
      customerId: customer.id,
      paymentType: "PREPAID",
      paymentStatus: "PAID",
      totalPayable: 300,
    });
    parcelIds.push(p4._id as Types.ObjectId);

    for (const step of [
      { path: "receive", token: opOrigin.token, body: {} },
      {
        path: "dispatch",
        token: opOrigin.token,
        body: { toBranchId: String(destBranch._id) },
      },
      { path: "arrive", token: opDest.token, body: {} },
      { path: "out-for-delivery", token: opDest.token, body: {} },
    ]) {
      const stepResult = await api(
        `/api/v1/operator/parcels/${p4._id}/${step.path}`,
        { token: step.token, method: "POST", body: step.body }
      );
      if (stepResult.status !== 200) {
        throw new Error(
          `Prepaid step ${step.path} failed: ${JSON.stringify(stepResult.body)}`
        );
      }
    }

    const deliverP4 = await api(
      `/api/v1/operator/parcels/${p4._id}/deliver`,
      {
        token: opDest.token,
        method: "POST",
        body: {
          receivedByName: "Prepaid Receiver",
          receivedByRelation: "Self",
        },
      }
    );
    check(
      "prepaid paid deliver without COD payload -> 200 change 0",
      deliverP4.status === 200 &&
        deliverP4.body?.data?.changeAmount === 0 &&
        deliverP4.body?.data?.codCollectedAmount === 0 &&
        deliverP4.body?.data?.paymentStatus === "PAID",
      deliverP4.body
    );
    check(
      "prepaid delivery creates no COD payment",
      (await countPayments(p4._id as Types.ObjectId)) === 0,
      await countPayments(p4._id as Types.ObjectId)
    );
    const p4Event = await latestTracking(p4._id as Types.ObjectId);
    check(
      "prepaid delivered tracking public note is 'Delivered'",
      p4Event?.publicNote === "Delivered",
      p4Event?.publicNote
    );

    const p5 = await createParcel({
      originBranchId: originBranch._id as Types.ObjectId,
      destinationBranchId: destBranch._id as Types.ObjectId,
      customerId: customer.id,
      paymentType: "PREPAID",
      paymentStatus: "UNPAID",
      status: "OUT_FOR_DELIVERY",
      currentBranchId: destBranch._id as Types.ObjectId,
      totalPayable: 350,
    });
    parcelIds.push(p5._id as Types.ObjectId);

    const deliverUnpaidPrepaid = await api(
      `/api/v1/operator/parcels/${p5._id}/deliver`,
      {
        token: opDest.token,
        method: "POST",
        body: {
          receivedByName: "Someone",
          receivedByRelation: "Self",
        },
      }
    );
    check(
      "unpaid prepaid parcel deliver -> 402 PAYMENT_REQUIRED",
      deliverUnpaidPrepaid.status === 402 &&
        deliverUnpaidPrepaid.body?.error?.code === "PAYMENT_REQUIRED",
      deliverUnpaidPrepaid.body
    );
    const p5Doc = await Parcel.findById(p5._id).lean();
    check(
      "unpaid prepaid remains OUT_FOR_DELIVERY with no tracking",
      p5Doc?.status === "OUT_FOR_DELIVERY" &&
        (await countTracking(p5._id as Types.ObjectId)) === 0,
      p5Doc?.status
    );

    console.log("\n[same-branch parcel]");
    const p6 = await createParcel({
      originBranchId: originBranch._id as Types.ObjectId,
      destinationBranchId: originBranch._id as Types.ObjectId,
      customerId: customer.id,
      originDistrict: "Dhaka",
      destinationDistrict: "Dhaka",
      totalPayable: 250,
    });
    parcelIds.push(p6._id as Types.ObjectId);

    const p6Receive = await api(
      `/api/v1/operator/parcels/${p6._id}/receive`,
      { token: opOrigin.token, method: "POST", body: {} }
    );
    const p6Dispatch = await api(
      `/api/v1/operator/parcels/${p6._id}/dispatch`,
      {
        token: opOrigin.token,
        method: "POST",
        body: { toBranchId: String(originBranch._id) },
      }
    );
    const p6Arrive = await api(`/api/v1/operator/parcels/${p6._id}/arrive`, {
      token: opOrigin.token,
      method: "POST",
      body: {},
    });
    const p6Out = await api(
      `/api/v1/operator/parcels/${p6._id}/out-for-delivery`,
      { token: opOrigin.token, method: "POST", body: {} }
    );
    const p6Deliver = await api(
      `/api/v1/operator/parcels/${p6._id}/deliver`,
      {
        token: opOrigin.token,
        method: "POST",
        body: {
          receivedByName: "Same Branch Receiver",
          receivedByRelation: "Self",
          cod: { tenderedAmount: 500 },
        },
      }
    );
    check(
      "same-branch parcel completes full lifecycle with change",
      p6Receive.status === 200 &&
        p6Dispatch.status === 200 &&
        p6Arrive.status === 200 &&
        p6Out.status === 200 &&
        p6Deliver.status === 200 &&
        p6Deliver.body?.data?.changeAmount === 250,
      {
        receive: p6Receive.status,
        dispatch: p6Dispatch.body,
        arrive: p6Arrive.body,
        out: p6Out.body,
        deliver: p6Deliver.body,
      }
    );

    console.log("\n[legacy null branch fields fallback]");
    const p7 = await createParcel({
      originBranchId: originBranch._id as Types.ObjectId,
      destinationBranchId: destBranch._id as Types.ObjectId,
      customerId: customer.id,
      status: "RECEIVED_AT_ORIGIN",
      totalPayable: 400,
    });
    parcelIds.push(p7._id as Types.ObjectId);

    const originReady = await api(
      "/api/v1/operator/parcels?direction=ready-to-send",
      { token: opOrigin.token }
    );
    check(
      "legacy RECEIVED_AT_ORIGIN parcel appears in origin ready-to-send",
      originReady.body.data.some((item: any) => item.id === String(p7._id)),
      originReady.body
    );

    const p7DetailLegacy = await api(`/api/v1/operator/parcels/${p7._id}`, {
      token: opOrigin.token,
    });
    check(
      "legacy parcel detail allows dispatch",
      JSON.stringify(p7DetailLegacy.body?.data?.availableActions) ===
        JSON.stringify(["dispatch"]),
      p7DetailLegacy.body?.data?.availableActions
    );

    const p7Dispatch = await api(
      `/api/v1/operator/parcels/${p7._id}/dispatch`,
      {
        token: opOrigin.token,
        method: "POST",
        body: { toBranchId: String(destBranch._id) },
      }
    );
    check("legacy dispatch works with currentBranchId null", p7Dispatch.status === 200, p7Dispatch.body);

    // Simulate an old in-transit parcel that never had inTransitToBranchId set.
    await db
      .collection("parcels")
      .updateOne(
        { _id: p7._id },
        { $set: { status: "IN_TRANSIT", currentBranchId: null, inTransitToBranchId: null } }
      );

    const destIncomingLegacy = await api(
      "/api/v1/operator/parcels?direction=incoming",
      { token: opDest.token }
    );
    check(
      "legacy IN_TRANSIT parcel falls back to destinationBranchId for arriving queue",
      destIncomingLegacy.body.data.some((item: any) => item.id === String(p7._id)),
      destIncomingLegacy.body
    );

    const p7DetailDest = await api(`/api/v1/operator/parcels/${p7._id}`, {
      token: opDest.token,
    });
    check(
      "legacy inbound parcel detail allows arrive",
      JSON.stringify(p7DetailDest.body?.data?.availableActions) ===
        JSON.stringify(["arrive"]),
      p7DetailDest.body?.data?.availableActions
    );

    const p7Arrive = await api(`/api/v1/operator/parcels/${p7._id}/arrive`, {
      token: opDest.token,
      method: "POST",
      body: {},
    });
    check("legacy arrive works when inTransitToBranchId is null", p7Arrive.status === 200, p7Arrive.body);

    // Simulate a legacy parcel at destination with no currentBranchId.
    await db
      .collection("parcels")
      .updateOne(
        { _id: p7._id },
        {
          $set: {
            status: "AT_DESTINATION_BRANCH",
            currentBranchId: null,
            inTransitToBranchId: null,
          },
        }
      );

    const p7DetailDest2 = await api(`/api/v1/operator/parcels/${p7._id}`, {
      token: opDest.token,
    });
    check(
      "legacy AT_DESTINATION_BRANCH detail allows out-for-delivery",
      JSON.stringify(p7DetailDest2.body?.data?.availableActions) ===
        JSON.stringify(["out-for-delivery"]),
      p7DetailDest2.body?.data?.availableActions
    );

    const p7Out = await api(
      `/api/v1/operator/parcels/${p7._id}/out-for-delivery`,
      { token: opDest.token, method: "POST", body: {} }
    );
    check("legacy out-for-delivery works", p7Out.status === 200, p7Out.body);

    const p7Deliver = await api(
      `/api/v1/operator/parcels/${p7._id}/deliver`,
      {
        token: opDest.token,
        method: "POST",
        body: {
          receivedByName: "Legacy Receiver",
          receivedByRelation: "Self",
          cod: { tenderedAmount: 400 },
        },
      }
    );
    check(
      "legacy parcel delivers successfully",
      p7Deliver.status === 200 &&
        p7Deliver.body?.data?.parcelStatus === "DELIVERED" &&
        p7Deliver.body?.data?.changeAmount === 0,
      p7Deliver.body
    );
    check(
      "legacy lifecycle created dispatch/arrive/out/deliver tracking events",
      (await countTracking(p7._id as Types.ObjectId)) === 4,
      await countTracking(p7._id as Types.ObjectId)
    );

    console.log("\n[concurrency]");
    const p8 = await createParcel({
      originBranchId: originBranch._id as Types.ObjectId,
      destinationBranchId: destBranch._id as Types.ObjectId,
      customerId: customer.id,
      totalPayable: 600,
    });
    parcelIds.push(p8._id as Types.ObjectId);

    const concurrentReceive = await Promise.all([
      api(`/api/v1/operator/parcels/${p8._id}/receive`, {
        token: opOrigin.token,
        method: "POST",
        body: {},
      }),
      api(`/api/v1/operator/parcels/${p8._id}/receive`, {
        token: opOrigin.token,
        method: "POST",
        body: {},
      }),
    ]);
    const receiveStatuses = concurrentReceive
      .map((result) => result.status)
      .sort((a, b) => a - b);
    check(
      "concurrent receive yields one 200 and one 409",
      JSON.stringify(receiveStatuses) === JSON.stringify([200, 409]),
      concurrentReceive.map((result) => result.body)
    );
    check(
      "concurrent receive writes exactly one tracking event",
      (await countTracking(p8._id as Types.ObjectId)) === 1,
      await countTracking(p8._id as Types.ObjectId)
    );

    await api(`/api/v1/operator/parcels/${p8._id}/dispatch`, {
      token: opOrigin.token,
      method: "POST",
      body: { toBranchId: String(destBranch._id) },
    });
    await api(`/api/v1/operator/parcels/${p8._id}/arrive`, {
      token: opDest.token,
      method: "POST",
      body: {},
    });
    await api(`/api/v1/operator/parcels/${p8._id}/out-for-delivery`, {
      token: opDest.token,
      method: "POST",
      body: {},
    });

    const concurrentDeliver = await Promise.all([
      api(`/api/v1/operator/parcels/${p8._id}/deliver`, {
        token: opDest.token,
        method: "POST",
        body: {
          receivedByName: "Race A",
          receivedByRelation: "Self",
          cod: { tenderedAmount: 600 },
        },
      }),
      api(`/api/v1/operator/parcels/${p8._id}/deliver`, {
        token: opDest.token,
        method: "POST",
        body: {
          receivedByName: "Race B",
          receivedByRelation: "Self",
          cod: { tenderedAmount: 600 },
        },
      }),
    ]);
    const deliverStatuses = concurrentDeliver
      .map((result) => result.status)
      .sort((a, b) => a - b);
    check(
      "concurrent COD deliver yields one 200 and one 409",
      JSON.stringify(deliverStatuses) === JSON.stringify([200, 409]),
      concurrentDeliver.map((result) => result.body)
    );
    check(
      "concurrent COD deliver creates exactly one payment",
      (await countPayments(p8._id as Types.ObjectId)) === 1,
      await countPayments(p8._id as Types.ObjectId)
    );
    check(
      "concurrent COD deliver adds exactly one DELIVERED event",
      (await TrackingHistory.countDocuments({
        parcelId: p8._id,
        status: "DELIVERED",
      })) === 1,
      await countTracking(p8._id as Types.ObjectId)
    );
    const p8Doc = await Parcel.findById(p8._id).lean();
    check(
      "winner's receiver name persisted",
      ["Race A", "Race B"].includes(p8Doc?.delivery?.receivedByName ?? ""),
      p8Doc?.delivery
    );

    console.log("\n[final summary counts]");
    const finalOrigin = await api("/api/v1/operator/branch", {
      token: opOrigin.token,
    });
    const finalDest = await api("/api/v1/operator/branch", {
      token: opDest.token,
    });
    check(
      "origin final queues: readyToDispatch=1 (P3), delivered=1 (P6)",
      finalOrigin.body?.data?.queues?.toReceive === 0 &&
        finalOrigin.body?.data?.queues?.readyToDispatch === 1 &&
        finalOrigin.body?.data?.queues?.arriving === 0 &&
        finalOrigin.body?.data?.queues?.atDestination === 0 &&
        finalOrigin.body?.data?.queues?.outForDelivery === 0 &&
        finalOrigin.body?.data?.queues?.failedDelivery === 0 &&
        finalOrigin.body?.data?.queues?.delivered === 1,
      finalOrigin.body?.data?.queues
    );
    check(
      "destination final queues: outForDelivery=1 (P5 unpaid prepaid), delivered=5",
      finalDest.body?.data?.queues?.toReceive === 0 &&
        finalDest.body?.data?.queues?.arriving === 0 &&
        finalDest.body?.data?.queues?.readyToDispatch === 0 &&
        finalDest.body?.data?.queues?.atDestination === 0 &&
        finalDest.body?.data?.queues?.outForDelivery === 1 &&
        finalDest.body?.data?.queues?.failedDelivery === 0 &&
        finalDest.body?.data?.queues?.delivered === 5,
      finalDest.body?.data?.queues
    );
    check(
      "origin all-direction parcel list only includes current origin parcels (P3, P6)",
      finalOrigin.status === 200 &&
        (() => {
          const ids = finalOrigin.body.data
            .map((item: any) => item.id)
            .sort();
          const expected = [String(p3._id), String(p6._id)].sort();
          return JSON.stringify(ids) === JSON.stringify(expected);
        })(),
      finalOrigin.body?.data?.map((item: any) => item.trackingId)
    );
  } finally {
    console.log("\n[cleanup] Deleting temp data...");

    if (parcelIds.length > 0) {
      await db
        .collection("payments")
        .deleteMany({ parcelId: { $in: parcelIds } });
      await db
        .collection("trackinghistories")
        .deleteMany({ parcelId: { $in: parcelIds } });
      await db.collection("parcels").deleteMany({ _id: { $in: parcelIds } });
    }

    if (userIds.length > 0) {
      const rawIds = userIds.map((user) => user.rawId);
      const emails = userIds.map((user) => user.email);

      await db.collection("session").deleteMany({
        $or: [
          { userId: { $in: rawIds as never[] } },
          { userId: { $in: userIds.map((user) => user.id) as never[] } },
        ],
      });
      await db.collection("account").deleteMany({
        $or: [
          { userId: { $in: rawIds as never[] } },
          { userId: { $in: userIds.map((user) => user.id) as never[] } },
        ],
      });
      await db.collection("user").deleteMany({ _id: { $in: rawIds as never[] } });
      await db.collection("user").deleteMany({ email: { $in: emails } });
    }

    if (branchIds.length > 0) {
      await db.collection("branches").deleteMany({ _id: { $in: branchIds } });
    }

    await mongoose.disconnect();
    await new Promise((resolve) => setTimeout(resolve, 150));
  }

  console.log(`\nResult: ${passed} passed, ${failures.length} failed`);

  if (failures.length > 0) {
    console.log("Failed checks:");
    for (const failure of failures) {
      console.log(` - ${failure}`);
    }
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("Test script crashed:", error);
  process.exitCode = 1;
});
