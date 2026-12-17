import { Router } from "express";

import { AdminRouter } from "../modules/admin/admin.route.js";
import { BranchRouter } from "../modules/branch/branch.route.js";
import { OperatorRouter } from "../modules/operator/operator.route.js";
import { ParcelRouter } from "../modules/parcel/parcel.route.js";
import { PaymentRouter } from "../modules/payment/payment.route.js";
import { TrackingRouter } from "../modules/tracking/tracking.route.js";
import MeRouter from "../modules/auth/me.route.js";

const router = Router();

// API responses include user-specific or fast-changing data; never let
// browsers or proxies reuse them from cache.
router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

const moduleRoutes = [
  {
    path: "/branches",
    route: BranchRouter,
  },
  {
    path: "/parcels",
    route: ParcelRouter,
  },
  {
    path: "/payments",
    route: PaymentRouter,
  },
  {
    path: "/public/tracking",
    route: TrackingRouter,
  },
  {
    path: "/me",
    route: MeRouter,
  },
  {
    path: "/admin",
    route: AdminRouter,
  },
  {
    path: "/operator",
    route: OperatorRouter,
  },
];
moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});
export default router;
