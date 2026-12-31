import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

// `next build` imports every route to collect page data, often on a machine
// that has no database. Fail fast at runtime, but never break the build.
const isBuild = process.env.NEXT_PHASE === "phase-production-build";
if (!databaseUrl && !isBuild) {
  throw new Error("DATABASE_URL is required — copy .env.example to .env and fill it in");
}

const globalForDb = globalThis as typeof globalThis & {
  __bingoPgPool?: Pool;
};

export const pool =
  globalForDb.__bingoPgPool ??
  new Pool({
    connectionString: databaseUrl,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    keepAlive: true,
    // Hosted databases (Render, Heroku, …) often need TLS. Prefer
    // `?sslmode=require` in the URL; this switch is the fallback.
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__bingoPgPool = pool;
}

export const db = drizzle(pool);
