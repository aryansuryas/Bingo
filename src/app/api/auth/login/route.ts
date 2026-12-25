import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { loginSchema } from "@/lib/validation";
import {
  burnPasswordCheck,
  createSession,
  toPublicUser,
  verifyPassword,
} from "@/lib/server/auth";
import { clientKey, rateLimit } from "@/lib/server/rateLimit";
import { route, tooManyRequests, unauthorized, unprocessable } from "@/lib/server/http";

export const POST = route(async (req: Request) => {
  // Layer 1: per caller address (generous — shared Wi-Fi exists).
  const byIp = rateLimit(`login:ip:${clientKey(req)}`, 30, 60_000);
  if (!byIp.ok) throw tooManyRequests(byIp.retryAfterSec);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw unprocessable("Request body must be JSON", "bad_json");
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    throw unprocessable(parsed.error.issues[0]?.message ?? "Invalid details", "validation");
  }

  const { identifier, password } = parsed.data;

  // Layer 2: per account name (strict). A forged IP header cannot get around it.
  const byAccount = rateLimit(`login:id:${identifier.toLowerCase()}`, 8, 5 * 60_000);
  if (!byAccount.ok) throw tooManyRequests(byAccount.retryAfterSec);

  const rows = await db
    .select()
    .from(users)
    .where(
      sql`lower(${users.username}) = lower(${identifier}) OR lower(${users.email}) = lower(${identifier})`,
    )
    .limit(1);

  const user = rows[0];
  // Same message AND same timing for unknown user and wrong password.
  if (!user) {
    await burnPasswordCheck(password);
    throw unauthorized("Incorrect username or password");
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) throw unauthorized("Incorrect username or password");

  await createSession(user.id);
  return NextResponse.json({ user: toPublicUser(user) }, { status: 200 });
});
