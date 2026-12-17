import mongoose, { ClientSession, Types } from "mongoose";

import { Branch } from "../branch/branch.model.js";
import type { IBranch } from "../branch/branch.interface.js";
import { Parcel } from "../parcel/parcel.model.js";
import type {
  IParcel,
  ParcelPaymentStatus,
  ParcelPaymentType,
  ParcelStatus,
} from "../parcel/parcel.interface.js";
import { Payment } from "../payment/payment.model.js";
import { TrackingHistory } from "../tracking/tracking.model.js";
import type { TrackingEventDto } from "../tracking/tracking.interface.js";
import {
  PARCEL_STATUS_LABELS,
  TrackingService,
} from "../tracking/tracking.service.js";

export interface OperatorActor {
  id: string;
  name?: string | null;
  branchId?: string | null;
}

export type OperatorParcelAction =
  | "receive"
  | "dispatch"
  | "arrive"
  | "out-for-delivery"
  | "deliver"
  | "delivery-failed";

export type OperatorQueueDirection =
  | "all"
  | "incoming"
  | "ready-to-send"
  | "out-for-delivery"
  | "delivered"
  | "failed-delivery";

export interface OperatorBranchDto {
  id: string;
  name: string;
  branchCode: string;
  district: string;
  area: string;
  address: string;
  phone: string;
  isActive: boolean;
}

export interface OperatorParcelBranchDto extends OperatorBranchDto {}

export interface OperatorDeliveryDto {
  deliveredAt: Date;
  receivedByName: string;
  receivedByRelation: string;
  note: string | null;
  deliveredByName: string | null;
}

export interface OperatorParcelDto {
  id: string;
  trackingId: string;
  status: ParcelStatus;
  paymentType: ParcelPaymentType;
  paymentStatus: ParcelPaymentStatus;
  totalPayable: number;
  deliveryCharge: number;
  codCollectedAmount: number;
  weightKg: number;
  chargeableWeightKg: number;
  description: string;
  sender: IParcel["sender"];
  receiver: IParcel["receiver"];
  originDistrict: string;
  destinationDistrict: string;
  originBranch: OperatorParcelBranchDto | null;
  destinationBranch: OperatorParcelBranchDto | null;
  originBranchId: string;
  destinationBranchId: string;
  currentBranchId: string | null;
  inTransitToBranchId: string | null;
  delivery: OperatorDeliveryDto | null;
  deliveryAttempts: number;
  lastDeliveryAttemptAt: Date | null;
  lastDeliveryAttemptReason: string | null;
  lastStatusAt: Date | null;
  createdAt: Date | null;
  updatedAt: Date | null;
  availableActions: OperatorParcelAction[];
  timeline?: TrackingEventDto[];
}

export interface OperatorRecentActivityDto {
  id: string;
  parcelId: string;
  trackingId: string | null;
  status: ParcelStatus;
  statusLabel: string;
  location: string;
  message: string;
  actorName: string | null;
  occurredAt: Date;
}

export interface OperatorQueueCounts {
  toReceive: number;
  arriving: number;
  readyToDispatch: number;
  atDestination: number;
  outForDelivery: number;
  failedDelivery: number;
  delivered: number;
}

export interface OperatorBranchSummaryDto {
  branch: OperatorBranchDto;
  queues: OperatorQueueCounts;
  recentActivity: OperatorRecentActivityDto[];
}

export interface OperatorParcelQuery {
  direction?: unknown;
  status?: unknown;
  q?: unknown;
}

export interface OperatorTransitionResult {
  id: string;
  trackingId: string;
  parcelStatus: ParcelStatus;
  currentBranchId: string | null;
  inTransitToBranchId: string | null;
  lastStatusAt: Date;
}

export interface OperatorDeliverResult {
  id: string;
  trackingId: string;
  parcelStatus: ParcelStatus;
  paymentStatus: ParcelPaymentStatus;
  codCollectedAmount: number;
  changeAmount: number;
  deliveredAt: Date;
}

export interface OperatorDeliveryFailedResult {
  id: string;
  trackingId: string;
  parcelStatus: ParcelStatus;
  deliveryAttempts: number;
  lastDeliveryAttemptAt: Date;
  lastDeliveryAttemptReason: string;
  lastStatusAt: Date;
}

interface ApiError extends Error {
  statusCode: number;
  code: string;
}

interface OperatorContext {
  operatorId: string;
  operatorName: string;
  branchId: string;
  branchObjectId: Types.ObjectId;
  branch: BranchRecord;
}

type BranchRecord = IBranch & { _id: Types.ObjectId };
type ParcelRecord = IParcel & { _id: Types.ObjectId };

const PARCEL_STATUSES: ParcelStatus[] = [
  "PENDING_PAYMENT",
  "BOOKED",
  "RECEIVED_AT_ORIGIN",
  "IN_TRANSIT",
  "AT_DESTINATION_BRANCH",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
];

const QUEUE_DIRECTIONS: OperatorQueueDirection[] = [
  "all",
  "incoming",
  "ready-to-send",
  "out-for-delivery",
  "delivered",
  "failed-delivery",
];

