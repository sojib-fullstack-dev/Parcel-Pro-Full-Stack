import express from "express";
import { BranchController } from "./branch.controller.js";
const router = express.Router();

router.get("/", BranchController.getAllBranches);
router.post("/", BranchController.createBranch);
router.get("/active", BranchController.getActiveBranches);
router.get("/:id", BranchController.getBranchById);
router.put("/:id", BranchController.updateBranch);
router.delete("/:id", BranchController.deleteBranch);

export const BranchRouter = router;
