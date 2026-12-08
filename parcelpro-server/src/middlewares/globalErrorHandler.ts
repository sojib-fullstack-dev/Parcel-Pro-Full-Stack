import { NextFunction, Request, Response } from "express"

const globalErrorHandler= (err: Error & { statusCode?: number; code?: number }, req: Request, res: Response, next: NextFunction)=>{
  const statusCode = err.statusCode || (err.code === 11000 ? 409 : 500);
  const message = err.code === 11000
    ? "Branch already exists"
    : err.message || "Internal server error";

  res.status(statusCode).json({
    success: false,
    message,
  });
}

export default globalErrorHandler