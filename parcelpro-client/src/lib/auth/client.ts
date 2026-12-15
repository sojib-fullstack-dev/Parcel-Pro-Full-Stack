import { createAuthClient } from "better-auth/react";
import {
  adminClient,
  inferAdditionalFields,
} from "better-auth/client/plugins";

import { adminClientRoles } from "@/lib/auth/admin-roles";

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const authClient = createAuthClient({
  baseURL: apiUrl,
  plugins: [
    adminClient({ roles: adminClientRoles }),
    // Extra user fields defined on the server. This keeps updateUser()
    // and the session type aware of `phone`.
    inferAdditionalFields({
      user: {
        phone: {
          type: "string",
          required: false,
          input: true,
        },
      },
    }),
  ],
  fetchOptions: {
    credentials: "include",
  },
});

