import { z } from "zod";

export const COUNTRIES = [
  "Argentina",
  "Australia",
  "Brazil",
  "Canada",
  "China",
  "Egypt",
  "France",
  "Germany",
  "Ghana",
  "India",
  "Indonesia",
  "Ireland",
  "Italy",
  "Japan",
  "Kenya",
  "Mexico",
  "Netherlands",
  "New Zealand",
  "Nigeria",
  "Norway",
  "Pakistan",
  "Philippines",
  "Poland",
  "Portugal",
  "South Africa",
  "South Korea",
  "Spain",
  "Sweden",
  "Switzerland",
  "Turkey",
  "United Kingdom",
  "United States",
  "Vietnam",
  "Other",
];

// bcrypt only reads the first 72 BYTES of a password; refuse longer ones
// instead of silently ignoring the tail.
const within72Bytes = (v: string) => new TextEncoder().encode(v).length <= 72;

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name (2–60 characters)").max(60, "Too long"),
  username: z
    .string()
    .regex(/^[A-Za-z0-9_]{3,20}$/, "3–20 letters, digits or underscore"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z
    .string()
    .min(10, "At least 10 characters")
    .refine(within72Bytes, "At most 72 characters"),
  country: z
    .string()
    .refine((v) => COUNTRIES.includes(v), "Choose your country from the list"),
  avatarColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #D33C1F")
    .optional(),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Enter your username or email"),
  password: z.string().min(1, "Enter your password"),
});

export const createGameSchema = z.object({
  difficulty: z.enum(["easy", "medium", "hard"], {
    message: "Choose easy, medium or hard",
  }),
});

export const moveSchema = z.object({
  number: z.number().int().min(1, "Number must be between 1 and 25").max(25, "Number must be between 1 and 25"),
});

export const historyQuerySchema = z.object({
  filter: z.enum(["all", "win", "loss", "draw"]).optional(),
  page: z.coerce.number().int().min(1).max(1000).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
