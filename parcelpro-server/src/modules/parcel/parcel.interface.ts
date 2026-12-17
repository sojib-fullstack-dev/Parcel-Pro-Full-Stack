import type { Types } from "mongoose";

export type ParcelPaymentType = "PREPAID" | "COD";

export type ParcelPaymentStatus =
  | "UNPAID"
  | "PENDING"
  | "PAID"
  | "REFUND_PENDING"
  | "REFUNDED"
  | "FAILED";

export type ParcelStatus =
  | "PENDING_PAYMENT"
  | "BOOKED"
  | "RECEIVED_AT_ORIGIN"
  | "IN_TRANSIT"
  | "AT_DESTINATION_BRANCH"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURNED";

export interface IContactInfo {
  name: string;
  phone: string;
  address: string;
  district: string;
  area: string;
}

export interface IDeliveryInfo {
  deliveredAt: Date;
  deliveredBy: Types.ObjectId;
  receivedByName: string;
  receivedByRelation: string;
  note?: string;
}

export interface IParcel {
  _id?: Types.ObjectId;
  trackingId: string;
  customerId: string;
  originBranchId: Types.ObjectId;
  destinationBranchId: Types.ObjectId;
  currentBranchId?: Types.ObjectId | null;
  inTransitToBranchId?: Types.ObjectId | null;
  originDistrict: string;
  destinationDistrict: string;
  sender: IContactInfo;
  receiver: IContactInfo;
  weightKg: number;
  chargeableWeightKg: number;
  description: string;
  paymentType: ParcelPaymentType;
  paymentStatus: ParcelPaymentStatus;
  status: ParcelStatus;
  deliveryCharge: number;
  totalPayable: number;
  codCollectedAmount?: number;
  deliveryAttempts?: number;
  lastDeliveryAttemptAt?: Date | null;
  lastDeliveryAttemptReason?: string;
  delivery?: IDeliveryInfo | null;
  lastStatusAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
