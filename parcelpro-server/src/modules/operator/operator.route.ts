import express from "express";

import { requireAuth, requireRole } from "../auth/auth.middleware.js";
import { OperatorController } from "./operator.controller.js";

const router = express.Router();

// Every operator endpoint requires a verified Bearer token with the OPERATOR
// role. The branch is always derived from the live user record server-side.
router.use(requireAuth, requireRole("OPERATOR"));

router.get("/branch", OperatorController.getBranch);
router.get("/parcels", OperatorController.getParcels);
router.get("/parcels/:id", OperatorController.getParcelById);

router.post("/parcels/:id/receive", OperatorController.receiveParcel);
router.post("/parcels/:id/dispatch", OperatorController.dispatchParcel);
router.post("/parcels/:id/arrive", OperatorController.arriveParcel);
router.post(
  "/parcels/:id/out-for-delivery",
  OperatorController.markOutForDelivery
);
router.post("/parcels/:id/deliver", OperatorController.deliverParcel);
router.post(
  "/parcels/:id/delivery-failed",
  OperatorController.markDeliveryFailed
);

export const OperatorRouter = router;