const DESTINATION_STATUSES: ParcelStatus[] = [
  "AT_DESTINATION_BRANCH",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

const apiError = (statusCode: number, code: string, message: string): ApiError => {
  const error = new Error(message) as ApiError;
  error.statusCode = statusCode;
  error.code = code;
  return error;
};

const validationError = (message: string) =>
  apiError(400, "VALIDATION_ERROR", message);

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeStatus = (status?: string | null): ParcelStatus =>
  (status ?? "BOOKED") as ParcelStatus;

const normalizePaymentStatus = (
  status?: string | null
): ParcelPaymentStatus => (status ?? "UNPAID") as ParcelPaymentStatus;

const formatBranchLocation = (branch: {
  district: string;
  name: string;
}): string => `${branch.district} — ${branch.name}`;

const truncate = (value: string, maxLength: number): string =>
  value.length > maxLength ? value.slice(0, maxLength) : value;

const readRequiredText = (
  value: unknown,
  label: string,
  maxLength: number
): string => {
  if (typeof value !== "string" || !value.trim()) {
    throw validationError(`${label} is required.`);
  }

  const trimmed = value.trim();

  if (trimmed.length > maxLength) {
    throw validationError(`${label} must be ${maxLength} characters or fewer.`);
  }

  return trimmed;
};

const readOptionalText = (
  value: unknown,
  label: string,
  maxLength: number
): string | undefined => {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== "string") {
    throw validationError(`${label} must be text.`);
  }

  const trimmed = value.trim();

  if (!trimmed) {
    return undefined;
  }

  if (trimmed.length > maxLength) {
    throw validationError(`${label} must be ${maxLength} characters or fewer.`);
  }

  return trimmed;
};

const readParcelObjectId = (parcelId: string): Types.ObjectId => {
  if (!Types.ObjectId.isValid(parcelId)) {
    throw apiError(404, "NOT_FOUND", "Parcel not found.");
  }

  return new Types.ObjectId(parcelId);
};

const getOperatorContext = async (
  user: OperatorActor
): Promise<OperatorContext> => {
  const branchId =
    typeof user.branchId === "string" ? user.branchId.trim() : "";

  if (!branchId || !Types.ObjectId.isValid(branchId)) {
    throw apiError(
      403,
      "FORBIDDEN",
      "Your account is not assigned to a branch. Ask an administrator to assign one."
    );
  }

  const branch = await Branch.findById(branchId).lean<BranchRecord>();

  if (!branch) {
    throw apiError(
      403,
      "FORBIDDEN",
      "Your assigned branch could not be found. Ask an administrator to update your assignment."
    );
  }

  if (branch.isActive === false) {
    throw apiError(
      403,
      "BRANCH_INACTIVE",
      "Your branch is inactive. Contact an administrator before processing parcels."
    );
  }

  return {
    operatorId: user.id,
    operatorName: (user.name ?? "").trim() || "Operator",
    branchId: String(branch._id),
    branchObjectId: new Types.ObjectId(String(branch._id)),
    branch,
  };
};

const toBranchDto = (branch: {
  _id: Types.ObjectId | string;
  name: string;
  branchCode: string;
  district: string;
  area: string;
  address: string;
  phone: string;
  isActive?: boolean;
}): OperatorBranchDto => ({
  id: String(branch._id),
  name: branch.name,
  branchCode: branch.branchCode,
  district: branch.district,
  area: branch.area,
  address: branch.address,
  phone: branch.phone,
  isActive: branch.isActive !== false,
});

const loadParcel = async (parcelId: string): Promise<ParcelRecord> => {
  const objectId = readParcelObjectId(parcelId);
  const parcel = await Parcel.findById(objectId).lean<ParcelRecord>();

  if (!parcel) {
    throw apiError(404, "NOT_FOUND", "Parcel not found.");
  }

  return parcel;
};

const isAtOriginBranch = (parcel: ParcelRecord, branchId: string): boolean =>
  String(parcel.originBranchId) === branchId;

const isAtCurrentBranch = (parcel: ParcelRecord, branchId: string): boolean => {
  if (parcel.currentBranchId) {
    return String(parcel.currentBranchId) === branchId;
  }

  const status = normalizeStatus(parcel.status);

  if (status === "IN_TRANSIT") {
    return false;
  }

  if (DESTINATION_STATUSES.includes(status)) {
    return String(parcel.destinationBranchId) === branchId;
  }

  return String(parcel.originBranchId) === branchId;
};

const isInboundToBranch = (parcel: ParcelRecord, branchId: string): boolean => {
  const targetBranchId = parcel.inTransitToBranchId ?? parcel.destinationBranchId;

  return (
    String(parcel.destinationBranchId) === branchId &&
    String(targetBranchId) === branchId
  );
};

/**
 * Returns the branch currently responsible for a parcel. Legacy parcels
 * created before operator fields existed have `currentBranchId = null`, so
 * the current status decides which branch owns them.
 */
const getParcelOwnerBranchId = (parcel: ParcelRecord): string => {
  if (parcel.currentBranchId) {
    return String(parcel.currentBranchId);
  }

  const status = normalizeStatus(parcel.status);

  if (status === "IN_TRANSIT") {
    return String(parcel.inTransitToBranchId ?? parcel.destinationBranchId);
  }

  if ([...DESTINATION_STATUSES, "RETURNED"].includes(status)) {
    return String(parcel.destinationBranchId);
  }

  return String(parcel.originBranchId);
};

