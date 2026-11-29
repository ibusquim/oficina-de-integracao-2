import "dotenv/config";

export function toBoolean(value, fallback = false) {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  return String(value).toLowerCase() === "true";
}

export function toOriginList(value) {
  return String(value ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const nodeEnv = process.env.NODE_ENV ?? "development";
const isTest = nodeEnv === "test";

export const config = {
  nodeEnv,
  isTest,
  port: Number(process.env.PORT ?? 3001),
  databaseUrl: isTest
    ? (process.env.DATABASE_URL_TEST ?? process.env.DATABASE_URL ?? "")
    : (process.env.DATABASE_URL ?? ""),
  authMode: process.env.AUTH_MODE ?? "firebase",
  allowDevAuth: toBoolean(process.env.ALLOW_DEV_AUTH, false),
  corsOrigins: toOriginList(
    process.env.CORS_ORIGIN ??
      [
        "http://127.0.0.1:5173",
        "http://localhost:5173",
        "http://127.0.0.1:4173",
        "http://localhost:4173",
        "http://127.0.0.1:4174",
        "http://localhost:4174"
      ].join(",")
  ),
  firebaseServiceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH ?? ""
};
