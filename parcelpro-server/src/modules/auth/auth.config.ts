import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { admin } from "better-auth/plugins/admin";
import { jwt } from "better-auth/plugins";
import mongoose from "mongoose";
import env from "../../config/env.js";
import { JWT_AUDIENCE, JWT_ISSUER } from "../../config/jwt.js";
import { appRoles, ROLES } from "./auth.roles.js";

function createAuthInstance() {
  const db = mongoose.connection.db;

  if (!db) {
    throw new Error(
      "MongoDB must be connected before initializing Better Auth."
    );
  }

  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: [env.CLIENT_URL],
    database: mongodbAdapter(db),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      autoSignIn: true,
    },
    user: {
      additionalFields: {
        phone: {
          type: "string",
          required: false,
          input: true,
        },
        employeeId: {
          type: "string",
          required: false,
          input: false,
        },
        branchId: {
          type: "string",
          required: false,
          input: false,
        },
      },
    },
    plugins: [
      admin({
        defaultRole: ROLES.CUSTOMER,
        adminRoles: [ROLES.ADMIN],
        roles: appRoles,
      }),
      jwt({
        jwt: {
          issuer: JWT_ISSUER,
          audience: JWT_AUDIENCE,
          expirationTime: "15m",
          // Keep the token small and free of phone numbers.
          definePayload: ({ user }) => ({
            email: user.email,
            name: user.name,
            role: user.role ?? ROLES.CUSTOMER,
            branchId: user.branchId ?? null,
            employeeId: user.employeeId ?? null,
            banned: user.banned ?? false,
          }),
        },
      }),
    ],
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24, // refresh once per day
    },
  });
}

type AuthInstance = ReturnType<typeof createAuthInstance>;

let authInstance: AuthInstance | null = null;

export function initAuth(): AuthInstance {
  if (!authInstance) {
    authInstance = createAuthInstance();
  }
  return authInstance;
}

export function getAuth(): AuthInstance {
  if (!authInstance) {
    return initAuth();
  }
  return authInstance;
}

