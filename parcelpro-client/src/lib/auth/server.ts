import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  dashboardPathForRole,
  normalizeRole,
  type AppRole,
} from "@/lib/auth/roles";

const API_URL = (
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000"
).replace(/\/+$/, "");

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  branchId?: string | null;
  phone?: string | null;
  image?: string | null;
}

interface SessionPayload {
  user: SessionUser;
}

/**
 * Reads the Better Auth session on the Next.js server by forwarding the
 * browser's cookies to the Express API. React's cache keeps this to one
 * request per page render.
 */
export const getServerSession = cache(
  async (): Promise<SessionPayload | null> => {
    const cookie = (await headers()).get("cookie");

    if (!cookie) {
      return null;
    }

    try {
      const response = await fetch(`${API_URL}/api/auth/get-session`, {
        headers: { cookie },
        cache: "no-store",
      });

      if (!response.ok) {
        return null;
      }

      const data = (await response.json()) as SessionPayload | null;

      return data?.user ? data : null;
    } catch {
      return null;
    }
  }
);

/**
 * Requires a signed-in user. Unauthenticated visitors go to /login.
 */
export async function requireSession(): Promise<SessionPayload> {
  const session = await getServerSession();

  if (!session?.user) {
    redirect("/login");
  }

  return session;
}

/**
 * Requires a specific role. A signed-in user who opens another role's
 * dashboard is sent back to their own dashboard.
 */
export async function requireRole(role: AppRole): Promise<SessionUser> {
  const session = await requireSession();
  const actualRole = normalizeRole(session.user.role);

  if (actualRole !== role) {
    redirect(actualRole ? dashboardPathForRole(actualRole) : "/login");
  }

  return session.user;
}
