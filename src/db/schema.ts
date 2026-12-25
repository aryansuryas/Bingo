import {
  pgTable,
  serial,
  text,
  integer,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    fullName: text("full_name").notNull(),
    username: text("username").notNull().unique(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    country: text("country").notNull(),
    dateOfBirth: text("date_of_birth"),
    avatarColor: text("avatar_color"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    // "Ada" and "ada" are the same person: enforce it in the database, not just in code.
    uniqueIndex("uniq_users_username_lower").on(sql`lower(${t.username})`),
    uniqueIndex("uniq_users_email_lower").on(sql`lower(${t.email})`),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: serial("id").primaryKey(),
    token: text("token").notNull().unique(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("idx_sessions_user").on(t.userId)],
);

export const games = pgTable(
  "games",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    mode: text("mode").notNull().default("computer"),
    difficulty: text("difficulty").notNull().default("medium"),
    // JSON arrays of 25 numbers. ai_board is never sent to the browser until
    // the game is finished — hiding it in CSS would leak it in the Network tab.
    playerBoard: text("player_board").notNull(),
    aiBoard: text("ai_board").notNull(),
    called: text("called").notNull().default("[]"),
    turn: text("turn").notNull().default("player"),
    status: text("status").notNull().default("playing"),
    winner: text("winner"),
    playerLines: integer("player_lines").notNull().default(0),
    aiLines: integer("ai_lines").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [
    index("idx_games_user").on(t.userId, t.createdAt),
    // At most ONE unfinished game per player, guaranteed by the database even
    // when two requests arrive at the same instant.
    uniqueIndex("uniq_games_one_playing_per_user")
      .on(t.userId)
      .where(sql`${t.status} = 'playing'`),
  ],
);

export const moves = pgTable(
  "moves",
  {
    id: serial("id").primaryKey(),
    gameId: integer("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    moveNo: integer("move_no").notNull(),
    byWhom: text("by_whom").notNull(),
    number: integer("number").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  // A move number can exist only once per game.
  (t) => [uniqueIndex("uniq_moves_game_moveno").on(t.gameId, t.moveNo)],
);

export type User = typeof users.$inferSelect;
export type Game = typeof games.$inferSelect;
export type Move = typeof moves.$inferSelect;