const getAvailableActions = (
  parcel: ParcelRecord,
  branchId: string
): OperatorParcelAction[] => {
  const status = normalizeStatus(parcel.status);

  if (status === "BOOKED" && isAtOriginBranch(parcel, branchId)) {
    return ["receive"];
  }

  if (status === "RECEIVED_AT_ORIGIN" && isAtCurrentBranch(parcel, branchId)) {
    return ["dispatch"];
  }

  if (status === "IN_TRANSIT" && isInboundToBranch(parcel, branchId)) {
    return ["arrive"];
  }

  if (
    status === "AT_DESTINATION_BRANCH" &&
    isAtCurrentBranch(parcel, branchId) &&
    String(parcel.destinationBranchId) === branchId
  ) {
    return ["out-for-delivery"];
  }

  if (
    status === "OUT_FOR_DELIVERY" &&
    isAtCurrentBranch(parcel, branchId) &&
    String(parcel.destinationBranchId) === branchId
  ) {
    return ["deliver", "delivery-failed"];
  }

  return [];
};

// Legacy parcels have no currentBranchId, so the owner fallback in
// getParcelOwnerBranchId decides whether this branch may open the parcel.
// This keeps detail access aligned with the queue queries.
const isParcelInBranchScope = (
  parcel: ParcelRecord,
  branchId: string
): boolean => getParcelOwnerBranchId(parcel) === branchId;

const assertOwnerBranch = (
  parcel: ParcelRecord,
  context: OperatorContext
): void => {
  if (getParcelOwnerBranchId(parcel) !== context.branchId) {
    throw apiError(
      403,
      "BRANCH_MISMATCH",
      "This parcel is not assigned to your branch."
    );
  }
};

const assertStatus = (
  parcel: ParcelRecord,
  allowedStatuses: ParcelStatus[],
  actionLabel: string
): void => {
  const currentStatus = normalizeStatus(parcel.status);

  if (!allowedStatuses.includes(currentStatus)) {
    const label = PARCEL_STATUS_LABELS[currentStatus] ?? currentStatus;
    throw apiError(
      409,
      "INVALID_STATE_TRANSITION",
      `This parcel cannot be ${actionLabel} while it is "${label}". Refresh the queue and try again.`
    );
  }
};

const readBranchMap = async (
  parcels: ParcelRecord[]
): Promise<Map<string, OperatorBranchDto>> => {
  const ids = new Set<string>();

  for (const parcel of parcels) {
    ids.add(String(parcel.originBranchId));
    ids.add(String(parcel.destinationBranchId));

    if (parcel.currentBranchId) {
      ids.add(String(parcel.currentBranchId));
    }

    if (parcel.inTransitToBranchId) {
      ids.add(String(parcel.inTransitToBranchId));
    }
  }

  const objectIds = [...ids]
    .filter((id) => Types.ObjectId.isValid(id))
    .map((id) => new Types.ObjectId(id));
  const branchMap = new Map<string, OperatorBranchDto>();

  if (objectIds.length === 0) {
    return branchMap;
  }

  const branches = await Branch.find({ _id: { $in: objectIds } }).lean();

  for (const branch of branches) {
    branchMap.set(
      String(branch._id),
      toBranchDto(branch as BranchRecord)
    );
  }

  return branchMap;
};

const readUserNameMap = async (
  ids: string[]
): Promise<Map<string, string>> => {
  const nameMap = new Map<string, string>();
  const uniqueIds = [...new Set(ids.filter((id) => Types.ObjectId.isValid(id)))];

  if (uniqueIds.length === 0) {
    return nameMap;
  }

  const db = mongoose.connection.db;

  if (!db) {
    return nameMap;
  }

  const objectIds = uniqueIds.map((id) => new Types.ObjectId(id));
  const users = await db
    .collection("user")
    .find({
      $or: [
        { _id: { $in: uniqueIds as never[] } },
        { _id: { $in: objectIds as never[] } },
      ],
    })
    .project({ name: 1 })
    .toArray();

  for (const user of users) {
    nameMap.set(
      String(user._id),
      typeof user.name === "string" ? user.name : ""
    );
  }

  return nameMap;
};

const toOperatorParcelDto = (
  parcel: ParcelRecord,
  branchId: string,
  branchMap: Map<string, OperatorBranchDto>,
  deliveredByNames: Map<string, string>
): OperatorParcelDto => {
  const status = normalizeStatus(parcel.status);
  const delivery = parcel.delivery
    ? {
        deliveredAt: parcel.delivery.deliveredAt,
        receivedByName: parcel.delivery.receivedByName,
        receivedByRelation: parcel.delivery.receivedByRelation,
        note: parcel.delivery.note ?? null,
        deliveredByName:
          deliveredByNames.get(String(parcel.delivery.deliveredBy)) ?? null,
      }
    : null;

  return {
    id: String(parcel._id),
    trackingId: parcel.trackingId,
    status,
    paymentType: parcel.paymentType,
    paymentStatus: normalizePaymentStatus(parcel.paymentStatus),
    totalPayable: parcel.totalPayable,
    deliveryCharge: parcel.deliveryCharge,
    codCollectedAmount: parcel.codCollectedAmount ?? 0,
    weightKg: parcel.weightKg,
    chargeableWeightKg: parcel.chargeableWeightKg,
    description: parcel.description,
    sender: parcel.sender,
    receiver: parcel.receiver,
    originDistrict: parcel.originDistrict,
    destinationDistrict: parcel.destinationDistrict,
    originBranch: branchMap.get(String(parcel.originBranchId)) ?? null,
    destinationBranch:
      branchMap.get(String(parcel.destinationBranchId)) ?? null,
    originBranchId: String(parcel.originBranchId),
    destinationBranchId: String(parcel.destinationBranchId),
    currentBranchId: parcel.currentBranchId
      ? String(parcel.currentBranchId)
      : null,
    inTransitToBranchId: parcel.inTransitToBranchId
      ? String(parcel.inTransitToBranchId)
      : null,
    delivery,
    deliveryAttempts: parcel.deliveryAttempts ?? 0,
    lastDeliveryAttemptAt: parcel.lastDeliveryAttemptAt ?? null,
    lastDeliveryAttemptReason: parcel.lastDeliveryAttemptReason ?? null,
    lastStatusAt:
      parcel.lastStatusAt ?? parcel.updatedAt ?? parcel.createdAt ?? null,
    createdAt: parcel.createdAt ?? null,
    updatedAt: parcel.updatedAt ?? null,
    availableActions: getAvailableActions(parcel, branchId),
  };
};

