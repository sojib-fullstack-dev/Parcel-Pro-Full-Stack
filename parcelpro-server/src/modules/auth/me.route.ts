import { Router } from "express";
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

export default router;
