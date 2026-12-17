import express from "express";

import { requireAuth, requireRole } from "../auth/auth.middleware.js";
import { BranchController } from "./branch.controller.js";

const router = express.Router();

router.get("/", BranchController.getAllBranches);
router.get("/active", BranchController.getActiveBranches);
router.get("/:id", BranchController.getBranchById);

// Branch writes are admin-only. Reads remain public for the branch locator
// and booking branch selector.
router.post(
  "/",
  requireAuth,
  requireRole("ADMIN"),
  BranchController.createBranch
);
router.put(
  "/:id",
  requireAuth,
  requireRole("ADMIN"),
  BranchController.updateBranch
);
router.delete(
  "/:id",
  requireAuth,
  requireRole("ADMIN"),
  BranchController.deleteBranch
);

export const BranchRouter = router;
