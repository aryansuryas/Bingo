# Bingo (1-25)

#### Video Demo: <PASTE YOUR YOUTUBE URL HERE>

#### Description:

Bingo (1-25) is a web-based, turn-based Bingo game that I built as my CS50x final
project. Each player has a 5x5 board holding the numbers 1 to 25 in a random order.
Players take turns choosing a number. The number is marked on both boards, and every
completed row, column or diagonal earns one letter of the word B-I-N-G-O. The first
player to earn all five letters wins. I chose this version of Bingo instead of the
classic 75-ball game because the player's choices matter: swapping the random caller
for alternating picks turns luck into strategy, which makes it a good fit for a
computer opponent and a fair test of a game engine.

## Features

- Registration with full name, username, email, password, country and optional date
  of birth and avatar colour; every field is validated on the server and saved
- Compulsory login, server-side sessions in an HttpOnly cookie, logout
- Play against the computer on Easy, Medium or Hard
- The computer's board never reaches the browser until the game ends
- Letter tracker, full-bleed called-numbers board, call log and winner popup
- Complete game history and statistics (wins, losses, draws, win rate, best streak),
  shown on the dashboard, on the New game page and beside every game while you play
- Resume an unfinished game after a refresh; quitting asks for confirmation and is
  recorded as a loss
- 47 automated tests (rules engine, validation, rate limiter, HTTP guard and the real
  React game screen) plus a 57-check end-to-end API smoke test, including concurrent
  double-click scenarios

## How to play

1. Each player has a 5x5 board with the numbers 1 to 25, each exactly once.
2. Players take turns choosing a number that has not been called yet.
3. The chosen number is called for both players and marked on both boards.
4. A line is complete when all five of its cells are marked. There are 12 lines:
   5 rows, 5 columns and 2 diagonals.
5. Each completed line counts once: the first lights B, then I, N, G, O.
6. One number can complete two or more lines at once; each of them counts.
7. The first player to complete five lines, spelling BINGO, wins.
8. If both players reach five lines on the same call, the game is a draw.
9. A game ends as a win, a loss, a draw or abandoned (quitting = a loss).
10. Called numbers cannot be called again; the server rejects any attempt.

## Requirements

- Node.js 20 or newer
- npm 10 or newer
- PostgreSQL 14 or newer (the schema is pushed with Drizzle Kit)
- A modern browser

## Setup and run

```bash
git clone <repo-url> && cd bingo
cp .env.example .env            # set DATABASE_URL and SESSION_SECRET
npm install
npm run db:push                 # creates users, sessions, games, moves (+ indexes)
# (no terminal access to your database? paste db/supabase-setup.sql into the
#  Supabase SQL Editor instead: same tables, indexes and security lock)
npm run dev                     # http://localhost:3000
npm test                        # 47 tests: engine, validation, limiter, HTTP guard, UI
npm run lint && npm run typecheck
```

With a server running (use `TRUST_PROXY=true npm run dev` or `npm start`), in a second
terminal: `npm run smoke` runs 57 end-to-end API checks.

Create an account on `/register`, then choose a difficulty on `/play`.

In production: `npm run build && npm start`. One Node process serves both the API and the
built front end. Set `DATABASE_URL`, `SESSION_SECRET` (the app refuses to start in
production without it) and `TRUST_PROXY=true` in your host's environment, and run
`npm run db:push` once against the production database.

## Configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string used by the app and by `db:push` |
| `DATABASE_SSL` | `true` if your host needs TLS and the URL has no `?sslmode=require` |
| `SESSION_SECRET` | Long random string (16+ chars) that keys the session-token HMAC |
| `NODE_ENV` | `production` turns on Secure cookies |
| `TRUST_PROXY` | `true` behind a proxy/host that sets `X-Forwarded-For`; used by the rate limiter |
| `APP_ORIGIN` | Optional site URL(s) if your host rewrites the `Host` header |
| `PORT` | Port for the server (default 3000) |

Never commit `.env`. Ship `.env.example` and `src/db/schema.ts` so a reviewer can
create a fresh database.

## File guide

- `src/lib/engine.ts` — the pure Bingo rules: board generation, the 12 lines, line
  counting, move validation, and the win/draw decision. No I/O, no framework.
- `src/lib/ai.ts` — the computer player and its three difficulty levels.
- `src/lib/server/gameService.ts` — the referee. Validates a move, runs the
  computer's reply and saves the whole turn in one database transaction.
- `src/lib/server/auth.ts` — password hashing (bcrypt, 12 rounds), session creation
  and the cookie helpers.
- `src/lib/server/http.ts` — one error shape (`{ error: { code, message } }`) for
  every route, plus the route wrapper that catches unhandled errors.
- `src/lib/server/rateLimit.ts` — sliding-window limiter for register and login, per
  address and per account name.
- `src/lib/validation.ts` — Zod schemas shared by the client and the server.
- `src/app/api/**/route.ts` — the HTTP endpoints: auth, games, move, forfeit,
  history, current game and stats.
- `src/db/schema.ts` — the Drizzle tables: users, sessions, games, moves.
- `src/lib/*.test.ts`, `src/lib/server/*.test.ts` — engine, validation, rate-limit and
  HTTP-guard tests (vitest).
- `src/components/game/game-ui.test.tsx` — renders the real board, sealed card, result
  dialog and game screen in jsdom against a mocked API.
