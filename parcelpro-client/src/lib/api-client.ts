export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface ApiErrorBody {
  message?: string;
  error?: {
    message?: string;
  };
}

export function readApiError(
  body: ApiErrorBody | null,
  fallback: string
): string {
  return body?.message || body?.error?.message || fallback;
}

/**
 * The API expects a Bearer JWT. Better Auth creates one from the current
 * session cookie, so the browser does not store a token itself.
 */
export async function getBearerToken(): Promise<string> {
  const response = await fetch(`${API_URL}/api/auth/token`, {
    credentials: "include",
    cache: "no-store",
  });

  const body = (await response.json().catch(() => null)) as {
    token?: string;
  } | null;

  if (!response.ok || !body?.token) {
    throw new Error(
      "Your session could not be verified. Please sign in again."
    );
  }

  return body.token;
}
