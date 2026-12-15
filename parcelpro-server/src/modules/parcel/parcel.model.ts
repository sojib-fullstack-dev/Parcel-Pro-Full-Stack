import mongoose, { Schema } from "mongoose";
import { IContactInfo, IParcel } from "./parcel.interface.js";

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
  },
  {
    timestamps: true,
  }
);

parcelSchema.index({ customerId: 1, createdAt: -1 });

export const Parcel = mongoose.model<IParcel>("Parcel", parcelSchema);
