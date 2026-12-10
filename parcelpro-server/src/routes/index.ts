
import { Router } from 'express';
import { BranchRouter } from '../modules/branch/branch.route.js';

const router = Router();
const moduleRoutes = [
  {
    path: '/branches',
    route: BranchRouter,
  },
];
moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});
export default router;