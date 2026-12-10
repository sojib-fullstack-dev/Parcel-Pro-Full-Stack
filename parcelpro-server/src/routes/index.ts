
import { Router } from 'express';
import { BranchRouter } from '../modules/branch/branch.route.js';
import MeRouter from '../modules/auth/me.route.js';

const router = Router();
const moduleRoutes = [
  {
    path: '/branches',
    route: BranchRouter,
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