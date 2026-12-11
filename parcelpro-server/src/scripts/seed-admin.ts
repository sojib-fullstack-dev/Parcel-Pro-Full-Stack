import mongoose from "mongoose";

import connectDB from "../config/db.js";
import { getAuth } from "../modules/auth/auth.config.js";
import { ROLES } from "../modules/auth/auth.roles.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(
      `Missing ${name}. Add it to parcelpro-server/.env before running seed:admin.`
    );
  }

  return value;
}

async function main(): Promise<void> {
  const name = requiredEnv("ADMIN_NAME");
  const email = requiredEnv("ADMIN_EMAIL").toLowerCase();
  const password = requiredEnv("ADMIN_PASSWORD");

  if (name.length < 2) {
    throw new Error("ADMIN_NAME must be at least 2 characters.");
  }

  if (!EMAIL_PATTERN.test(email)) {
    throw new Error("ADMIN_EMAIL must be a valid email address.");
  }

  if (password.length < 8) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters.");
  }

  await connectDB();

  const auth = getAuth();
  const db = mongoose.connection.db;

  if (!db) {
    throw new Error("MongoDB connection is not ready.");
  }

  const users = db.collection("user");
  const existingUser = await users.findOne({ email });

  if (!existingUser) {
    // Better Auth creates the user and hashes the password securely.
    const result = await auth.api.signUpEmail({
      body: { name, email, password },
    });

    console.log(`Created account ${result.user.id}.`);
  }

  await users.updateOne(
    { email },
    {
      $set: {
        role: ROLES.ADMIN,
        banned: false,
        banReason: null,
        banExpires: null,
        updatedAt: new Date(),
      },
    }
  );

  const admin = await users.findOne({ email });

  if (!admin) {
    throw new Error("Could not promote the admin account.");
  }

  console.log(`Admin ready: ${email} (role: ${admin.role})`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => undefined);
  });
