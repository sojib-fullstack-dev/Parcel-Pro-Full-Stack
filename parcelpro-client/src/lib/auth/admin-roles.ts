import { createAccessControl } from "better-auth/plugins/access";

/**
 * Client-side role definitions for type inference and permission helpers.
 * The server is still the authority; these mirror the server roles.
 */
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

export const adminClientRoles = {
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
