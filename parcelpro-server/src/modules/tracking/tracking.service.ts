import { ClientSession, Types } from "mongoose";

import { Parcel } from "../parcel/parcel.model.js";
import type { ParcelStatus } from "../parcel/parcel.interface.js";
import {
  ITrackingHistory,
  PublicTrackingDto,
  TrackingActorRole,
  TrackingEventDto,
} from "./tracking.interface.js";
import { TrackingHistory } from "./tracking.model.js";

export const PARCEL_STATUS_LABELS: Record<ParcelStatus, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  BOOKED: "Booking confirmed",
  RECEIVED_AT_ORIGIN: "Received at origin",
  IN_TRANSIT: "In transit",
  AT_DESTINATION_BRANCH: "At destination branch",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  RETURNED: "Returned",
};

export const getStatusLabel = (status: ParcelStatus): string => {
  return PARCEL_STATUS_LABELS[status] ?? status;
};

const httpError = (statusCode: number, message: string) => {
  const error = new Error(message) as Error & { statusCode: number };
  error.statusCode = statusCode;
  return error;
};

export interface AppendTrackingEventInput {
  parcelId: Types.ObjectId | string;
  status: ParcelStatus;
  previousStatus?: ParcelStatus | null;
  location: string;
  branchId?: Types.ObjectId | string | null;
  actorId?: Types.ObjectId | string | null;
  actorRole: TrackingActorRole;
  actorName: string;
  source: TrackingActorRole;
  publicNote?: string;
  internalNote?: string;
  occurredAt?: Date;
  session?: ClientSession;
}

const toObjectId = (value: Types.ObjectId | string | null | undefined) => {
  if (!value) {
    return null;
  }

  if (value instanceof Types.ObjectId) {
    return value;
  }

  return Types.ObjectId.isValid(value) ? new Types.ObjectId(value) : null;
};

const appendEvent = async (
  input: AppendTrackingEventInput
): Promise<ITrackingHistory> => {
  const parcelId = toObjectId(input.parcelId);

  if (!parcelId) {
    throw httpError(400, "Invalid parcel id for tracking event.");
  }

  const document = {
    parcelId,
    status: input.status,
    previousStatus: input.previousStatus ?? null,
    location: input.location,
    branchId: toObjectId(input.branchId),
    actorId: toObjectId(input.actorId),
    actorRole: input.actorRole,
    actorName: input.actorName,
    source: input.source,
    publicNote: input.publicNote,
    internalNote: input.internalNote,
    occurredAt: input.occurredAt ?? new Date(),
  };

  if (input.session) {
    const [created] = await TrackingHistory.create([document], {
      session: input.session,
    });
    return created;
  }

  return TrackingHistory.create(document);
};

const toEventDto = (event: {
  status: ParcelStatus;
  location: string;
  occurredAt: Date;
  publicNote?: string | null;
}): TrackingEventDto => ({
  status: event.status,
  location: event.location,
  occurredAt: event.occurredAt,
  message: event.publicNote?.trim() || getStatusLabel(event.status),
});

const fallbackEvent = (parcel: {
  status?: ParcelStatus;
  originDistrict: string;
  createdAt?: Date;
  updatedAt?: Date;
}): TrackingEventDto => {
  const status = parcel.status ?? "BOOKED";

  return {
    status,
    location: parcel.originDistrict,
    occurredAt: parcel.createdAt ?? parcel.updatedAt ?? new Date(),
    message: getStatusLabel(status),
  };
};

const getParcelEvents = async (parcelId: string): Promise<TrackingEventDto[]> => {
  if (!Types.ObjectId.isValid(parcelId)) {
    return [];
  }

  const events = await TrackingHistory.find({
    parcelId: new Types.ObjectId(parcelId),
  })
    .sort({ occurredAt: 1, _id: 1 })
    .lean();

  return events.map((event) => toEventDto(event));
};

const getParcelTimeline = async (parcel: {
  _id: Types.ObjectId;
  status?: ParcelStatus;
  originDistrict: string;
  createdAt?: Date;
  updatedAt?: Date;
}): Promise<TrackingEventDto[]> => {
  const events = await getParcelEvents(String(parcel._id));

  if (events.length > 0) {
    return events;
  }

  return [fallbackEvent(parcel)];
};

const getPublicTracking = async (
  trackingIdInput: string
): Promise<PublicTrackingDto> => {
  const trackingId = trackingIdInput.trim().toUpperCase();

  if (!trackingId) {
    throw httpError(400, "Tracking ID is required.");
  }

  const parcel = await Parcel.findOne({ trackingId }).lean();

  if (!parcel) {
    throw httpError(404, "Tracking ID not found.");
  }

  const parcelStatus = (parcel.status ?? "BOOKED") as ParcelStatus;
  const events = await getParcelTimeline({
    _id: parcel._id as Types.ObjectId,
    status: parcelStatus,
    originDistrict: parcel.originDistrict,
    createdAt: parcel.createdAt,
    updatedAt: parcel.updatedAt,
  });

  // Deliberately build a sanitized projection. Never spread the parcel
  // document here: it contains sender/receiver names, phones and addresses.
  return {
    trackingId: parcel.trackingId,
    parcelStatus,
    statusLabel: getStatusLabel(parcelStatus),
    originDistrict: parcel.originDistrict,
    destinationDistrict: parcel.destinationDistrict,
    estimatedDeliveryDate: null,
    events,
  };
};

export const TrackingService = {
  appendEvent,
  getParcelEvents,
  getParcelTimeline,
  getPublicTracking,
};
