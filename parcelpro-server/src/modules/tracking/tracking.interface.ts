import type { Types } from "mongoose";

import type { ParcelStatus } from "../parcel/parcel.interface.js";

export type TrackingActorRole = "CUSTOMER" | "OPERATOR" | "ADMIN" | "SYSTEM";

export interface ITrackingHistory {
  parcelId: Types.ObjectId;
  status: ParcelStatus;
  previousStatus?: ParcelStatus | null;
  location: string;
  branchId?: Types.ObjectId | null;
  actorId?: Types.ObjectId | null;
  actorRole: TrackingActorRole;
  actorName: string;
  source: TrackingActorRole;
  publicNote?: string;
  internalNote?: string;
  occurredAt: Date;
  requestId?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface TrackingEventDto {
  status: ParcelStatus;
  location: string;
  occurredAt: Date;
  message: string;
}

export interface PublicTrackingDto {
  trackingId: string;
  parcelStatus: ParcelStatus;
  statusLabel: string;
  originDistrict: string;
  destinationDistrict: string;
  estimatedDeliveryDate: string | null;
  events: TrackingEventDto[];
}
