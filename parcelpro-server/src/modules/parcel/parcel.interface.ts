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

export interface IParcel {
  trackingId: string;
  customerId: string;
  originBranchId: Types.ObjectId;
  destinationBranchId: Types.ObjectId;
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
  createdAt?: Date;
  updatedAt?: Date;
}
