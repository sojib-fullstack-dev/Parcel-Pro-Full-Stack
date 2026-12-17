import {
  API_URL,
  type ApiErrorBody,
  getBearerToken,
  readApiError,
} from "@/lib/api-client";

export interface AdminUser {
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
  createdAt?: string;
}

export async function fetchAdminUsers(): Promise<AdminUser[]> {
  const token = await getBearerToken();
  const response = await fetch(`${API_URL}/api/v1/admin/users`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  const body = (await response.json().catch(() => null)) as
    | (ApiErrorBody & { data?: AdminUser[] })
    | null;

  if (!response.ok) {
    throw new Error(readApiError(body, "Could not load users."));
  }

  return Array.isArray(body?.data) ? body.data : [];
}

async function userActionRequest<T>(
  userId: string,
  action: string,
  payload?: Record<string, unknown>,
  fallbackMessage = "Could not update the user account."
): Promise<T> {
  const token = await getBearerToken();
  const response = await fetch(
    `${API_URL}/api/v1/admin/users/${userId}/${action}`,
    {
      method: "POST",
      headers: {
        ...(payload ? { "Content-Type": "application/json" } : {}),
        Authorization: `Bearer ${token}`,
      },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
    }
  );

  const body = (await response.json().catch(() => null)) as
    | (ApiErrorBody & { data?: T })
    | null;

  if (!response.ok || body?.data === undefined) {
    throw new Error(readApiError(body, fallbackMessage));
  }

  return body.data;
}

export function banAdminUser(
  userId: string,
  reason?: string
): Promise<AdminUser> {
  return userActionRequest<AdminUser>(
    userId,
    "ban",
    { reason: reason ?? "" },
    "Could not ban the user."
  );
}

export function unbanAdminUser(userId: string): Promise<AdminUser> {
  return userActionRequest<AdminUser>(
    userId,
    "unban",
    undefined,
    "Could not unban the user."
  );
}

export function changeAdminUserRole(
  userId: string,
  role: "CUSTOMER" | "ADMIN"
): Promise<AdminUser> {
  return userActionRequest<AdminUser>(
    userId,
    "role",
    { role },
    "Could not change the user role."
  );
}

export function revokeAdminUserSessions(
  userId: string
): Promise<{ userId: string; sessionsRevoked: number }> {
  return userActionRequest<{ userId: string; sessionsRevoked: number }>(
    userId,
    "revoke-sessions",
    undefined,
    "Could not revoke the user sessions."
  );
}
