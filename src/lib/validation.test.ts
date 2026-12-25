import { describe, expect, it } from "vitest";
import { isRealPastDate, loginSchema, moveSchema, registerSchema } from "./validation";

const good = {
  fullName: "Ada Lovelace",
  username: "ada_l",
  email: "Ada@Example.com",
  password: "correct-horse-battery",
  country: "United Kingdom",
};

describe("registration", () => {
  it("accepts a complete valid form and lower-cases the email", () => {
    const r = registerSchema.safeParse({ ...good, dateOfBirth: "1990-12-10", avatarColor: "#16324F" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBe("ada@example.com");
  });

  it("treats date of birth and avatar colour as optional", () => {
    expect(registerSchema.safeParse(good).success).toBe(true);
    expect(registerSchema.safeParse({ ...good, dateOfBirth: "" }).success).toBe(true);
  });

  it("rejects impossible, future and ancient dates of birth", () => {
    for (const dateOfBirth of ["9999-99-99", "2026-02-31", "2999-01-01", "1800-01-01", "10-12-1990"]) {
      expect(registerSchema.safeParse({ ...good, dateOfBirth }).success).toBe(false);
    }
  });

  it("checks real calendar dates", () => {
    expect(isRealPastDate("2000-02-29")).toBe(true); // leap year
    expect(isRealPastDate("2001-02-29")).toBe(false);
    expect(isRealPastDate("1999-13-01")).toBe(false);
  });

  it("enforces password length: at least 10, at most 72 bytes", () => {
    expect(registerSchema.safeParse({ ...good, password: "short" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...good, password: "a".repeat(72) }).success).toBe(true);
    expect(registerSchema.safeParse({ ...good, password: "a".repeat(73) }).success).toBe(false);
    // 40 emoji = 160 bytes: short in characters, too long for bcrypt in bytes.
    expect(registerSchema.safeParse({ ...good, password: "😀".repeat(40) }).success).toBe(false);
  });

  it("only accepts a country from the list, and a safe username", () => {
    expect(registerSchema.safeParse({ ...good, country: "Atlantis" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...good, username: "bad name!" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...good, username: "ab" }).success).toBe(false);
  });
});

describe("other schemas", () => {
  it("login needs both fields", () => {
    expect(loginSchema.safeParse({ identifier: "ada", password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ identifier: "", password: "x" }).success).toBe(false);
  });

  it("a move must be an integer from 1 to 25", () => {
    expect(moveSchema.safeParse({ number: 25 }).success).toBe(true);
    for (const number of [0, 26, 7.5, "7", null]) {
      expect(moveSchema.safeParse({ number }).success).toBe(false);
    }
  });
});
