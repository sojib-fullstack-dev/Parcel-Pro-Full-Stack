import mongoose, { Schema } from "mongoose";

import { IPayment } from "./payment.interface.js";

const paymentSchema = new Schema<IPayment>(
  {
    parcelId: {
      type: Schema.Types.ObjectId,
      ref: "Parcel",
      required: true,
      index: true,
    },
    customerId: {
      type: String,
      required: true,
      index: true,
    },
    originalPaymentId: {
      type: Schema.Types.ObjectId,
      ref: "Payment",
      default: undefined,
    },
    type: {
      type: String,
      enum: ["PREPAID", "COD", "REFUND"],
      required: true,
    },
    method: {
      type: String,
      enum: ["SSLCOMMERZ", "CASH"],
      required: true,
    },
    status: {
      type: String,
      enum: [
        "INITIATED",
        "PENDING",
        "SUCCESS",
        "FAILED",
        "CANCELLED",
        "REFUND_PENDING",
        "REFUNDED",
      ],
      default: "INITIATED",
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "BDT",
      required: true,
    },
    providerTranId: {
      type: String,
    },
    providerTransactionId: {
      type: String,
    },
    providerValidationId: {
      type: String,
    },
    providerSessionKey: {
      type: String,
    },
    providerStatus: {
      type: String,
    },
    providerResponse: {
      type: Schema.Types.Mixed,
    },
    gatewayUrl: {
      type: String,
    },
    failureReason: {
      type: String,
    },
    tenderedAmount: {
      type: Number,
      min: 0,
    },
    changeAmount: {
      type: Number,
      min: 0,
    },
    collectedBy: {
      type: Schema.Types.ObjectId,
      default: undefined,
    },
    refundAmount: {
      type: Number,
      min: 0,
    },
    refundReason: {
      type: String,
      maxlength: 500,
    },
    refundedBy: {
      type: Schema.Types.ObjectId,
      default: undefined,
    },
    refundedAt: {
      type: Date,
    },
    initiatedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
    },
    paidAt: {
      type: Date,
    },
    failedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// The gateway sends this ID back on the IPN and redirects, so it must be
// unique. A partial index is used so payments without one (like COD) are
// still allowed.
paymentSchema.index(
  { providerTranId: 1 },
  { unique: true, partialFilterExpression: { providerTranId: { $type: "string" } } }
);

paymentSchema.index(
  { providerTransactionId: 1 },
  {
    unique: true,
    partialFilterExpression: { providerTransactionId: { $type: "string" } },
  }
);

// One successful prepaid payment per parcel.
paymentSchema.index(
  { parcelId: 1, type: 1 },
  { unique: true, partialFilterExpression: { status: "SUCCESS" } }
);

paymentSchema.index({ customerId: 1, createdAt: -1 });
paymentSchema.index({ parcelId: 1, createdAt: -1 });
paymentSchema.index({ originalPaymentId: 1 });

export const Payment = mongoose.model<IPayment>("Payment", paymentSchema);
