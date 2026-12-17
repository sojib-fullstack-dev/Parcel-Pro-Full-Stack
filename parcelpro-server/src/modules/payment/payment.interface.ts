import type { Types } from "mongoose";

export type PaymentType = "PREPAID" | "COD" | "REFUND";

export type PaymentMethod = "SSLCOMMERZ" | "CASH";

export type PaymentStatus =
  | "INITIATED"
  | "PENDING"
  | "SUCCESS"
  | "FAILED"
  | "CANCELLED"
  | "REFUND_PENDING"
  | "REFUNDED";

export interface IPayment {
  parcelId: Types.ObjectId;
  customerId: string;
  originalPaymentId?: Types.ObjectId;
  type: PaymentType;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  currency: string;
  providerTranId?: string;
  providerTransactionId?: string;
  providerValidationId?: string;
  providerSessionKey?: string;
  providerStatus?: string;
  providerResponse?: Record<string, unknown>;
  gatewayUrl?: string;
  failureReason?: string;
  tenderedAmount?: number;
  changeAmount?: number;
  collectedBy?: Types.ObjectId;
  refundAmount?: number;
  refundReason?: string;
  refundedBy?: Types.ObjectId;
  refundedAt?: Date;
  initiatedAt: Date;
  expiresAt?: Date;
  paidAt?: Date;
  failedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
