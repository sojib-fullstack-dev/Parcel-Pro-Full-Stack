import { randomInt } from "node:crypto";
import { Types } from "mongoose";

import { Branch } from "../branch/branch.model.js";
import { Payment } from "../payment/payment.model.js";
import { TrackingService } from "../tracking/tracking.service.js";
import type { TrackingEventDto } from "../tracking/tracking.interface.js";
import {
  IContactInfo,
  IParcel,
  ParcelPaymentStatus,
  ParcelPaymentType,
  ParcelStatus,
} from "./parcel.interface.js";
import { Parcel } from "./parcel.model.js";

const PRICING = {
  intraDhakaBaseBdt: 60,
  interDistrictBaseBdt: 120,
  perExtraKgBdt: 20,
  maxWeightKg: 50,
} as const;

const TRACKING_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

interface CreateParcelInput {
  originBranchId?: string;
  destinationBranchId?: string;
  sender?: IContactInfo;
  receiver?: IContactInfo;
  weightKg?: number;
  description?: string;
  paymentType?: ParcelPaymentType;
}

export interface ParcelBranchSummary {
  _id: string;
  name: string;
  branchCode: string;
  district: string;
  area: string;
  address: string;
  phone: string;
}

export interface ParcelDto {
  _id: string;
  trackingId: string;
  sender: IContactInfo;
  receiver: IContactInfo;
  originBranch: ParcelBranchSummary | null;
  destinationBranch: ParcelBranchSummary | null;
  originDistrict: string;
  destinationDistrict: string;
  weightKg: number;
  chargeableWeightKg: number;
  description: string;
  paymentType: ParcelPaymentType;
  paymentStatus: ParcelPaymentStatus;
  status: ParcelStatus;
  deliveryCharge: number;
  totalPayable: number;
  createdAt?: Date;
  updatedAt?: Date;
  timeline?: TrackingEventDto[];
}

export interface CancelParcelResult {
  _id: string;
  trackingId: string;
  status: ParcelStatus;
}

/**
 * Customers can cancel their own parcel only before it reaches a branch.
 */
const CUSTOMER_CANCELLABLE_STATUSES: ParcelStatus[] = [
  "PENDING_PAYMENT",
  "BOOKED",
];

const httpError = (statusCode: number, message: string) => {
  const error = new Error(message) as Error & { statusCode: number };
  error.statusCode = statusCode;
  return error;
};

const requireText = (value: unknown, label: string): string => {
  if (typeof value !== "string" || !value.trim()) {
    throw httpError(400, `${label} is required.`);
  }

  return value.trim();
};

const parseContact = (value: unknown, label: string): IContactInfo => {
  if (typeof value !== "object" || value === null) {
    throw httpError(400, `${label} details are required.`);
  }

  const contact = value as Partial<IContactInfo>;

  return {
    name: requireText(contact.name, `${label} name`),
    phone: requireText(contact.phone, `${label} phone`),
    address: requireText(contact.address, `${label} address`),
    district: requireText(contact.district, `${label} district`),
    area: requireText(contact.area, `${label} area`),
  };
};

const generateTrackingId = (): string => {
  let trackingId = "PP";

  for (let index = 0; index < 10; index++) {
    trackingId += TRACKING_ALPHABET[randomInt(TRACKING_ALPHABET.length)];
  }

  return trackingId;
};

const formatBranchLocation = (branch: {
  district: string;
  name: string;
}): string => `${branch.district} — ${branch.name}`;

