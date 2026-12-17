import mongoose, { Types } from "mongoose";

import { getAuth } from "../auth/auth.config.js";
import { ROLES } from "../auth/auth.roles.js";
import { Branch } from "../branch/branch.model.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9\s-]{6,20}$/;

interface HttpError extends Error {
  statusCode?: number;
}

const httpError = (message: string, statusCode: number): HttpError => {
  const error = new Error(message) as HttpError;
  error.statusCode = statusCode;
  return error;
};

const readString = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getUserCollection = () => {
  const db = mongoose.connection.db;

  if (!db) {
    throw httpError("Database is not connected.", 500);
  }

  return db.collection("user");
};

const userObjectId = (id: string): Types.ObjectId | null =>
  Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : null;

const findUserById = async (id: string) => {
  const users = getUserCollection();
  const objectId = userObjectId(id);

  return users.findOne(
    objectId ? { _id: { $in: [id, objectId] as never[] } } : { _id: id as never }
  );
};

const removeUserSessions = async (userId: string) => {
  const db = mongoose.connection.db;

  if (!db) {
    return;
  }

  const objectId = userObjectId(userId);
  const ids = objectId ? [userId, objectId] : [userId];

  await db
    .collection("session")
    .deleteMany({ userId: { $in: ids as never[] } });
};

export interface AdminOperatorDto {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  employeeId: string | null;
  branchId: string | null;
  branchName: string | null;
  branchActive: boolean | null;
  banned: boolean;
  banReason: string | null;
  createdAt?: Date;
}

const readBranchInfo = async (
  branchIds: string[]
): Promise<
  Map<string, { name: string; isActive: boolean }>
> => {
  const map = new Map<string, { name: string; isActive: boolean }>();
  const objectIds = [...new Set(branchIds.filter(Boolean))]
    .filter((id) => Types.ObjectId.isValid(id))
    .map((id) => new Types.ObjectId(id));

  if (objectIds.length === 0) {
    return map;
  }

  const branches = await Branch.find({ _id: { $in: objectIds } })
    .select({ name: 1, isActive: 1 })
    .lean();

  for (const branch of branches) {
    map.set(String(branch._id), {
      name: branch.name,
      isActive: branch.isActive !== false,
    });
  }

  return map;
};

const toOperatorDto = (
  user: Record<string, unknown>,
  branchMap: Map<string, { name: string; isActive: boolean }>
): AdminOperatorDto => {
  const branchId = typeof user.branchId === "string" ? user.branchId : null;
  const branch = branchId ? branchMap.get(branchId) : undefined;

  return {
    id: String(user._id),
    name: typeof user.name === "string" ? user.name : "",
    email: typeof user.email === "string" ? user.email : "",
    phone: typeof user.phone === "string" && user.phone ? user.phone : null,
    role: typeof user.role === "string" ? user.role : ROLES.OPERATOR,
    employeeId:
      typeof user.employeeId === "string" && user.employeeId
        ? user.employeeId
        : null,
    branchId,
    branchName: branch?.name ?? null,
    branchActive: branch ? branch.isActive : branchId ? false : null,
    banned: user.banned === true,
    banReason: typeof user.banReason === "string" ? user.banReason : null,
    createdAt:
      user.createdAt instanceof Date
        ? user.createdAt
        : typeof user.createdAt === "string"
          ? new Date(user.createdAt)
          : undefined,
  };
};

export const listOperators = async (): Promise<AdminOperatorDto[]> => {
  const users = getUserCollection();
  const operators = await users
    .find({ role: ROLES.OPERATOR })
    .sort({ createdAt: -1 })
    .toArray();

  const branchMap = await readBranchInfo(
    operators
      .map((operator) => operator.branchId)
      .filter((branchId): branchId is string => typeof branchId === "string")
  );

  return operators.map((operator) => toOperatorDto(operator, branchMap));
};

