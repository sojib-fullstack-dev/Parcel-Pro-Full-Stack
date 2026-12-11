import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";

import { adminClientRoles } from "@/lib/auth/admin-roles";

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const authClient = createAuthClient({
  baseURL: apiUrl,
  plugins: [adminClient({ roles: adminClientRoles })],
  fetchOptions: {
    credentials: "include",
  },
});