const createParcel = async (
  payload: CreateParcelInput,
  customerId: string,
  actorName = "Customer"
): Promise<IParcel> => {
  const originBranchId = requireText(payload.originBranchId, "Origin branch");
  const destinationBranchId = requireText(
    payload.destinationBranchId,
    "Destination branch"
  );

  if (
    !Types.ObjectId.isValid(originBranchId) ||
    !Types.ObjectId.isValid(destinationBranchId)
  ) {
    throw httpError(400, "Please select valid origin and destination branches.");
  }

  const weightKg = Number(payload.weightKg);

  if (
    !Number.isFinite(weightKg) ||
    weightKg <= 0 ||
    weightKg > PRICING.maxWeightKg
  ) {
    throw httpError(
      400,
      `Parcel weight must be between 0.1 and ${PRICING.maxWeightKg} kg.`
    );
  }

  if (payload.paymentType !== "PREPAID" && payload.paymentType !== "COD") {
    throw httpError(400, "Payment method must be PREPAID or COD.");
  }

  const [originBranch, destinationBranch] = await Promise.all([
    Branch.findById(originBranchId),
    Branch.findById(destinationBranchId),
  ]);

  if (!originBranch || !destinationBranch) {
    throw httpError(404, "Selected branch was not found.");
  }

  if (originBranch.isActive === false || destinationBranch.isActive === false) {
    throw httpError(400, "Selected branch is not active.");
  }

  const sender = parseContact(payload.sender, "Sender");
  const receiver = parseContact(payload.receiver, "Receiver");
  const description = requireText(payload.description, "Parcel description");

  const chargeableWeightKg = Math.max(1, Math.ceil(weightKg));
  const isIntraDhaka =
    originBranch.district === "Dhaka" &&
    destinationBranch.district === "Dhaka";
  const baseCharge = isIntraDhaka
    ? PRICING.intraDhakaBaseBdt
    : PRICING.interDistrictBaseBdt;
  const extraKgCount = Math.max(0, chargeableWeightKg - 1);
  const deliveryCharge =
    baseCharge + extraKgCount * PRICING.perExtraKgBdt;

  const parcelData = {
    customerId,
    originBranchId: originBranch._id,
    destinationBranchId: destinationBranch._id,
    originDistrict: originBranch.district,
    destinationDistrict: destinationBranch.district,
    sender,
    receiver,
    weightKg,
    chargeableWeightKg,
    description,
    paymentType: payload.paymentType,
    paymentStatus: "UNPAID" as const,
    status:
      payload.paymentType === "PREPAID"
        ? ("PENDING_PAYMENT" as const)
        : ("BOOKED" as const),
    deliveryCharge,
    totalPayable: deliveryCharge,
    codCollectedAmount: 0,
    deliveryAttempts: 0,
    lastDeliveryAttemptAt: null,
    delivery: null,
    currentBranchId: null,
    inTransitToBranchId: null,
    lastStatusAt: new Date(),
  };

  // The tracking ID is random. In the unlikely event of a duplicate,
  // try a few times again before returning an error.
  let parcel: IParcel | null = null;

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      parcel = await Parcel.create({
        ...parcelData,
        trackingId: generateTrackingId(),
      });
      break;
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) {
        throw error;
      }
    }
  }

  if (!parcel) {
    throw httpError(
      500,
      "Could not generate a unique tracking ID. Please try again."
    );
  }

  try {
    await TrackingService.appendEvent({
      parcelId: parcel._id as Types.ObjectId,
      status: parcelData.status,
      previousStatus: null,
      location: formatBranchLocation(originBranch),
      branchId: originBranch._id,
      actorId: customerId,
      actorRole: "CUSTOMER",
      actorName,
      source: "CUSTOMER",
      publicNote:
        parcelData.paymentType === "PREPAID"
          ? "Booking created. Awaiting payment."
          : "Booking confirmed",
      occurredAt: parcel.createdAt ?? new Date(),
    });
  } catch (error) {
    // Tracking history is important but should not leave a created parcel
    // without a response. Public tracking has a safe fallback event.
    console.error("Could not append initial tracking event:", error);
  }

  return parcel;
};

type ParcelRecord = IParcel & { _id: Types.ObjectId };

/**
 * Adds branch names and contact details to parcel records. Both the list
 * and the single parcel endpoint use this so the response stays the same.
 */
const toParcelDtos = async (parcels: ParcelRecord[]): Promise<ParcelDto[]> => {
  if (parcels.length === 0) {
    return [];
  }

  const branchIds = parcels.flatMap((parcel) => [
    parcel.originBranchId,
    parcel.destinationBranchId,
  ]);

  const branches = await Branch.find({ _id: { $in: branchIds } }).lean();
  const branchMap = new Map<string, ParcelBranchSummary>();

  for (const branch of branches) {
    branchMap.set(String(branch._id), {
      _id: String(branch._id),
      name: branch.name,
      branchCode: branch.branchCode,
      district: branch.district,
      area: branch.area,
      address: branch.address,
      phone: branch.phone,
    });
  }

  return parcels.map((parcel) => ({
    _id: String(parcel._id),
    trackingId: parcel.trackingId,
    sender: parcel.sender,
    receiver: parcel.receiver,
    originBranch: branchMap.get(String(parcel.originBranchId)) ?? null,
    destinationBranch:
      branchMap.get(String(parcel.destinationBranchId)) ?? null,
    originDistrict: parcel.originDistrict,
    destinationDistrict: parcel.destinationDistrict,
    weightKg: parcel.weightKg,
    chargeableWeightKg: parcel.chargeableWeightKg,
    description: parcel.description,
    paymentType: parcel.paymentType,
    paymentStatus: parcel.paymentStatus ?? "UNPAID",
    status: parcel.status ?? "BOOKED",
    deliveryCharge: parcel.deliveryCharge,
    totalPayable: parcel.totalPayable,
    createdAt: parcel.createdAt,
    updatedAt: parcel.updatedAt,
  }));
};