const toOperatorParcelDtos = async (
  parcels: ParcelRecord[],
  branchId: string
): Promise<OperatorParcelDto[]> => {
  if (parcels.length === 0) {
    return [];
  }

  const deliveredByIds = parcels
    .map((parcel) =>
      parcel.delivery?.deliveredBy ? String(parcel.delivery.deliveredBy) : ""
    )
    .filter(Boolean);

  const [branchMap, deliveredByNames] = await Promise.all([
    readBranchMap(parcels),
    readUserNameMap(deliveredByIds),
  ]);

  return parcels.map((parcel) =>
    toOperatorParcelDto(parcel, branchId, branchMap, deliveredByNames)
  );
};

// Older parcels inserted outside Mongoose have no status field. Treat a
// missing status the same way normalizeStatus does: as BOOKED.
const BOOKED_STATUS_MATCH: Array<{ status: "BOOKED" | null }> = [
  { status: "BOOKED" },
  { status: null },
];

const fullScopeCondition = (branchObjectId: Types.ObjectId) => ({
  $or: [
    { currentBranchId: branchObjectId },
    {
      $or: BOOKED_STATUS_MATCH,
      originBranchId: branchObjectId,
    },
    { status: "IN_TRANSIT", inTransitToBranchId: branchObjectId },
    {
      status: "IN_TRANSIT",
      inTransitToBranchId: null,
      destinationBranchId: branchObjectId,
    },
    {
      status: "AT_DESTINATION_BRANCH",
      currentBranchId: null,
      destinationBranchId: branchObjectId,
    },
    {
      status: "OUT_FOR_DELIVERY",
      currentBranchId: null,
      destinationBranchId: branchObjectId,
    },
    {
      status: "DELIVERED",
      currentBranchId: null,
      destinationBranchId: branchObjectId,
    },
  ],
});

const directionCondition = (
  direction: OperatorQueueDirection,
  branchObjectId: Types.ObjectId
) => {
  switch (direction) {
    case "incoming":
      return {
        $or: [
          {
            $or: BOOKED_STATUS_MATCH,
            originBranchId: branchObjectId,
          },
          { status: "IN_TRANSIT", inTransitToBranchId: branchObjectId },
          {
            status: "IN_TRANSIT",
            inTransitToBranchId: null,
            destinationBranchId: branchObjectId,
          },
        ],
      };
    case "ready-to-send":
      return {
        status: "RECEIVED_AT_ORIGIN",
        $or: [
          { currentBranchId: branchObjectId },
          { currentBranchId: null, originBranchId: branchObjectId },
        ],
      };
    case "out-for-delivery":
      return {
        status: { $in: ["AT_DESTINATION_BRANCH", "OUT_FOR_DELIVERY"] },
        $or: [
          { currentBranchId: branchObjectId },
          { currentBranchId: null, destinationBranchId: branchObjectId },
        ],
      };
    case "delivered":
      return {
        status: "DELIVERED",
        $or: [
          { currentBranchId: branchObjectId },
          { destinationBranchId: branchObjectId },
        ],
      };
    case "failed-delivery":
      return {
        status: "AT_DESTINATION_BRANCH",
        deliveryAttempts: { $gt: 0 },
        $or: [
          { currentBranchId: branchObjectId },
          { currentBranchId: null, destinationBranchId: branchObjectId },
        ],
      };
    case "all":
    default:
      return fullScopeCondition(branchObjectId);
  }
};

const listOperatorParcels = async (
  user: OperatorActor,
  query: OperatorParcelQuery
): Promise<OperatorParcelDto[]> => {
  const context = await getOperatorContext(user);

  const rawDirection =
    typeof query.direction === "string" ? query.direction.trim() : "";
  const direction = (rawDirection || "all") as OperatorQueueDirection;

  if (!QUEUE_DIRECTIONS.includes(direction)) {
    throw validationError("Unknown queue filter.");
  }

  const rawStatus =
    typeof query.status === "string" ? query.status.trim().toUpperCase() : "";
  const status = rawStatus && rawStatus !== "ALL" ? rawStatus : "";

  if (status && !PARCEL_STATUSES.includes(status as ParcelStatus)) {
    throw validationError("Unknown parcel status.");
  }

  const search = typeof query.q === "string" ? query.q.trim() : "";

  if (search.length > 100) {
    throw validationError("Search text must be 100 characters or fewer.");
  }

  const conditions: Record<string, unknown>[] = [
    directionCondition(direction, context.branchObjectId),
  ];

  if (status) {
    conditions.push(
      status === "BOOKED"
        ? { $or: BOOKED_STATUS_MATCH }
        : { status }
    );
  }

  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    conditions.push({
      $or: [
        { trackingId: pattern },
        { "sender.name": pattern },
        { "sender.phone": pattern },
        { "receiver.name": pattern },
        { "receiver.phone": pattern },
        { "receiver.address": pattern },
        { description: pattern },
      ],
    });
  }

  const filter =
    conditions.length === 1 ? conditions[0] : { $and: conditions };
  const parcels = await Parcel.find(filter)
    .sort({ updatedAt: -1, createdAt: -1 })
    .lean<ParcelRecord[]>();

  return toOperatorParcelDtos(parcels, context.branchId);
};

