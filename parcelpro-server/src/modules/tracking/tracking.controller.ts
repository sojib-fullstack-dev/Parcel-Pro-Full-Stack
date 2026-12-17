import { NextFunction, Request, Response } from "express";

import { TrackingService } from "./tracking.service.js";

const getPublicTracking = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const trackingId = Array.isArray(req.params.trackingId)
      ? req.params.trackingId[0]
      : req.params.trackingId;

    const result = await TrackingService.getPublicTracking(trackingId ?? "");

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const TrackingController = {
  getPublicTracking,
};
