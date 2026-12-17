import { createAuthClient } from "better-auth/react";
import {
  adminClient,
  inferAdditionalFields,
} from "better-auth/client/plugins";

import { adminClientRoles } from "@/lib/auth/admin-roles";

// Auth requests must use the browser's own origin so Next.js can proxy them
// to the API server and store the session cookie on the client domain.
const baseURL =
  typeof window !== "undefined"
    ? window.location.origin
    : process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3000");

export const authClient = createAuthClient({
  baseURL,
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