const getMyParcels = async (customerId: string): Promise<ParcelDto[]> => {
  const parcels = await Parcel.find({ customerId })
    .sort({ createdAt: -1 })
    .lean();

  return toParcelDtos(parcels);
};

const getParcelById = async (
  parcelId: string,
  customerId: string
): Promise<ParcelDto> => {
  if (!Types.ObjectId.isValid(parcelId)) {
    throw httpError(404, "Parcel not found.");
  }

  // customerId in the query keeps one customer from seeing another's parcel.
  const parcel = await Parcel.findOne({ _id: parcelId, customerId }).lean();

  if (!parcel) {
    throw httpError(404, "Parcel not found.");
  }

  const [dto] = await toParcelDtos([parcel]);

  if (!dto) {
    throw httpError(404, "Parcel not found.");
  }

  dto.timeline = await TrackingService.getParcelTimeline({
    _id: parcel._id as Types.ObjectId,
    status: (parcel.status ?? "BOOKED") as ParcelStatus,
    originDistrict: parcel.originDistrict,
    createdAt: parcel.createdAt,
    updatedAt: parcel.updatedAt,
  });

  return dto;
};

const cancelParcel = async (
  parcelId: string,
  customerId: string,
  actorName = "Customer"
): Promise<CancelParcelResult> => {
  if (!Types.ObjectId.isValid(parcelId)) {
    throw httpError(400, "Invalid parcel id.");
  }

  // The customerId in the query makes sure a customer can only cancel
  // their own parcel.
  const parcel = await Parcel.findOne({ _id: parcelId, customerId });

  if (!parcel) {
    throw httpError(404, "Parcel not found.");
  }

  const currentStatus = (parcel.status ?? "BOOKED") as ParcelStatus;

  if (!CUSTOMER_CANCELLABLE_STATUSES.includes(currentStatus)) {
    throw httpError(400, "This parcel can no longer be cancelled.");
  }

  parcel.status = "CANCELLED";
  parcel.lastStatusAt = new Date();

  if (parcel.paymentType === "PREPAID") {
    const paymentStatus = parcel.paymentStatus ?? "UNPAID";

    if (paymentStatus === "PAID") {
      parcel.paymentStatus = "REFUND_PENDING";
    } else if (paymentStatus === "PENDING") {
      parcel.paymentStatus = "UNPAID";
      await Payment.updateMany(
        {
          parcelId: parcel._id,
          type: "PREPAID",
          status: { $in: ["INITIATED", "PENDING"] },
        },
        {
          $set: {
            status: "CANCELLED",
            failureReason: "Parcel cancelled by customer.",
            failedAt: new Date(),
          },
        }
      );
    }
  }

  await parcel.save();

  try {
    const originBranch = await Branch.findById(parcel.originBranchId).lean();
    await TrackingService.appendEvent({
      parcelId: parcel._id as Types.ObjectId,
      status: "CANCELLED",
      previousStatus: currentStatus,
      location: originBranch ? formatBranchLocation(originBranch) : "System",
      branchId: parcel.originBranchId,
      actorId: customerId,
      actorRole: "CUSTOMER",
      actorName,
      source: "CUSTOMER",
      publicNote: "Parcel cancelled",
    });
  } catch (error) {
    console.error("Could not append cancellation tracking event:", error);
  }

  return {
    _id: String(parcel._id),
    trackingId: parcel.trackingId,
    status: parcel.status,
  };
};

export const ParcelService = {
  createParcel,
  getMyParcels,
  getParcelById,
  cancelParcel,
};
