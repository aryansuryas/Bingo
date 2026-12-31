-- Bingo (1-25): one-time database setup for Supabase.
-- How to use: Supabase -> SQL Editor -> New query -> paste ALL of this -> Run.
-- Run it ONCE on an empty database. It is the same as `npm run db:push`, plus the
-- security lock (row level security) at the bottom.

CREATE TABLE "games" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"mode" text DEFAULT 'computer' NOT NULL,
	"difficulty" text DEFAULT 'medium' NOT NULL,
	"player_board" text NOT NULL,
	"ai_board" text NOT NULL,
	"called" text DEFAULT '[]' NOT NULL,
	"turn" text DEFAULT 'player' NOT NULL,
	"status" text DEFAULT 'playing' NOT NULL,
	"winner" text,
	"player_lines" integer DEFAULT 0 NOT NULL,
	"ai_lines" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);

CREATE TABLE "moves" (
	"id" serial PRIMARY KEY NOT NULL,
	"game_id" integer NOT NULL,
	"move_no" integer NOT NULL,
	"by_whom" text NOT NULL,
	"number" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"token" text NOT NULL,
	"user_id" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_token_unique" UNIQUE("token")
);

CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"full_name" text NOT NULL,
	"username" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"country" text NOT NULL,
	"avatar_color" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_username_unique" UNIQUE("username"),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);

ALTER TABLE "games" ADD CONSTRAINT "games_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "moves" ADD CONSTRAINT "moves_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
CREATE INDEX "idx_games_user" ON "games" USING btree ("user_id","created_at");
CREATE UNIQUE INDEX "uniq_games_one_playing_per_user" ON "games" USING btree ("user_id") WHERE "games"."status" = 'playing';
CREATE UNIQUE INDEX "uniq_moves_game_moveno" ON "moves" USING btree ("game_id","move_no");
CREATE INDEX "idx_sessions_user" ON "sessions" USING btree ("user_id");
CREATE UNIQUE INDEX "uniq_users_username_lower" ON "users" USING btree (lower("username"));
CREATE UNIQUE INDEX "uniq_users_email_lower" ON "users" USING btree (lower("email"));

-- Security lock: stops Supabase's public web API from reading these tables.
-- The app connects as the main "postgres" user, which is not affected.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE moves ENABLE ROW LEVEL SECURITY;
