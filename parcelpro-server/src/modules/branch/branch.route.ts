
import  express from "express"
import { BranchController } from "./branch.controller";
const router = express.Router();

router.get('/', BranchController.getAllBranches);
router.post('/', BranchController.createBranch);
router.get('/:id', BranchController.getBranchById);


export const BranchRouter= router;