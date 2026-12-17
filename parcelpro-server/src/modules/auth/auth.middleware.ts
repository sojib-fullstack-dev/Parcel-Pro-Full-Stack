import type { NextFunction, Request, Response } from "express";
import mongoose, { Types } from "mongoose";
import { createRemoteJWKSet, errors, jwtVerify } from "jose";
import {
  JWT_ALGORITHMS,
  JWT_AUDIENCE,
  JWT_ISSUER,
  JWT_JWKS_URL,
} from "../../config/jwt.js";

/**
 * User data carried by the Better Auth JWT.
 * Roles match the Better Auth admin plugin enum.
 */
export interface AuthUser {
  id: string;
  email?: string;
  name?: string;
  role: "CUSTOMER" | "OPERATOR" | "ADMIN" | string;
  branchId?: string | null;
  employeeId?: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/**
 * Remote JWKS from Better Auth (`GET /api/auth/jwks`).
 * jose caches the keys and refreshes them automatically, so the
 * server does not need to fetch the JWKS on every request.
 */
const JWKS = createRemoteJWKSet(JWT_JWKS_URL);

function sendError(res: Response, status: number, code: string, message: string) {
  res.status(status).json({
    success: false,
    error: { code, message },
  });
}

/**
 * Verifies `Authorization: Bearer <jwt>` using the Better Auth JWKS.
 * On success, attaches the decoded user to `req.user`.
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    sendError(
      res,
      401,
      "UNAUTHENTICATED",
      "Missing Authorization: Bearer <token> header."
    );
    return;
  }

  const token = header.slice("Bearer ".length).trim();

  if (!token) {
    sendError(res, 401, "UNAUTHENTICATED", "Bearer token is empty.");
    return;
  }

  let payload: Record<string, unknown>;

  try {
    const verified = await jwtVerify(token, JWKS, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      algorithms: JWT_ALGORITHMS,
    });
    payload = verified.payload as Record<string, unknown>;
  } catch (error) {
    if (error instanceof errors.JWTExpired) {
      sendError(
        res,
        401,
        "SESSION_EXPIRED",
        "Token has expired. Request a new one."
      );
      return;
    }

    sendError(res, 401, "UNAUTHENTICATED", "Invalid or unverifiable token.");
    return;
  }

  if (!payload.sub || typeof payload.sub !== "string") {
    sendError(res, 401, "UNAUTHENTICATED", "Token is missing a subject.");
    return;
  }

  const db = mongoose.connection.db;

  if (!db) {
    sendError(
      res,
      503,
      "SERVICE_UNAVAILABLE",
      "Authentication store is not connected."
    );
    return;
  }

  let user: Record<string, unknown> | null;

  try {
    const objectId = Types.ObjectId.isValid(payload.sub)
      ? new Types.ObjectId(payload.sub)
      : null;

    user = await db.collection("user").findOne(
      objectId
        ? { _id: { $in: [payload.sub, objectId] as never[] } }
        : { _id: payload.sub as never }
    );
  } catch (error) {
    next(error);
    return;
  }

  if (!user) {
    sendError(res, 401, "UNAUTHENTICATED", "Account no longer exists.");
    return;
  }

  // Role, branch and ban state can change after a token is issued. Always
  // read the live user record so bans, demotions and reassignments apply
  // right away instead of waiting for the short-lived JWT to expire.
  if (user.banned === true) {
    sendError(res, 403, "FORBIDDEN", "This account is banned.");
    return;
  }

  req.user = {
    id: String(user._id),
    email:
      typeof user.email === "string"
        ? user.email
        : typeof payload.email === "string"
          ? payload.email
          : undefined,
    name:
      typeof user.name === "string"
        ? user.name
        : typeof payload.name === "string"
          ? payload.name
          : undefined,
    role:
      typeof user.role === "string" && user.role
        ? user.role
        : typeof payload.role === "string"
          ? payload.role
          : "CUSTOMER",
    branchId:
      typeof user.branchId === "string"
        ? user.branchId
        : typeof payload.branchId === "string"
          ? payload.branchId
          : null,
    employeeId:
      typeof user.employeeId === "string"
        ? user.employeeId
        : typeof payload.employeeId === "string"
          ? payload.employeeId
          : null,
  };

  next();
}

/**
 * Coarse role guard. Use after `requireAuth`.
 *
 * Example: `router.post("/", requireAuth, requireRole("ADMIN"), handler)`
 */
export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 401, "UNAUTHENTICATED", "Authentication required.");
      return;
    }

    if (!roles.includes(req.user.role)) {
      sendError(
        res,
        403,
        "FORBIDDEN",
        `Requires one of these roles: ${roles.join(", ")}.`
      );
      return;
    }

    next();
  };
}