const getOperatorParcelById = async (
  user: OperatorActor,
  parcelId: string
): Promise<OperatorParcelDto> => {
  const context = await getOperatorContext(user);
  const parcel = await loadParcel(parcelId);

  if (!isParcelInBranchScope(parcel, context.branchId)) {
    throw apiError(
      403,
      "BRANCH_MISMATCH",
      "This parcel is not assigned to your branch."
    );
  }

  const [dto] = await toOperatorParcelDtos([parcel], context.branchId);

  if (!dto) {
    throw apiError(404, "NOT_FOUND", "Parcel not found.");
  }

  dto.timeline = await TrackingService.getParcelTimeline({
    _id: parcel._id,
    status: normalizeStatus(parcel.status),
    originDistrict: parcel.originDistrict,
    createdAt: parcel.createdAt,
    updatedAt: parcel.updatedAt,
  });

  return dto;
};

const getOperatorBranchSummary = async (
  user: OperatorActor
): Promise<OperatorBranchSummaryDto> => {
  const context = await getOperatorContext(user);
  const branchObjectId = context.branchObjectId;

  const [
    toReceive,
    arriving,
    readyToDispatch,
    atDestination,
    outForDelivery,
    failedDelivery,
    delivered,
    recentEvents,
  ] = await Promise.all([
    Parcel.countDocuments({
      $or: BOOKED_STATUS_MATCH,
      originBranchId: branchObjectId,
    }),
    Parcel.countDocuments({
      status: "IN_TRANSIT",
      $or: [
        { inTransitToBranchId: branchObjectId },
        { inTransitToBranchId: null, destinationBranchId: branchObjectId },
      ],
    }),
    Parcel.countDocuments({
      status: "RECEIVED_AT_ORIGIN",
      $or: [
        { currentBranchId: branchObjectId },
        { currentBranchId: null, originBranchId: branchObjectId },
      ],
    }),
    Parcel.countDocuments({
      status: "AT_DESTINATION_BRANCH",
      $or: [
        { currentBranchId: branchObjectId },
        { currentBranchId: null, destinationBranchId: branchObjectId },
      ],
    }),
    Parcel.countDocuments({
      status: "OUT_FOR_DELIVERY",
      $or: [
        { currentBranchId: branchObjectId },
        { currentBranchId: null, destinationBranchId: branchObjectId },
      ],
    }),
    Parcel.countDocuments({
      status: "AT_DESTINATION_BRANCH",
      deliveryAttempts: { $gt: 0 },
      $or: [
        { currentBranchId: branchObjectId },
        { currentBranchId: null, destinationBranchId: branchObjectId },
      ],
    }),
    Parcel.countDocuments({
      status: "DELIVERED",
      $or: [
        { currentBranchId: branchObjectId },
        { destinationBranchId: branchObjectId },
      ],
    }),
    TrackingHistory.find({ branchId: branchObjectId })
      .sort({ occurredAt: -1, _id: -1 })
      .limit(8)
      .lean(),
  ]);

  const eventParcelIds = [
    ...new Set(recentEvents.map((event) => String(event.parcelId))),
  ]
    .filter((id) => Types.ObjectId.isValid(id))
    .map((id) => new Types.ObjectId(id));

  const eventParcels =
    eventParcelIds.length > 0
      ? await Parcel.find({ _id: { $in: eventParcelIds } })
          .select({ trackingId: 1 })
          .lean()
      : [];
  const trackingMap = new Map(
    eventParcels.map((parcel) => [String(parcel._id), parcel.trackingId])
  );

  return {
    branch: toBranchDto(context.branch),
    queues: {
      toReceive,
      arriving,
      readyToDispatch,
      atDestination,
      outForDelivery,
      failedDelivery,
      delivered,
    },
    recentActivity: recentEvents.map((event) => {
      const status = normalizeStatus(event.status);

      return {
        id: String(event._id),
        parcelId: String(event.parcelId),
        trackingId: trackingMap.get(String(event.parcelId)) ?? null,
        status,
        statusLabel: PARCEL_STATUS_LABELS[status] ?? status,
        location: event.location,
        message:
          event.publicNote?.trim() ||
          PARCEL_STATUS_LABELS[status] ||
          status,
        actorName: event.actorName?.trim() || null,
        occurredAt: event.occurredAt,
      };
    }),
  };
};

const runInTransaction = async <T>(
  work: (session: ClientSession) => Promise<T>
): Promise<T> => {
  const session = await mongoose.startSession();

  try {
    let result: T | undefined;

    await session.withTransaction(async () => {
      result = await work(session);
    });

    return result as T;
  } finally {
    await session.endSession();
  }
};

