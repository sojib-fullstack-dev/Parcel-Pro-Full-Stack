/**
 * Role names stored by Better Auth. The app keeps uppercase role values
 * internally, while URLs use lowercase paths.
 */
export type AppRole = "ADMIN" | "CUSTOMER" | "OPERATOR";

export const ROLE_HOME: Record<AppRole, string> = {
  ADMIN: "/dashboard/admin",
  CUSTOMER: "/dashboard/customer",
  OPERATOR: "/dashboard/operator",
};

/**
 * Accepts a single role or a comma-separated role string and returns one of
 * our known roles. Unknown values return null.
 */
export function normalizeRole(role?: string | null): AppRole | null {
  if (!role) {
    return null;
  }

  const roles = role
    .split(",")
    .map((value) => value.trim().toUpperCase());

  if (roles.includes("ADMIN")) {
    return "ADMIN";
  }

  if (roles.includes("OPERATOR")) {
    return "OPERATOR";
  }

  if (roles.includes("CUSTOMER")) {
    return "CUSTOMER";
  }

  return null;
}

/**
 * Returns the dashboard URL for a role.
 * Unknown roles go to the login page instead of causing a redirect loop.
 */
export function dashboardPathForRole(role?: string | null): string {
  const normalizedRole = normalizeRole(role);

  return normalizedRole ? ROLE_HOME[normalizedRole] : "/login";
}

/**
 * Human-friendly label, for example "ADMIN" becomes "Admin".
 */
export function formatRole(role?: string | null): string {
  const normalizedRole = normalizeRole(role);

  if (!normalizedRole) {
    return "Customer";
  }

  return normalizedRole.charAt(0) + normalizedRole.slice(1).toLowerCase();
}
