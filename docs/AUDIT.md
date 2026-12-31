# Audit of the Bingo (1–25) project

Everything below was found by reading every file, building the app, running it against a
real PostgreSQL 16 database and probing it. "Before" numbers are from the original zip.

## Baseline (original code)
- Typecheck clean, 16/16 unit tests, 37/37 smoke checks, production build OK.
- 5 lint warnings. Both hero images returned 404 (`public/` did not exist).

## Bugs found and fixed
| # | Problem | Evidence (before) | Fix |
|---|---------|-------------------|-----|
| 1 | Two quick moves corrupted a game | 4 simultaneous moves → `called` had 4 numbers but the log had duplicate move numbers (`1:player:1, 1:player:2, 1:player:3`) | Turn runs in one transaction that locks the game row; unique `(game_id, move_no)` |
| 2 | Two games in progress at once | 3 simultaneous "new game" → 201, 201, 409 | Partial unique index, clean 409 |
| 3 | Rate limit bypass | 12 logins in a row with rotating `X-Forwarded-For` all went through | Per-account limit; header trusted only with `TRUST_PROXY=true`; reads the proxy-appended entry |
| 4 | Rate limit returned 409 | status 409 | 429 + `Retry-After` |
| 5 | Account enumeration by timing | unknown user 5 ms vs real user 380 ms (the code comment claimed otherwise) | Real bcrypt compare for unknown users (431 ms vs 386 ms now) |
| 6 | Impossible birth date accepted | `9999-99-99` → 201 | Validated at first; the date-of-birth field was later removed entirely (not needed) |
| 7 | Quitting showed "The computer completed five lines" and stamped BINGO on the computer card | code review | Status line, dialog and stamp handle `abandoned` |
| 8 | Hero images 404 | `/images/*.jpg` missing | Two SVG illustrations in `public/images`, `next/image`, favicon added |
| 9 | Racing registrations could surface a 500 | check-then-insert | DB unique indexes (case-insensitive) + 409 on violation |
| 10 | Passwords over 72 bytes silently truncated by bcrypt | bcryptjs behaviour | Rejected with a message |
| 11 | Country not validated server-side | `min(2)` only | Must be in the list |
| 12 | Dev session secret used silently in production | fallback string | App refuses to start without a real secret in production |
| 13 | History filtered/paginated in JavaScript | loaded every game | SQL `count`, `limit`, `offset` |
| 14 | "Not your turn" was documented but never checked | `makeMove` | Checked inside the transaction |
| 15 | Error responses could leak internals | raw `error.message` on 500 | Generic message, details only in the server log |
| 16 | No CSRF guard on POST | — | Foreign `Origin` refused with 403 |
| 17 | Abandon was one click with no confirmation (dashboard + play page) | UI | Warning popup first |
| 18 | Refresh prompt "Leave site?" although state is saved on the server | UI | Removed |
| 19 | Any load failure said "belongs to another account" | UI | 404 vs network error told apart, with Try again |
| 20 | Finished game re-opened from History popped the result up again | UI | Only shown when the game ends while you play; "Show result" button added |
| 21 | History page / dashboard abandon had no error handling | unhandled rejections | Error banners, retry |
| 22 | Missing `.gitignore` (would commit `.env` and `node_modules`) | — | Added |
| 23 | Template leftovers: package name, unused `framer-motion`, `vitest` in dependencies, hard-coded DB URL in `drizzle.config.json` | — | Cleaned; `drizzle.config.ts` reads `.env` |
| 24 | Flawed tests: "two lines" test did not complete two lines; Hard-vs-Easy simulation unseeded (could fail randomly) | code review | Rewritten and seeded |
| 25 | Security headers missing, `X-Powered-By` exposed | — | Added in `next.config.ts` |
| 26 | "The computer always wins" | 9,000 simulated games: against a player who picks numbers at random, Medium won 95% and Hard 99%. The 5-line rule itself was never broken (0 violations) | Easy plays a useless number half the time; Medium slips on 6 calls in 10, Hard on 1 in 10 (never when a winning call exists). Measured result: casual player wins 57% on Easy; a thoughtful player wins 99% / 82% / 28% on Easy / Medium / Hard |
| 27 | Score "4–5" looked like a Bingo with 4 lines | UI | Result screen shows "Your lines 4 / 5" and "Computer lines 5 / 5"; header says "you 4 · computer 5" |
| 28 | New players got no hint that choosing numbers is the whole game; default level was Medium | UI | Strategy tip on the game screen and Rules page; default level is Easy |

## Requirement gaps closed
- "History of all games shown whenever he plays": history panel now on `/play` and beside every game.
- Sealed computer card shows "N / 25 marked", so the user sees the number was marked on it without exposing its arrangement.

## After
- Typecheck clean, lint clean (0 warnings), 47/47 tests (including seeded difficulty-balance simulations), 57/57 smoke checks, production build OK.
- Not testable in the sandbox: a real browser (download blocked). The React screens were rendered in jsdom instead.