const appendOperatorEvent = async (input: {
  parcelId: Types.ObjectId;
  status: ParcelStatus;
  previousStatus: ParcelStatus;
  context: OperatorContext;
  publicNote: string;
  internalNote?: string;
  occurredAt: Date;
  session: ClientSession;
}) => {
  await TrackingService.appendEvent({
    parcelId: input.parcelId,
    status: input.status,
    previousStatus: input.previousStatus,
    location: formatBranchLocation(input.context.branch),
    branchId: input.context.branchObjectId,
    actorId: input.context.operatorId,
    actorRole: "OPERATOR",
    actorName: input.context.operatorName,
    source: "OPERATOR",
    publicNote: truncate(input.publicNote, 200),
    internalNote: input.internalNote
      ? truncate(input.internalNote, 500)
      : undefined,
    occurredAt: input.occurredAt,
    session: input.session,
  });
};

const conflictMessage =
  "This parcel was already updated by another request. Refresh the queue and try again.";

const receiveParcel = async (
  user: OperatorActor,
  parcelId: string,
  body: Record<string, unknown>
): Promise<OperatorTransitionResult> => {
  const context = await getOperatorContext(user);
  const note = readOptionalText(body?.note, "Note", 300);
  const parcel = await loadParcel(parcelId);

  assertOwnerBranch(parcel, context);
  assertStatus(parcel, ["BOOKED"], "received");

  const now = new Date();
  const updated = await runInTransaction(async (session) => {
    const result = await Parcel.findOneAndUpdate(
      {
        _id: parcel._id,
        $or: BOOKED_STATUS_MATCH,
        originBranchId: context.branchObjectId,
      },
      {
        $set: {
          status: "RECEIVED_AT_ORIGIN",
          currentBranchId: context.branchObjectId,
          inTransitToBranchId: null,
          lastStatusAt: now,
        },
      },
      { new: true, session }
    ).lean<ParcelRecord>();

    if (!result) {
      throw apiError(409, "INVALID_STATE_TRANSITION", conflictMessage);
    }

    await appendOperatorEvent({
      parcelId: result._id,
      status: "RECEIVED_AT_ORIGIN",
      previousStatus: "BOOKED",
      context,
      publicNote: "Parcel received at origin branch",
      internalNote: note,
      occurredAt: now,
      session,
    });

    return result;
  });

  return {
    id: String(updated._id),
    trackingId: updated.trackingId,
    parcelStatus: "RECEIVED_AT_ORIGIN",
    currentBranchId: context.branchId,
    inTransitToBranchId: null,
    lastStatusAt: now,
  };
};

const dispatchParcel = async (
  user: OperatorActor,
  parcelId: string,
  body: Record<string, unknown>
): Promise<OperatorTransitionResult> => {
  const context = await getOperatorContext(user);
  const toBranchId = readRequiredText(body?.toBranchId, "Destination branch", 100);
  const note = readOptionalText(body?.note, "Note", 300);

  if (!Types.ObjectId.isValid(toBranchId)) {
    throw validationError("Select a valid destination branch.");
  }

  const parcel = await loadParcel(parcelId);

  assertOwnerBranch(parcel, context);
  assertStatus(parcel, ["RECEIVED_AT_ORIGIN"], "dispatched");

  const destinationBranchId = String(parcel.destinationBranchId);

  if (toBranchId !== destinationBranchId) {
    throw apiError(
      422,
      "BUSINESS_RULE_VIOLATION",
      "Parcels can only be dispatched directly to their destination branch."
    );
  }

  const toBranch = await Branch.findById(toBranchId).lean<BranchRecord>();

  if (!toBranch) {
    throw apiError(404, "NOT_FOUND", "Destination branch not found.");
  }

  if (toBranch.isActive === false) {
    throw apiError(
      422,
      "BRANCH_INACTIVE",
      "The destination branch is inactive. Contact an administrator."
    );
  }

  const now = new Date();
  const updated = await runInTransaction(async (session) => {
    const result = await Parcel.findOneAndUpdate(
      {
        _id: parcel._id,
        status: "RECEIVED_AT_ORIGIN",
        $or: [
          { currentBranchId: context.branchObjectId },
          { currentBranchId: null, originBranchId: context.branchObjectId },
        ],
      },
      {
        $set: {
          status: "IN_TRANSIT",
          currentBranchId: null,
          inTransitToBranchId: toBranch._id,
          lastStatusAt: now,
        },
      },
      { new: true, session }
    ).lean<ParcelRecord>();

    if (!result) {
      throw apiError(409, "INVALID_STATE_TRANSITION", conflictMessage);
    }

    await appendOperatorEvent({
      parcelId: result._id,
      status: "IN_TRANSIT",
      previousStatus: "RECEIVED_AT_ORIGIN",
      context,
      publicNote: `Dispatched from ${context.branch.name} to ${toBranch.name}`,
      internalNote: note,
      occurredAt: now,
      session,
    });

    return result;
  });

  return {
    id: String(updated._id),
    trackingId: updated.trackingId,
    parcelStatus: "IN_TRANSIT",
    currentBranchId: null,
    inTransitToBranchId: toBranchId,
    lastStatusAt: now,
  };
};

