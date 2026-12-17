import express from "express";

import { PaymentController } from "./payment.controller.js";

const router = express.Router();

// SSLCommerz redirects the browser to these routes. They are public by
// design; the success route verifies the payment server-to-server before
// changing the payment state.
router.get("/sslcommerz/success", PaymentController.success);
router.get("/sslcommerz/fail", PaymentController.fail);
router.get("/sslcommerz/cancel", PaymentController.cancel);

// SSLCommerz sends an application/x-www-form-urlencoded IPN here, so only
// this route needs the URL-encoded body parser.
router.post(
  "/sslcommerz/ipn",
  express.urlencoded({ extended: false, limit: "100kb" }),
  PaymentController.ipn
);

export const PaymentRouter = router;
