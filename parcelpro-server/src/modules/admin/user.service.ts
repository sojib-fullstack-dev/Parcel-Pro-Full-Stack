import mongoose, { Types } from "mongoose";

import { ROLES } from "../auth/auth.roles.js";
import { Branch } from "../branch/branch.model.js";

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

const removeUserSessions = async (userId: string): Promise<number> => {
  const db = mongoose.connection.db;

  if (!db) {
    return 0;
  }

  const objectId = userObjectId(userId);
  const ids = objectId ? [userId, objectId] : [userId];
  const result = await db
    .collection("session")
    .deleteMany({ userId: { $in: ids as never[] } });

  return result.deletedCount ?? 0;
};

const countActiveAdmins = async (): Promise<number> => {
  return getUserCollection().countDocuments({
    role: ROLES.ADMIN,
    banned: { $ne: true },
  });
};

const readBranchNames = async (
  branchIds: Array<string | null>
): Promise<Map<string, string>> => {
  const map = new Map<string, string>();
  const objectIds = [
    ...new Set(
      branchIds.filter(
        (id): id is string => typeof id === "string" && Types.ObjectId.isValid(id)
      )
    ),
  ].map((id) => new Types.ObjectId(id));

  if (objectIds.length === 0) {
    return map;
  }

  const branches = await Branch.find({ _id: { $in: objectIds } })
    .select({ name: 1 })
    .lean();

  for (const branch of branches) {
    map.set(String(branch._id), branch.name);
  }

  return map;
};

export interface AdminUserDto {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  banned: boolean;
  banReason: string | null;
  employeeId: string | null;
  branchId: string | null;
  branchName: string | null;
  createdAt?: Date;
}

const toUserDto = (
  user: Record<string, unknown>,
  branchNames: Map<string, string>
): AdminUserDto => {
  const branchId = typeof user.branchId === "string" ? user.branchId : null;

  return {
    id: String(user._id),
    name: typeof user.name === "string" ? user.name : "",
    email: typeof user.email === "string" ? user.email : "",
    phone: typeof user.phone === "string" && user.phone ? user.phone : null,
    role:
      typeof user.role === "string" && user.role
        ? user.role
        : ROLES.CUSTOMER,
    banned: user.banned === true,
    banReason: typeof user.banReason === "string" ? user.banReason : null,
    employeeId:
      typeof user.employeeId === "string" && user.employeeId
        ? user.employeeId
        : null,
    branchId,
    branchName: branchId ? branchNames.get(branchId) ?? null : null,
    createdAt:
      user.createdAt instanceof Date
        ? user.createdAt
        : typeof user.createdAt === "string"
          ? new Date(user.createdAt)
          : undefined,
  };
};

const loadUserDto = async (user: Record<string, unknown>): Promise<AdminUserDto> => {
  const branchNames = await readBranchNames([
    typeof user.branchId === "string" ? user.branchId : null,
  ]);

  return toUserDto(user, branchNames);
};

export const listUsers = async (): Promise<AdminUserDto[]> => {
  const users = await getUserCollection()
    .find({})
    .sort({ createdAt: -1 })
    .limit(500)
    .toArray();

  const branchNames = await readBranchNames(
    users.map((user) => (typeof user.branchId === "string" ? user.branchId : null))
  );

  return users.map((user) => toUserDto(user, branchNames));
};

export const getUser = async (userId: string): Promise<AdminUserDto> => {
  const user = await findUserById(userId);

  if (!user) {
    throw httpError("User not found.", 404);
  }

  return loadUserDto(user);
};

export const banUser = async (
  userId: string,
  actorId: string,
  payload: Record<string, unknown>
): Promise<AdminUserDto> => {
  const user = await findUserById(userId);

  if (!user) {
    throw httpError("User not found.", 404);
  }

  const id = String(user._id);

  if (id === actorId) {
    throw httpError("You cannot ban your own account.", 400);
  }

  const reason = readString(payload.reason);

  if (reason.length > 300) {
    throw httpError("Ban reason must be 300 characters or fewer.", 400);
  }

  if (user.banned !== true) {
    if (user.role === ROLES.ADMIN) {
      const activeAdmins = await countActiveAdmins();

      if (activeAdmins <= 1) {
        throw httpError(
          "Cannot ban the last active admin account.",
          409
        );
      }
    }

    await getUserCollection().updateOne(
      { _id: user._id },
      {
        $set: {
          banned: true,
          banReason: reason || "Banned by an administrator",
          banExpires: null,
          updatedAt: new Date(),
        },
      }
    );
    await removeUserSessions(id);
  }

  const updated = (await findUserById(id)) ?? user;
  return loadUserDto(updated);
};

export const unbanUser = async (userId: string): Promise<AdminUserDto> => {
  const user = await findUserById(userId);

  if (!user) {
    throw httpError("User not found.", 404);
  }

  await getUserCollection().updateOne(
    { _id: user._id },
    {
      $set: {
        banned: false,
        banReason: null,
        banExpires: null,
        updatedAt: new Date(),
      },
    }
  );

  const updated = (await findUserById(String(user._id))) ?? user;
  return loadUserDto(updated);
};

export const changeUserRole = async (
  userId: string,
  actorId: string,
  payload: Record<string, unknown>
): Promise<AdminUserDto> => {
  const user = await findUserById(userId);

  if (!user) {
    throw httpError("User not found.", 404);
  }

  const nextRole = readString(payload.role).toUpperCase();

  if (nextRole === ROLES.OPERATOR) {
    throw httpError(
      "Use Manage operators to create or manage OPERATOR accounts.",
      400
    );
  }

  if (nextRole !== ROLES.CUSTOMER && nextRole !== ROLES.ADMIN) {
    throw httpError("Choose a valid role: CUSTOMER or ADMIN.", 400);
  }

  const id = String(user._id);
  const currentRole =
    typeof user.role === "string" && user.role ? user.role : ROLES.CUSTOMER;

  if (currentRole === nextRole) {
    return loadUserDto(user);
  }

  if (id === actorId) {
    throw httpError("You cannot change your own role.", 400);
  }

  if (
    currentRole === ROLES.ADMIN &&
    user.banned !== true &&
    nextRole !== ROLES.ADMIN
  ) {
    const activeAdmins = await countActiveAdmins();

    if (activeAdmins <= 1) {
      throw httpError(
        "Cannot demote the last active admin account.",
        409
      );
    }
  }

  await getUserCollection().updateOne(
    { _id: user._id },
    {
      $set: { role: nextRole, updatedAt: new Date() },
      $unset: { branchId: "", employeeId: "" },
    }
 );
  await removeUserSessions(id);

  const updated = (await findUserById(id)) ?? {
    ...user,
    role: nextRole,
    branchId: undefined,
    employeeId: undefined,
  };

  return loadUserDto(updated);
};

export const revokeUserSessions = async (
  userId: string
): Promise<{ userId: string; sessionsRevoked: number }> => {
  const user = await findUserById(userId);

  if (!user) {
    throw httpError("User not found.", 404);
  }

  const sessionsRevoked = await removeUserSessions(String(user._id));

  return { userId: String(user._id), sessionsRevoked };
};

export const UserService = {
  listUsers,
  getUser,
  banUser,
  unbanUser,
  changeUserRole,
  revokeUserSessions,
};
