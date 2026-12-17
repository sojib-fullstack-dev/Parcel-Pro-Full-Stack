import express from "express";

import { requireAuth, requireRole } from "../auth/auth.middleware.js";
import { AdminController } from "./admin.controller.js";

const router = express.Router();

// Every admin endpoint requires a verified Bearer token with the ADMIN role.
router.use(requireAuth, requireRole("ADMIN"));

router.get("/reports/overview", AdminController.getOverview);
router.get("/payments", AdminController.getPayments);
router.get("/parcels", AdminController.getParcels);

router.get("/operators", AdminController.getOperators);
router.post("/operators", AdminController.createOperator);
router.post("/operators/:id/deactivate", AdminController.deactivateOperator);
router.post("/operators/:id/reactivate", AdminController.reactivateOperator);
router.post("/operators/:id/reassign", AdminController.reassignOperator);

router.get("/users", AdminController.getUsers);
router.get("/users/:id", AdminController.getUser);
router.post("/users/:id/ban", AdminController.banUser);
router.post("/users/:id/unban", AdminController.unbanUser);
router.post("/users/:id/role", AdminController.changeUserRole);
router.post("/users/:id/revoke-sessions", AdminController.revokeUserSessions);

export const AdminRouter = router;
