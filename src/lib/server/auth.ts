import { cookies } from "next/headers";
import { createHmac, randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt, lt } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users, type User } from "@/db/schema";
import { unauthorized } from "./http";

export const SESSION_COOKIE = "bingo.sid";
const SESSION_DAYS = 7;

/**
 * Session tokens are random 32-byte values. Only their HMAC is stored, so a
 * leaked database dump cannot be replayed as a live session.
 */
const sessionSecret = (): string => {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 16) return secret;
  // A guessable fallback in production would let anyone forge session hashes.
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be set to a random string of 16+ characters");
  }
  return "bingo-dev-session-secret";
};
const hashToken = (token: string) =>
  createHmac("sha256", sessionSecret()).update(token).digest("hex");

export const hashPassword = (plain: string) => bcrypt.hash(plain, 12);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

/**
 * Run a real bcrypt comparison against a throwaway hash. Called when the
 * username does not exist so "unknown user" and "wrong password" take the same
 * time and an attacker cannot tell which usernames are registered.
 */
let dummyHash: Promise<string> | null = null;
export async function burnPasswordCheck(plain: string): Promise<void> {
  dummyHash ??= bcrypt.hash("timing-equaliser-not-a-real-password", 12);
  await bcrypt.compare(plain, await dummyHash);
}

export type PublicUser = {
  id: number;
  fullName: string;
  username: string;
  email: string;
  country: string;
  dateOfBirth: string | null;
  avatarColor: string | null;
  createdAt: Date;
};

export const toPublicUser = (u: User): PublicUser => ({
  id: u.id,
  fullName: u.fullName,
  username: u.username,
  email: u.email,
  country: u.country,
  dateOfBirth: u.dateOfBirth,
  avatarColor: u.avatarColor,
  createdAt: u.createdAt,
});

export async function createSession(userId: number): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  // Housekeeping: expired sessions are useless, so drop them as people log in.
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({ token: hashToken(token), userId, expiresAt });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

/** The logged-in user for this request, or null. */
export async function getSessionUser(): Promise<User | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const rows = await db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.token, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);

  const row = rows[0];
  if (!row) return null;
  return row.user;
}

export async function requireUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) throw unauthorized();
  return user;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.token, hashToken(token)));
  }
  jar.delete(SESSION_COOKIE);
}
