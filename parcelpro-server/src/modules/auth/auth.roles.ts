import { createAccessControl } from "better-auth/plugins/access";

/**
 * Application roles.
 *
 * The project uses uppercase role names internally. The Better Auth admin
 * plugin matches role names exactly, so the same uppercase names are
 * registered below.
 */
export const ROLES = {
  ADMIN: "ADMIN",
  CUSTOMER: "CUSTOMER",
  OPERATOR: "OPERATOR",
} as const;

export type AppRole = (typeof ROLES)[keyof typeof ROLES];

const statement = {
  user: [
    "create",
    "list",
    "set-role",
    "ban",
    "impersonate",
    "impersonate-admins",
    "delete",
    "set-password",
    "set-email",
    "set-phone",
    "get",
    "update",
  ],
  session: ["list", "revoke", "delete"],
};

const ac = createAccessControl(statement);

/**
 * Permissions for each role.
 *
 * Only ADMIN has user-management permissions. CUSTOMER and OPERATOR can use
 * normal app features, but cannot call the Better Auth admin endpoints.
 */
export const appRoles = {
  ADMIN: ac.newRole({
    user: [
      "create",
      "list",
      "set-role",
      "ban",
      "impersonate",
      "delete",
      "set-password",
      "set-email",
      "set-phone",
      "get",
      "update",
    ],
    session: ["list", "revoke", "delete"],
  }),
  CUSTOMER: ac.newRole({
    user: [],
    session: [],
  }),
  OPERATOR: ac.newRole({
    user: [],
    session: [],
  }),
};
