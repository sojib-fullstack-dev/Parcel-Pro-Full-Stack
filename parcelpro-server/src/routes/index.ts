
import { Router } from 'express';
import { BranchRouter } from '../modules/branch/branch.route.js';
import { ParcelRouter } from '../modules/parcel/parcel.route.js';
import { PaymentRouter } from '../modules/payment/payment.route.js';
import MeRouter from '../modules/auth/me.route.js';

const router = Router();
const moduleRoutes = [
  {
    path: '/branches',
    route: BranchRouter,
  },
  {
    path: '/parcels',
    route: ParcelRouter,
  },
  {
    path: '/payments',
    route: PaymentRouter,
  },
  {
    path: '/me',
    route: MeRouter,
  },
];
moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});
export default router;