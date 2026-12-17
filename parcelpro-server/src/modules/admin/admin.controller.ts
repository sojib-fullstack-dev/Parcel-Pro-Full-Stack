import { NextFunction, Request, Response } from "express";

import { AdminService } from "./admin.service.js";
import { OperatorService } from "./operator.service.js";
import { UserService } from "./user.service.js";

const getPayments = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await AdminService.listAdminPayments();

    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getOverview = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await AdminService.getAdminOverview();

    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      data: result,
    });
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
    const result = await AdminService.listAdminParcels();

    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getOperators = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await OperatorService.listOperators();

    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const createOperator = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await OperatorService.createOperator(req.body ?? {});

    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const operatorAction =
  (action: "deactivate" | "reactivate") =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = Array.isArray(req.params.id)
        ? req.params.id[0]
        : req.params.id;

      const result =
        action === "deactivate"
          ? await OperatorService.deactivateOperator(id ?? "")
          : await OperatorService.reactivateOperator(id ?? "");

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

const reassignOperator = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await OperatorService.reassignOperator(
      id ?? "",
      req.body ?? {}
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getUsers = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const result = await UserService.listUsers();

    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getUser = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await UserService.getUser(id ?? "");

    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const userAction =
  (action: "ban" | "unban" | "role" | "revoke-sessions") =>
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = Array.isArray(req.params.id)
        ? req.params.id[0]
        : req.params.id;
      const actorId = req.user?.id ?? "";
      const payload = (req.body ?? {}) as Record<string, unknown>;
      const userId = id ?? "";

      const result =
        action === "ban"
          ? await UserService.banUser(userId, actorId, payload)
          : action === "unban"
            ? await UserService.unbanUser(userId)
            : action === "role"
              ? await UserService.changeUserRole(userId, actorId, payload)
              : await UserService.revokeUserSessions(userId);

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };

export const AdminController = {
  getPayments,
  getOverview,
  getParcels,
  getOperators,
  createOperator,
  deactivateOperator: operatorAction("deactivate"),
  reactivateOperator: operatorAction("reactivate"),
  reassignOperator,
  getUsers,
  getUser,
  banUser: userAction("ban"),
  unbanUser: userAction("unban"),
  changeUserRole: userAction("role"),
  revokeUserSessions: userAction("revoke-sessions"),
};