const arriveParcel = async (
  user: OperatorActor,
  parcelId: string,
  body: Record<string, unknown>
): Promise<OperatorTransitionResult> => {
  const context = await getOperatorContext(user);
  const note = readOptionalText(body?.note, "Note", 300);
  const parcel = await loadParcel(parcelId);

  assertOwnerBranch(parcel, context);
  assertStatus(parcel, ["IN_TRANSIT"], "marked as arrived");

  if (
    String(parcel.destinationBranchId) !== context.branchId ||
    (parcel.inTransitToBranchId &&
      String(parcel.inTransitToBranchId) !== context.branchId)
  ) {
    throw apiError(
      403,
      "BRANCH_MISMATCH",
      "This parcel is not inbound to your branch."
    );
  }

  const now = new Date();
  const updated = await runInTransaction(async (session) => {
    const result = await Parcel.findOneAndUpdate(
      {
        _id: parcel._id,
        status: "IN_TRANSIT",
        destinationBranchId: context.branchObjectId,
        $or: [
          { inTransitToBranchId: context.branchObjectId },
          { inTransitToBranchId: null },
        ],
      },
      {
        $set: {
          status: "AT_DESTINATION_BRANCH",
          currentBranchId: context.branchObjectId,
          inTransitToBranchId: null,
          lastStatusAt: now,
        },
      },
      { new: true, session }
    ).lean<ParcelRecord>();

    if (!result) {
      throw apiError(409, "INVALID_STATE_TRANSITION", conflictMessage);
    }

    await appendOperatorEvent({
      parcelId: result._id,
      status: "AT_DESTINATION_BRANCH",
      previousStatus: "IN_TRANSIT",
      context,
      publicNote: "Arrived at destination branch",
      internalNote: note,
      occurredAt: now,
      session,
    });

    return result;
  });

  return {
    id: String(updated._id),
    trackingId: updated.trackingId,
    parcelStatus: "AT_DESTINATION_BRANCH",
    currentBranchId: context.branchId,
    inTransitToBranchId: null,
    lastStatusAt: now,
  };
};

const markOutForDelivery = async (
  user: OperatorActor,
  parcelId: string,
  body: Record<string, unknown>
): Promise<OperatorTransitionResult> => {
  const context = await getOperatorContext(user);
  const note = readOptionalText(body?.note, "Note", 300);
  const parcel = await loadParcel(parcelId);

  assertOwnerBranch(parcel, context);
  assertStatus(parcel, ["AT_DESTINATION_BRANCH"], "marked out for delivery");

  if (
    String(parcel.destinationBranchId) !== context.branchId ||
    !isAtCurrentBranch(parcel, context.branchId)
  ) {
    throw apiError(
      403,
      "BRANCH_MISMATCH",
      "This parcel is not at your destination branch."
    );
  }

  const now = new Date();
  const updated = await runInTransaction(async (session) => {
    const result = await Parcel.findOneAndUpdate(
      {
        _id: parcel._id,
        status: "AT_DESTINATION_BRANCH",
        destinationBranchId: context.branchObjectId,
        $or: [
          { currentBranchId: context.branchObjectId },
          { currentBranchId: null },
        ],
      },
      {
        $set: {
          status: "OUT_FOR_DELIVERY",
          currentBranchId: context.branchObjectId,
          inTransitToBranchId: null,
          lastStatusAt: now,
        },
      },
      { new: true, session }
    ).lean<ParcelRecord>();

    if (!result) {
      throw apiError(409, "INVALID_STATE_TRANSITION", conflictMessage);
    }

    await appendOperatorEvent({
      parcelId: result._id,
      status: "OUT_FOR_DELIVERY",
      previousStatus: "AT_DESTINATION_BRANCH",
      context,
      publicNote: "Out for delivery",
      internalNote: note,
      occurredAt: now,
      session,
    });

    return result;
  });

  return {
    id: String(updated._id),
    trackingId: updated.trackingId,
    parcelStatus: "OUT_FOR_DELIVERY",
    currentBranchId: context.branchId,
    inTransitToBranchId: null,
    lastStatusAt: now,
  };
};

