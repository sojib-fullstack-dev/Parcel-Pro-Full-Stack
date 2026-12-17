import { NextFunction, Request, Response } from "express";

import { OperatorService } from "./operator.service.js";

const getActor = (req: Request) => {
  if (!req.user) {
    const error = new Error("Authentication required.") as Error & {
      statusCode: number;
      code: string;
    };
    error.statusCode = 401;
    error.code = "UNAUTHENTICATED";
    throw error;
  }

  return {
    id: req.user.id,
    name: req.user.name,
    branchId: req.user.branchId,
  };
};

const getParcelId = (req: Request): string => {
  const id = req.params.id;
  return Array.isArray(id) ? id[0] : id;
};

const getBody = (req: Request): Record<string, unknown> =>
  typeof req.body === "object" && req.body !== null
    ? (req.body as Record<string, unknown>)
    : {};

const getBranch = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await OperatorService.getOperatorBranchSummary(getActor(req));

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

const getParcels = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await OperatorService.listOperatorParcels(getActor(req), {
      direction: req.query.direction,
      status: req.query.status,
      q: req.query.q,
    });

    res.status(200).json({ success: true, data: result });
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
    const result = await OperatorService.getOperatorParcelById(
      getActor(req),
      getParcelId(req)
    );

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

const receiveParcel = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await OperatorService.receiveParcel(
      getActor(req),
      getParcelId(req),
      getBody(req)
    );

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

const dispatchParcel = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await OperatorService.dispatchParcel(
      getActor(req),
      getParcelId(req),
      getBody(req)
    );

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

const arriveParcel = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await OperatorService.arriveParcel(
      getActor(req),
      getParcelId(req),
      getBody(req)
    );

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

const markOutForDelivery = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await OperatorService.markOutForDelivery(
      getActor(req),
      getParcelId(req),
      getBody(req)
    );

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

const deliverParcel = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await OperatorService.deliverParcel(
      getActor(req),
      getParcelId(req),
      getBody(req)
    );

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

const markDeliveryFailed = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await OperatorService.markDeliveryFailed(
      getActor(req),
      getParcelId(req),
      getBody(req)
    );

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const OperatorController = {
  getBranch,
  getParcels,
  getParcelById,
  receiveParcel,
  dispatchParcel,
  arriveParcel,
  markOutForDelivery,
  deliverParcel,
  markDeliveryFailed,
};
