import { Router } from "express";

import { PaymentController } from "../payment/payment.controller.js";
import { requireAuth } from "./auth.middleware.js";

const router = Router();

/**
 * GET /api/v1/me
 * Returns the user decoded from the verified Bearer token.
 * Useful as a quick check that JWT verification works.
 */
router.get("/", requireAuth, (req, res) => {
  res.status(200).json({
    success: true,
    data: req.user,
  });
});

router.get("/payments", requireAuth, PaymentController.getMyPayments);
router.get("/payments/:id", requireAuth, PaymentController.getMyPaymentById);

export default router;
