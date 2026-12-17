import { NextFunction, Request, Response } from "express";
import { ParcelService } from "./parcel.service.js";

const createParcel = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const result = await ParcelService.createParcel(
      req.body,
      req.user.id,
      req.user.name
    );

    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getMyParcels = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const result = await ParcelService.getMyParcels(req.user.id);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getParcelById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const parcelId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    const result = await ParcelService.getParcelById(parcelId, req.user.id);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const cancelParcel = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const parcelId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    const result = await ParcelService.cancelParcel(
      parcelId,
      req.user.id,
      req.user.name
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const ParcelController = {
  createParcel,
  getMyParcels,
  getParcelById,
  cancelParcel,
};