const deliverParcel = async (
  user: OperatorActor,
  parcelId: string,
  body: Record<string, unknown>
): Promise<OperatorDeliverResult> => {
  const context = await getOperatorContext(user);
  const receivedByName = readRequiredText(
    body?.receivedByName,
    "Receiver name",
    80
  );
  const receivedByRelation = readRequiredText(
    body?.receivedByRelation,
    "Receiver relation",
    50
  );
  const note = readOptionalText(body?.note, "Note", 300);
  const parcel = await loadParcel(parcelId);

  assertOwnerBranch(parcel, context);
  assertStatus(parcel, ["OUT_FOR_DELIVERY"], "delivered");

  if (String(parcel.destinationBranchId) !== context.branchId) {
    throw apiError(
      403,
      "BRANCH_MISMATCH",
      "This parcel is not at your destination branch."
    );
  }

  const paymentStatus = normalizePaymentStatus(parcel.paymentStatus);
  let tenderedAmount = 0;
  let changeAmount = 0;

  if (parcel.paymentType === "PREPAID") {
    if (paymentStatus !== "PAID") {
      throw apiError(
        402,
        "PAYMENT_REQUIRED",
        "This prepaid parcel has not been paid yet and cannot be delivered."
      );
    }
  } else {
    const cod =
      typeof body?.cod === "object" && body.cod !== null
        ? (body.cod as Record<string, unknown>)
        : {};
    const rawTendered = cod.tenderedAmount;

    if (
      typeof rawTendered !== "number" ||
      !Number.isFinite(rawTendered) ||
      rawTendered < 0 ||
      !Number.isInteger(rawTendered)
    ) {
      throw validationError("Enter the cash amount tendered by the receiver.");
    }

    tenderedAmount = rawTendered;

    if (tenderedAmount < parcel.totalPayable) {
      throw apiError(
        402,
        "PAYMENT_REQUIRED",
        `Cash tendered (৳${tenderedAmount}) is less than the amount due (৳${parcel.totalPayable}).`
      );
    }

    changeAmount = tenderedAmount - parcel.totalPayable;
  }

  const now = new Date();
  const isCod = parcel.paymentType === "COD";
  const codCollectedAmount = isCod ? parcel.totalPayable : 0;

  const updated = await runInTransaction(async (session) => {
    const filter: Record<string, unknown> = {
      _id: parcel._id,
      status: "OUT_FOR_DELIVERY",
      destinationBranchId: context.branchObjectId,
      $or: [
        { currentBranchId: context.branchObjectId },
        { currentBranchId: null },
      ],
    };

    if (!isCod) {
      filter.paymentStatus = "PAID";
    }

    const result = await Parcel.findOneAndUpdate(
      filter,
      {
        $set: {
          status: "DELIVERED",
          paymentStatus: "PAID",
          codCollectedAmount,
          currentBranchId: context.branchObjectId,
          inTransitToBranchId: null,
          lastStatusAt: now,
          delivery: {
            deliveredAt: now,
            deliveredBy: new Types.ObjectId(context.operatorId),
            receivedByName,
            receivedByRelation,
            ...(note ? { note } : {}),
          },
        },
      },
      { new: true, session }
    ).lean<ParcelRecord>();

    if (!result) {
      throw apiError(409, "INVALID_STATE_TRANSITION", conflictMessage);
    }

    if (isCod) {
      await Payment.create(
        [
          {
            parcelId: parcel._id,
            customerId: parcel.customerId,
            type: "COD",
            method: "CASH",
            status: "SUCCESS",
            amount: parcel.totalPayable,
            currency: "BDT",
            tenderedAmount,
            changeAmount,
            collectedBy: new Types.ObjectId(context.operatorId),
            initiatedAt: now,
            paidAt: now,
          },
        ],
        { session }
      );
    }

    await appendOperatorEvent({
      parcelId: result._id,
      status: "DELIVERED",
      previousStatus: "OUT_FOR_DELIVERY",
      context,
      publicNote: isCod ? "Delivered — COD collected" : "Delivered",
      internalNote: `Received by ${receivedByName} (${receivedByRelation})${
        note ? ` — ${note}` : ""
      }`,
      occurredAt: now,
      session,
    });

    return result;
  });

  return {
    id: String(updated._id),
    trackingId: updated.trackingId,
    parcelStatus: "DELIVERED",
    paymentStatus: "PAID",
    codCollectedAmount: updated.codCollectedAmount ?? codCollectedAmount,
    changeAmount,
    deliveredAt: now,
  };
};

const markDeliveryFailed = async (
  user: OperatorActor,
  parcelId: string,
  body: Record<string, unknown>
): Promise<OperatorDeliveryFailedResult> => {
  const context = await getOperatorContext(user);
  const reason = readRequiredText(body?.reason, "Failure reason", 200);
  const note = readOptionalText(body?.note, "Note", 300);
  const parcel = await loadParcel(parcelId);

  assertOwnerBranch(parcel, context);
  assertStatus(parcel, ["OUT_FOR_DELIVERY"], "marked as failed delivery");

  if (String(parcel.destinationBranchId) !== context.branchId) {
    throw apiError(
      403,
      "BRANCH_MISMATCH",
      "This parcel is not at your destination branch."
    );
  }

  const now = new Date();
  const updated = await runInTransaction(async (session) => {
    const result = await Parcel.findOneAndUpdate(
      {
        _id: parcel._id,
        status: "OUT_FOR_DELIVERY",
        destinationBranchId: context.branchObjectId,
        $or: [
          { currentBranchId: context.branchObjectId },
          { currentBranchId: null },
        ],
      },
      {
        $set: {
          status: "AT_DESTINATION_BRANCH",
          currentBranchId: context.branchObjectId,
          inTransitToBranchId: null,
          lastDeliveryAttemptAt: now,
          lastDeliveryAttemptReason: reason,
          lastStatusAt: now,
        },
        $inc: { deliveryAttempts: 1 },
      },
      { new: true, session }
    ).lean<ParcelRecord>();

    if (!result) {
      throw apiError(409, "INVALID_STATE_TRANSITION", conflictMessage);
    }

    await appendOperatorEvent({
      parcelId: result._id,
      status: "AT_DESTINATION_BRANCH",
      previousStatus: "OUT_FOR_DELIVERY",
      context,
      publicNote: "Delivery attempted",
      internalNote: `Reason: ${reason}${note ? ` — ${note}` : ""}`,
      occurredAt: now,
      session,
    });

    return result;
  });

  return {
    id: String(updated._id),
    trackingId: updated.trackingId,
    parcelStatus: "AT_DESTINATION_BRANCH",
    deliveryAttempts: updated.deliveryAttempts ?? 1,
    lastDeliveryAttemptAt: now,
    lastDeliveryAttemptReason: reason,
    lastStatusAt: now,
  };
};

export const OperatorService = {
  getOperatorBranchSummary,
  listOperatorParcels,
  getOperatorParcelById,
  receiveParcel,
  dispatchParcel,
  arriveParcel,
  markOutForDelivery,
  deliverParcel,
  markDeliveryFailed,
};
