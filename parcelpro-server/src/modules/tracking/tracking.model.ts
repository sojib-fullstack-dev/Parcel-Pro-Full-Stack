import mongoose, { Schema } from "mongoose";

import { ITrackingHistory } from "./tracking.interface.js";

const trackingHistorySchema = new Schema<ITrackingHistory>(
  {
    parcelId: {
      type: Schema.Types.ObjectId,
      ref: "Parcel",
      required: true,
      index: true,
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
      required: true,
    },
    previousStatus: {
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
      default: null,
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    branchId: {
      type: Schema.Types.ObjectId,
      ref: "Branch",
      default: null,
    },
    actorId: {
      type: Schema.Types.ObjectId,
      default: null,
    },
    actorRole: {
      type: String,
      enum: ["CUSTOMER", "OPERATOR", "ADMIN", "SYSTEM"],
      required: true,
    },
    actorName: {
      type: String,
      required: true,
      trim: true,
    },
    source: {
      type: String,
      enum: ["CUSTOMER", "OPERATOR", "ADMIN", "SYSTEM"],
      required: true,
    },
    publicNote: {
      type: String,
      maxlength: 200,
      trim: true,
    },
    internalNote: {
      type: String,
      maxlength: 500,
      trim: true,
    },
    occurredAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    requestId: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

trackingHistorySchema.index({ parcelId: 1, occurredAt: 1, _id: 1 });
trackingHistorySchema.index({ branchId: 1, occurredAt: -1 });
trackingHistorySchema.index({ actorId: 1, occurredAt: -1 });

// Tracking history is append-only. No update or delete operation is allowed.
const rejectMutation = function () {
  throw new Error("Tracking history is append-only and cannot be modified.");
};

trackingHistorySchema.pre("findOneAndUpdate", rejectMutation);
trackingHistorySchema.pre("updateOne", rejectMutation);
trackingHistorySchema.pre("updateMany", rejectMutation);
trackingHistorySchema.pre("deleteOne", rejectMutation);
trackingHistorySchema.pre("deleteMany", rejectMutation);
trackingHistorySchema.pre("findOneAndDelete", rejectMutation);
trackingHistorySchema.pre("replaceOne", rejectMutation);

export const TrackingHistory = mongoose.model<ITrackingHistory>(
  "TrackingHistory",
  trackingHistorySchema
);