- `scripts/smoke.mjs` — 57 end-to-end checks against a running server.
- `src/app/page.tsx` — dashboard: greeting, stats ledger, resume banner, history.
- `src/app/game/[id]/page.tsx` — the game screen: boards, letters, called numbers,
  turn flow, sealed card, reveal and dialogs.
- `src/components/game/*` — `Board` (also exports `Cell`), `CalledStrip`, `ComputerCard`,
  `LetterTracker` and the result/quit dialogs; `src/components/RecentGames.tsx` is the
  history panel used beside the game.
- `src/app/rules/page.tsx`, `history`, `play`, `login`, `register` — the rest.

## Design decisions

- **The server is the referee.** The browser only ever sends a number. The server
  checks session, game state, turn and legality, applies the move, runs the
  computer's reply and returns the result. Editing client code cannot cheat.
- **Hidden information stays hidden.** The computer's board is stored on the server
  and is omitted from every response while the game is in progress. A CSS cover
  would be defeated by opening the Network tab, so the data itself is not sent; the
  reveal shows exactly which numbers were ticked.
- **The engine is pure.** Rules live in one file with no dependencies, so the tests
  exercise the real rules rather than a copy, and the same functions could back an
  online two-player mode later.
- **One locked transaction per turn.** The game row is locked (`SELECT … FOR UPDATE`),
  then the player move, computer move, line counts, status and the move log are written
  together. A crash cannot leave half a move saved, and a double click or two tabs cannot
  interleave two turns: the second request waits, then sees the updated game.
- **The database enforces the invariants, not just the code.** A partial unique index
  allows one unfinished game per player, `(game_id, move_no)` is unique, and usernames and
  emails are unique case-insensitively. Two requests racing each other get a clean 409.
- **PostgreSQL with Drizzle** rather than SQLite, because that is the database this
  deployment runs on; the schema is the same shape (users, games, moves) and the
  queries stay parameterised, with `user_id` on every game lookup so another
  player's game id simply returns 404.
- **Sessions in a database table, not JWT.** An HttpOnly, SameSite=Lax cookie with
  a random 32-byte token can be revoked by deleting a row, which a stateless token
  cannot do. State-changing requests that name a foreign `Origin` are refused.
- **Login is throttled per account as well as per address**, because a forged
  `X-Forwarded-For` header must not let anyone guess one password forever; an unknown
  username still runs a real bcrypt comparison so response time does not reveal who has
  an account.
- **Simultaneous five lines is a draw.** I debated letting the player who made the
  call win, but a draw is fairer to both players and is documented in the rules.
- **Hard difficulty reads the player's board.** Both cards are face-up in a physical
  game, so this is an openly stated design choice rather than a hidden one; Easy and
  Medium only use public information.
- **Difficulty is tuned by measurement, not by feel.** Because both players choose the
  numbers, a player who calls numbers at random loses to a computer that calls them on
  purpose. The first version beat a random-picking player 95% (Medium) and 99% (Hard) of
  the time. Easy now often plays a useless number, Medium slips on 6 calls in 10 and Hard
  on 1 in 10 (never when a winning call is available). The balance tests pin the results.
- **Marked cells use a tick and a strike-through, not just colour**, so the board is
  readable without colour vision, and every cell is a real `<button>` with a label.

## Testing

`npm test` (47 tests) covers board generation (200 seeded deals), all four line types,
the 12-line structure and the membership arithmetic (1x4 + 8x3 + 16x2 = 60), one call
that really completes two lines at once, winner and draw detection, illegal moves, letter
progress, the AI never repeating a number, and a seeded 400-game simulation in which
Hard beats Easy more than 60% of the time, plus a difficulty-balance suite that plays
thousands of seeded games and checks that nobody ever wins with fewer than five lines,
that a casual player beats Easy, that a thoughtful player beats Medium, and that Hard is
the toughest but still beatable. It also tests the registration rules (the 72-byte
bcrypt limit, the country list), the rate limiter, the
same-origin guard, and renders the real React screens: clicking a number, the sealed
computer card, the win / loss / draw / quit dialogs and error screens.

`npm run smoke` drives a real game over HTTP: registration, duplicate (also in a
different letter case) and weak-password rejection, login, the 401 on a
protected route, creating a game, playing it to the end, and every security rule — the
computer board absent while playing, a repeated or out-of-range number rejected with
422, a move on a finished game rejected with 409, another user's game id returning 404,
forfeit recording a loss and revealing the card, history filters, logout revoking the
session, the 429 login limit even with rotating addresses, a cross-site POST refused
with 403 and the security headers. It also fires simultaneous requests — three new-game
clicks, four moves at once, the same number twice, a double quit — and checks that the
game stays consistent. It reports 57 checks.

Security checks: passwords are bcrypt hashes (12 rounds) and only the HMAC of the
session token is stored, every game query is scoped to the logged-in user, the
computer board is absent while playing, login and registration are rate limited,
and wrong username and wrong password return the same message in the same time.

## Known limitations and future work

Online two-player rooms (Socket.IO), a leaderboard, dragging numbers into your own
board arrangement before the start, a classic 75-ball mode, achievements, themes and
a PWA manifest. The core is deliberately finished first: a smaller game that works
beats a bigger one that breaks.

## Credits and AI use

Rules researched from the 1–25 tick-on-both-boards variant of Bingo and the
Wikipedia overview of American and British versions. Documentation consulted:
react.dev, nextjs.org, drizzle.dev, zod.dev, expressjs.com and MDN. I used an AI
assistant to draft and debug this codebase; I wrote the README, chose the rules and
the design direction, and I can explain every file in this project.
