import express from "express";

import { TrackingController } from "./tracking.controller.js";

const router = express.Router();

// Never cache public tracking responses, including validation/not-found errors.
router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// Public tracking is intentionally unauthenticated, but only exposes the
// sanitized projection built by TrackingService.getPublicTracking.
router.get("/:trackingId", TrackingController.getPublicTracking);

export const TrackingRouter = router;
