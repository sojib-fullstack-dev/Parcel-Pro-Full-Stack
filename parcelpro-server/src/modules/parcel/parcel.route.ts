import express from "express";
import { requireAuth, requireRole } from "../auth/auth.middleware.js";
import { ParcelController } from "./parcel.controller.js";

const router = express.Router();

router.get(
  "/",
  requireAuth,
  requireRole("CUSTOMER"),
  ParcelController.getMyParcels
);

router.get(
  "/:id",
  requireAuth,
  requireRole("CUSTOMER"),
  ParcelController.getParcelById
);

router.post(
  "/:id/cancel",
  requireAuth,
  requireRole("CUSTOMER"),
  ParcelController.cancelParcel
);

router.post(
  "/",
  requireAuth,
  requireRole("CUSTOMER"),
  ParcelController.createParcel
);

export const ParcelRouter = router;
