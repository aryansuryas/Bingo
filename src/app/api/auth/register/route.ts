import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { registerSchema } from "@/lib/validation";
import { hashPassword, createSession, toPublicUser } from "@/lib/server/auth";
import { clientKey, rateLimit } from "@/lib/server/rateLimit";
import {
  conflict,
  isUniqueViolation,
  route,
  tooManyRequests,
  unprocessable,
} from "@/lib/server/http";

export const POST = route(async (req: Request) => {
  const limited = rateLimit(`register:${clientKey(req)}`, 10, 60_000);
  if (!limited.ok) throw tooManyRequests(limited.retryAfterSec);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw unprocessable("Request body must be JSON", "bad_json");
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw unprocessable(issue?.message ?? "Invalid registration details", "validation", {
      field: issue?.path.join("."),
    });
  }

  const input = parsed.data;

  const clash = await db
    .select({ username: users.username, email: users.email })
    .from(users)
    .where(
      sql`lower(${users.username}) = lower(${input.username}) OR lower(${users.email}) = lower(${input.email})`,
    )
    .limit(1);
  if (clash[0]) {
    const usernameTaken = clash[0].username.toLowerCase() === input.username.toLowerCase();
    throw conflict(
      usernameTaken ? "That username is already taken" : "That email is already registered",
      "duplicate",
      { field: usernameTaken ? "username" : "email" },
    );
  }

  const passwordHash = await hashPassword(input.password);

  let user;
  try {
    const inserted = await db
      .insert(users)
      .values({
        fullName: input.fullName,
        username: input.username,
        email: input.email,
        passwordHash,
        country: input.country,
        dateOfBirth: input.dateOfBirth || null,
        avatarColor: input.avatarColor || null,
      })
      .returning();
    user = inserted[0];
  } catch (error) {
    // Two people submitting the same name at the same instant: the unique
    // index decides, and the loser gets a clean 409 instead of a 500.
    if (isUniqueViolation(error)) {
      throw conflict("That username or email is already taken", "duplicate");
    }
    throw error;
  }

  await createSession(user.id);

  return NextResponse.json({ user: toPublicUser(user) }, { status: 201 });
});
