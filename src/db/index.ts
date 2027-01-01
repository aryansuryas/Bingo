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

// Supabase needs TLS. Its certificate is signed by Supabase's own authority, so
// the connection is encrypted but the certificate chain is not verified. An
// "sslmode" in the URL would override this setting, so it is removed.
function connection(url?: string) {
  if (!url || !URL.canParse(url)) return { connectionString: url };
  const parsed = new URL(url);
  const needsTls =
    /\.supabase\.(com|co)$/.test(parsed.hostname) || process.env.DATABASE_SSL === "true";
  if (!needsTls) return { connectionString: url };
  parsed.searchParams.delete("sslmode");
  return { connectionString: parsed.toString(), ssl: { rejectUnauthorized: false } };
}

export const pool =
  globalForDb.__bingoPgPool ??
  new Pool({
    ...connection(databaseUrl),
    // Vercel can run many copies of the app, so each one keeps few connections.
    max: process.env.VERCEL ? 3 : 10,
    idleTimeoutMillis: 5000,
    connectionTimeoutMillis: 10000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__bingoPgPool = pool;
}

export const db = drizzle(pool);
