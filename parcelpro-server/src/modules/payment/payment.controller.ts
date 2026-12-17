import { NextFunction, Request, Response } from "express";

import { PaymentService } from "./payment.service.js";

const readText = (value: unknown): string => {
  if (typeof value === "string") {
    return value.trim();
  }

  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0].trim();
  }

  return "";
};

const initiatePayment = async (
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

    const result = await PaymentService.initiatePayment(parcelId, {
      id: req.user.id,
      email: req.user.email,
      name: req.user.name,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const gatewayResult =
  (outcome: "success" | "failed" | "cancelled") =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await PaymentService.handleGatewayResult(outcome, {
        tran_id: readText(req.query.tran_id),
        val_id: readText(req.query.val_id),
      });

      res.redirect(PaymentService.getResultUrl(result));
    } catch (error) {
      next(error);
    }
  };

const getMyPayments = async (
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

    const result = await PaymentService.listMyPayments(req.user.id);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getMyPaymentById = async (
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

    const paymentId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;

    const result = await PaymentService.getMyPaymentById(
      paymentId ?? "",
      req.user.id
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const ipn = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tranId = readText(req.body?.tran_id);
    const valId = readText(req.body?.val_id);

    if (!tranId || !valId) {
      res.status(400).json({
        success: false,
        message: "Missing SSLCommerz transaction fields.",
      });
      return;
    }

    await PaymentService.verifyPayment(tranId, valId);

    res.status(200).json({
      success: true,
      message: "Payment notification processed.",
    });
  } catch (error) {
    next(error);
  }
};

export const PaymentController = {
  initiatePayment,
  getMyPayments,
  getMyPaymentById,
  success: gatewayResult("success"),
  fail: gatewayResult("failed"),
  cancel: gatewayResult("cancelled"),
  ipn,
};
