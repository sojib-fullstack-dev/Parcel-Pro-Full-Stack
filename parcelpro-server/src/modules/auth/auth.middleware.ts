import type { NextFunction, Request, Response } from "express";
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

  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      algorithms: JWT_ALGORITHMS,
    });

    if (!payload.sub) {
      sendError(res, 401, "UNAUTHENTICATED", "Token is missing a subject.");
      return;
    }

    if (payload.banned === true) {
      sendError(res, 403, "FORBIDDEN", "This account is banned.");
      return;
    }

    req.user = {
      id: payload.sub,
      email: typeof payload.email === "string" ? payload.email : undefined,
      name: typeof payload.name === "string" ? payload.name : undefined,
      role: typeof payload.role === "string" ? payload.role : "CUSTOMER",
      branchId: typeof payload.branchId === "string" ? payload.branchId : null,
      employeeId:
        typeof payload.employeeId === "string" ? payload.employeeId : null,
    };

    next();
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
  }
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
