import { describe, expect, it } from "vitest";
import { loginSchema, moveSchema, registerSchema } from "./validation";

const good = {
  fullName: "Ada Lovelace",
  username: "ada_l",
  email: "Ada@Example.com",
  password: "correct-horse-battery",
  country: "United Kingdom",
};

describe("registration", () => {
  it("accepts a complete valid form and lower-cases the email", () => {
    const r = registerSchema.safeParse({ ...good, avatarColor: "#16324F" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBe("ada@example.com");
  });

  it("treats the avatar colour as optional", () => {
    expect(registerSchema.safeParse(good).success).toBe(true);
  });

  it("no longer collects a date of birth: a stray value is ignored, never stored", () => {
    const r = registerSchema.safeParse({ ...good, dateOfBirth: "1990-12-10" });
    expect(r.success).toBe(true);
    if (r.success) expect("dateOfBirth" in r.data).toBe(false);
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
