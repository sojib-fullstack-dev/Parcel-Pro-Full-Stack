import mongoose from "mongoose";
import { IBranch } from "./branch.interface.js";
import { Branch } from "./branch.model.js";

const notFoundError = (id: string) => {
  const error = new Error(`Branch Id ${id} not found`) as Error & {
    statusCode: number;
  };
  error.statusCode = 404;
  return error;
};

const ensureValidId = (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw notFoundError(id);
  }
};

const getAllBranches = async () => {
  const branches = await Branch.find();
  return branches;
};

const getActiveBranches = async () => {
  // Branches created before `isActive` existed have no field.
  // They are treated as active so existing data keeps working.
  const branches = await Branch.find({ isActive: { $ne: false } });
  return branches;
};

const createBranch = async (payload: IBranch) => {
  const existingBranch = await Branch.findOne({ branchCode: payload.branchCode });

  if (existingBranch) {
    const error = new Error(
      `Branch with code ${payload.branchCode} already exists`
    ) as Error & {
      statusCode: number;
    };
    error.statusCode = 409;
    throw error;
  }

  const branch = await Branch.create(payload);
  return branch;
};

const getBranchById = async (id: string) => {
  ensureValidId(id);

  const branch = await Branch.findById(id);

  if (!branch) {
    throw notFoundError(id);
  }

  return branch;
};

const updateBranch = async (id: string, payload: Partial<IBranch>) => {
  ensureValidId(id);

  if (payload.branchCode) {
    const existingBranch = await Branch.findOne({
      branchCode: payload.branchCode,
      _id: { $ne: id },
    });

    if (existingBranch) {
      const error = new Error(
        `Branch with code ${payload.branchCode} already exists`
      ) as Error & {
        statusCode: number;
      };
      error.statusCode = 409;
      throw error;
    }
  }

  const branch = await Branch.findByIdAndUpdate(id, payload, {
    returnDocument: "after",
    runValidators: true,
  });

  if (!branch) {
    throw notFoundError(id);
  }

  return branch;
};

const deleteBranch = async (id: string) => {
  ensureValidId(id);

  const branch = await Branch.findByIdAndDelete(id);

  if (!branch) {
    throw notFoundError(id);
  }

  return branch;
};

export const BranchService = {
  getAllBranches,
  getActiveBranches,
  createBranch,
  getBranchById,
  updateBranch,
  deleteBranch,
};
