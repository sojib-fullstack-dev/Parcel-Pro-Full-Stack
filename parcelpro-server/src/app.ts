import express, { Application, Request, Response } from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";

import env from "./config/env.js";
import { getAuth } from "./modules/auth/auth.config.js";
import router from "./routes/index.js";
import globalErrorHandler from "./middlewares/globalErrorHandler.js";

const app: Application = express();

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Better Auth must be mounted before express.json()
app.all("/api/auth/*splat", (req, res, next) => {
  const auth = getAuth();
  return toNodeHandler(auth)(req, res).catch(next);
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1", router);

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Express TypeScript API is running",
  });
});

app.use(globalErrorHandler);

export default app;