export const createOperator = async (
  payload: Record<string, unknown>
): Promise<AdminOperatorDto> => {
  const name = readString(payload.name);
  const email = readString(payload.email).toLowerCase();
  const phone = readString(payload.phone);
  const employeeId = readString(payload.employeeId);
  const branchId = readString(payload.branchId);
  const password = typeof payload.password === "string" ? payload.password : "";

  if (name.length < 2 || name.length > 100) {
    throw httpError("Enter the operator's full name (2–100 characters).", 400);
  }

  if (!EMAIL_PATTERN.test(email)) {
    throw httpError("Enter a valid email address.", 400);
  }

  if (phone && !PHONE_PATTERN.test(phone)) {
    throw httpError("Enter a valid phone number.", 400);
  }

  if (employeeId.length < 2 || employeeId.length > 40) {
    throw httpError("Enter an employee ID (2–40 characters).", 400);
  }

  if (!Types.ObjectId.isValid(branchId)) {
    throw httpError("Select an active branch for this operator.", 400);
  }

  if (password.length < 8 || password.length > 128) {
    throw httpError("Password must be between 8 and 128 characters.", 400);
  }

  const branch = await Branch.findById(branchId);

  if (!branch) {
    throw httpError("Selected branch does not exist.", 400);
  }

  if (branch.isActive === false) {
    throw httpError("Selected branch is inactive. Choose an active branch.", 400);
  }

  const users = getUserCollection();
  const existingEmail = await users.findOne({ email });

  if (existingEmail) {
    throw httpError("An account with this email already exists.", 409);
  }

  const existingEmployeeId = await users.findOne({
    employeeId: { $regex: new RegExp(`^${escapeRegex(employeeId)}$`, "i") },
  });

  if (existingEmployeeId) {
    throw httpError("An operator with this employee ID already exists.", 409);
  }

  let createdUser: Record<string, unknown> | null = null;

  try {
    const auth = getAuth();
    const result = await auth.api.createUser({
      body: {
        name,
        email,
        password,
        role: ROLES.OPERATOR,
        data: {
          phone: phone || undefined,
          employeeId,
          branchId,
        },
      },
    });

    createdUser = result.user as unknown as Record<string, unknown>;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not create the operator.";

    if (/already exists/i.test(message)) {
      throw httpError("An account with this email already exists.", 409);
    }

    if (/password|email/i.test(message)) {
      throw httpError(message, 400);
    }

    throw error;
  }

  if (!createdUser) {
    throw httpError("Could not create the operator account.", 500);
  }

  // Ensure the non-client-editable app fields are stored on the user even if
  // the auth library ignores `data` fields marked `input: false`.
  await users.updateOne(
    { email },
    { $set: { role: ROLES.OPERATOR, employeeId, branchId } }
  );

  const storedUser =
    (await users.findOne({ email })) ?? createdUser;

  const branchMap = await readBranchInfo([branchId]);
  const dto = toOperatorDto(storedUser, branchMap);

  // Never return credential material.
  return dto;
};

export const deactivateOperator = async (
  operatorId: string
): Promise<AdminOperatorDto> => {
  const operator = await findUserById(operatorId);

  if (!operator || operator.role !== ROLES.OPERATOR) {
    throw httpError("Operator not found.", 404);
  }

  const id = String(operator._id);

  if (operator.banned !== true) {
    await getUserCollection().updateOne(
      { _id: operator._id },
      {
        $set: {
          banned: true,
          banReason: "Deactivated by an administrator",
          banExpires: null,
          updatedAt: new Date(),
        },
      }
    );
    await removeUserSessions(id);
  }

  const updated = await findUserById(id);
  const branchMap = await readBranchInfo(
    typeof updated?.branchId === "string" ? [updated.branchId] : []
  );

  return toOperatorDto(updated ?? operator, branchMap);
};

export const reactivateOperator = async (
  operatorId: string
): Promise<AdminOperatorDto> => {
  const operator = await findUserById(operatorId);

  if (!operator || operator.role !== ROLES.OPERATOR) {
    throw httpError("Operator not found.", 404);
  }

  const branchId =
    typeof operator.branchId === "string" ? operator.branchId : "";

  if (!Types.ObjectId.isValid(branchId)) {
    throw httpError(
      "Assign this operator to an active branch before reactivating.",
      400
    );
  }

  const branch = await Branch.findById(branchId);

  if (!branch || branch.isActive === false) {
    throw httpError(
      "Assign this operator to an active branch before reactivating.",
      400
    );
  }

  await getUserCollection().updateOne(
    { _id: operator._id },
    {
      $set: {
        banned: false,
        banReason: null,
        banExpires: null,
        updatedAt: new Date(),
      },
    }
  );

  const updated = await findUserById(String(operator._id));
  const branchMap = await readBranchInfo([branchId]);

  return toOperatorDto(updated ?? operator, branchMap);
};

export const reassignOperator = async (
  operatorId: string,
  payload: Record<string, unknown>
): Promise<AdminOperatorDto> => {
  const operator = await findUserById(operatorId);

  if (!operator || operator.role !== ROLES.OPERATOR) {
    throw httpError("Operator not found.", 404);
  }

  const branchId = readString(payload.branchId);

  if (!Types.ObjectId.isValid(branchId)) {
    throw httpError("Select an active branch for this operator.", 400);
  }

  const branch = await Branch.findById(branchId);

  if (!branch) {
    throw httpError("Selected branch does not exist.", 400);
  }

  if (branch.isActive === false) {
    throw httpError("Selected branch is inactive. Choose an active branch.", 400);
  }

  const id = String(operator._id);

  if (operator.branchId !== branchId) {
    await getUserCollection().updateOne(
      { _id: operator._id },
      { $set: { branchId, updatedAt: new Date() } }
    );
    // Branch scope is carried in the JWT, so force a fresh sign-in.
    await removeUserSessions(id);
  }

  const updated = (await findUserById(id)) ?? operator;
  const branchMap = await readBranchInfo([branchId]);

  return toOperatorDto(updated, branchMap);
};

export const OperatorService = {
  listOperators,
  createOperator,
  deactivateOperator,
  reactivateOperator,
  reassignOperator,
};
