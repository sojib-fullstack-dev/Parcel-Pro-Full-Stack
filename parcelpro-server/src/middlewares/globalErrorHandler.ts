import { NextFunction, Request, Response } from "express";

interface AppError extends Error {
  statusCode?: number;
  code?: number | string;
  keyPattern?: Record<string, unknown>;
  keyValue?: Record<string, unknown>;
}

const duplicateKeyMessage = (err: AppError): string => {
  const fields = Object.keys(err.keyPattern ?? err.keyValue ?? {});

  if (fields.includes("branchCode")) {
    return "A branch with this branch code already exists.";
  }

  if (fields.includes("trackingId")) {
    return "A parcel with this tracking ID already exists.";
  }

  if (fields.includes("email")) {
    return "An account with this email already exists.";
  }

  return "A record with these details already exists.";
};

const globalErrorHandler = (
  err: AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";

  if (err.code === 11000) {
    statusCode = 409;
    message = duplicateKeyMessage(err);
  } else if (err.name === "ValidationError") {
    statusCode = 400;
  } else if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid request data.";
  } else if (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: number }).status === 400
  ) {
    statusCode = 400;
    message = "Invalid JSON body.";
  }

  if (statusCode >= 500) {
    console.error("Unhandled API error:", err);
    message = "Internal server error";
  }

  // Newer modules attach a string error code (e.g. BRANCH_MISMATCH).
  // Keep the top-level message for older clients and also expose the
  // documented error envelope.
  const errorCode = typeof err.code === "string" ? err.code : undefined;

  res.status(statusCode).json({
    success: false,
    ...(errorCode ? { error: { code: errorCode, message } } : {}),
    message,
  });
};

export default globalErrorHandler;
