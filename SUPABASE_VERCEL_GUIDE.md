# Connect Bingo to Supabase and deploy on Vercel

## How it connects

    Browser  ->  Vercel (Next.js pages + /api routes)  ->  Supabase (PostgreSQL)

- The browser only talks to your Vercel site. It never talks to Supabase.
- The API routes in `src/app/api` run on Vercel and read `DATABASE_URL`.
- `src/db/index.ts` opens the connection; Drizzle (`src/db/schema.ts`) runs the queries.
- You do **not** need `supabase-js`, the project URL or any API key.
- Login is the app's own, so players appear in the `users` table, not in Supabase Auth.

Example, one move: click a number -> `/api/games/[id]/move` -> session checked ->
game row locked and updated in Supabase -> new board sent back.

## 1. Supabase

1. Create a project at supabase.com. Region: **Mumbai (ap-south-1)**.
   Save the database password (letters and numbers only avoids URL problems).
2. Open **SQL Editor -> New query**, paste all of `db/supabase-setup.sql`, click **Run**.
   Run it once. If you already made the tables with an older version of this file,
   skip this, and run `db/remove-date-of-birth.sql` only if `users` has `date_of_birth`.
3. Click **Connect**, copy the **Transaction pooler** string (port 6543) and replace
   `[YOUR-PASSWORD]` with your password.

## 2. Test on your computer (optional, Node 20+)

    cp .env.example .env     # paste DATABASE_URL and SESSION_SECRET
    npm install
    npm run dev

Open http://localhost:3000/api/health. `{"ok":true}` means Supabase is connected.

## 3. Push to GitHub

Unzip, create an empty GitHub repo, then:

    git init
    git add .
    git commit -m "Bingo with Supabase"
    git branch -M main
    git remote add origin <your-repo-url>
    git push -u origin main

## 4. Deploy on Vercel

1. vercel.com -> **Add New -> Project** -> import the repo.
2. Add environment variables:

| Name | Value |
| --- | --- |
| `DATABASE_URL` | the pooler string from step 1 |
| `SESSION_SECRET` | output of `openssl rand -hex 32` |
| `TRUST_PROXY` | `true` |

3. Click **Deploy**, then open `https://<your-site>/api/health`.
4. Register, play a game, and check the rows in Supabase **Table Editor**.

If you change a variable later, redeploy so it takes effect.

## Managing data

Use **Table Editor** to view rows: `users`, `sessions`, `games`.
Deleting a user also deletes their sessions and games.
Keep Row Level Security **on**: it blocks Supabase's public API from these tables.

## Problems

| What you see | Likely cause |
| --- | --- |
| `/api/health` gives `ok: false` | wrong password or URL, or the project is paused |
| `relation "users" does not exist` | the SQL in step 1 was not run |
| `ENETUNREACH` or timeout | you used the direct connection; use the pooler |
| error about `SESSION_SECRET` | variable missing or shorter than 16 characters |

`vercel.json` runs the app in Mumbai (`bom1`). If your Supabase project is elsewhere,
change it to the closest Vercel region.

## What is saved

Results only for past games. No row per move. If your tables already exist, deploy first, then run `db/remove-moves.sql` once.
