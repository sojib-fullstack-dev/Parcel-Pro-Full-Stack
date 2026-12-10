import dotenv from "dotenv";

dotenv.config();

const port = Number(process.env.PORT) || 8000;

function getRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing required environment variable "${name}". Please add it to parcelpro-server/.env.`
    );
  }
  return value;
}

interface EnvConfig {
  PORT: number;
  NODE_ENV: string;
  DATABASE_URL: string;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  CLIENT_URL: string;
}

const env: EnvConfig = {
  PORT: port,
  NODE_ENV: process.env.NODE_ENV || "development",
  DATABASE_URL: getRequiredEnv("DATABASE_URL"),
  BETTER_AUTH_SECRET: getRequiredEnv("BETTER_AUTH_SECRET"),
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || `http://localhost:${port}`,
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:3000",
};

export default env;
