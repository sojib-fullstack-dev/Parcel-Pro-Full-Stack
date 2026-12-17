import mongoose, { Schema } from "mongoose";
import {
  IContactInfo,
  IDeliveryInfo,
  IParcel,
} from "./parcel.interface.js";

const contactSchema = new Schema<IContactInfo>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    district: {
      type: String,
      required: true,
      trim: true,
    },
    area: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    _id: false,
  }
);

const deliverySchema = new Schema<IDeliveryInfo>(
  {
    deliveredAt: {
      type: Date,
      required: true,
    },
    deliveredBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receivedByName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    receivedByRelation: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
    },
  },
  {
    _id: false,
  }
);

const parcelSchema = new Schema<IParcel>(
  {
    trackingId: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
    },
    customerId: {
      type: String,
      required: true,
      index: true,
    },
    originBranchId: {
      type: Schema.Types.ObjectId,
      ref: "Branch",
      required: true,
    },
    destinationBranchId: {
      type: Schema.Types.ObjectId,
      ref: "Branch",
      required: true,
    },
    currentBranchId: {
      type: Schema.Types.ObjectId,
      ref: "Branch",
      default: null,
    },
    inTransitToBranchId: {
      type: Schema.Types.ObjectId,
      ref: "Branch",
      default: null,
    },
    originDistrict: {
      type: String,
      required: true,
    },
    destinationDistrict: {
      type: String,
      required: true,
    },
    sender: {
      type: contactSchema,
      required: true,
    },
    receiver: {
      type: contactSchema,
      required: true,
    },
    weightKg: {
      type: Number,
      required: true,
      min: 0.1,
      max: 50,
    },
    chargeableWeightKg: {
      type: Number,
      required: true,
      min: 1,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    paymentType: {
      type: String,
      enum: ["PREPAID", "COD"],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: [
        "UNPAID",
        "PENDING",
        "PAID",
        "REFUND_PENDING",
        "REFUNDED",
        "FAILED",
      ],
      default: "UNPAID",
    },
    status: {
      type: String,
      enum: [
        "PENDING_PAYMENT",
        "BOOKED",
        "RECEIVED_AT_ORIGIN",
        "IN_TRANSIT",
        "AT_DESTINATION_BRANCH",
        "OUT_FOR_DELIVERY",
        "DELIVERED",
        "CANCELLED",
        "RETURNED",
      ],
      default: "BOOKED",
    },
    deliveryCharge: {
      type: Number,
      required: true,
      min: 0,
    },
    totalPayable: {
      type: Number,
      required: true,
      min: 0,
    },
    codCollectedAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
    deliveryAttempts: {
      type: Number,
      min: 0,
      default: 0,
    },
    lastDeliveryAttemptAt: {
      type: Date,
      default: null,
    },
    lastDeliveryAttemptReason: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    delivery: {
      type: deliverySchema,
      default: null,
    },
    lastStatusAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

parcelSchema.index({ customerId: 1, createdAt: -1 });
parcelSchema.index({ currentBranchId: 1, status: 1, updatedAt: -1 });
parcelSchema.index({ originBranchId: 1, status: 1, createdAt: -1 });
parcelSchema.index({ destinationBranchId: 1, status: 1, createdAt: -1 });
parcelSchema.index({ inTransitToBranchId: 1, status: 1 });

export const Parcel = mongoose.model<IParcel>("Parcel", parcelSchema);
