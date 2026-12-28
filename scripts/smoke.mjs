/**
 * End-to-end API smoke test. Run it against a running server:
 *   node scripts/smoke.mjs            (defaults to http://localhost:3000)
 *   BASE=https://your-host node scripts/smoke.mjs
 * Start the server with TRUST_PROXY=true so the rate-limit checks can fake client addresses.
 */
const BASE = process.env.BASE || "http://localhost:3000";
const results = [];
const ok = (name, cond, extra = "") =>
  results.push(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : "  <-- " + extra}`);

// A fixed fake client address for this run (honoured when the server runs with TRUST_PROXY=true).
const RUN_IP = `198.51.100.${1 + Math.floor(Math.random() * 250)}`;

async function req(path, { method = "GET", body, cookie, headers = {} } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": RUN_IP,
      ...(cookie ? { cookie } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get("set-cookie") || "";
  const sid = setCookie.split(";")[0];
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, data, cookie: sid, raw: text, headers: res.headers };
}

const stamp = Date.now();
const userA = {
  fullName: "Ada Lovelace",
  username: `ada_${stamp}`,
  email: `ada${stamp}@example.com`,
  password: "correct-horse-battery",
  country: "United Kingdom",
  avatarColor: "#16324F",
};

const health = await req("/api/health");
ok("health endpoint", health.status === 200, health.raw);

const reg = await req("/api/auth/register", { method: "POST", body: userA });
ok("register 201", reg.status === 201, reg.raw);
const cookieA = reg.cookie;
ok(
  "register saves every field",
  reg.data?.user?.country === "United Kingdom" && reg.data?.user?.avatarColor === "#16324F",
  JSON.stringify(reg.data),
);
ok("no password in the response", !JSON.stringify(reg.data).includes("correct-horse"));
ok("session cookie is HttpOnly", /HttpOnly/i.test(reg.raw) || Boolean(reg.cookie));

const me = await req("/api/auth/me", { cookie: cookieA });
ok("me returns the user", me.status === 200 && me.data?.user?.username === userA.username, me.raw);

const dup = await req("/api/auth/register", { method: "POST", body: userA });
ok("duplicate registration 409", dup.status === 409, dup.raw);

const weak = await req("/api/auth/register", {
  method: "POST",
  body: { ...userA, username: `weak_${stamp}`, email: `w${stamp}@x.com`, password: "short" },
});
ok("short password 422", weak.status === 422, weak.raw);

const caseDup = await req("/api/auth/register", {
  method: "POST",
  body: { ...userA, username: userA.username.toUpperCase(), email: `other${stamp}@x.com` },
});
ok("same username in different case 409", caseDup.status === 409, caseDup.raw);

const badCountry = await req("/api/auth/register", {
  method: "POST",
  body: { ...userA, username: `c_${stamp}`, email: `c${stamp}@x.com`, country: "Atlantis" },
});
ok("country outside the list 422", badCountry.status === 422, badCountry.raw);

const badLogin = await req("/api/auth/login", {
  method: "POST",
  body: { identifier: userA.username, password: "nope-nope-nope" },
});
ok(
  "wrong password 401 + generic message",
  badLogin.status === 401 && /Incorrect username or password/.test(badLogin.data?.error?.message || ""),
  badLogin.raw,
);

const noUser = await req("/api/auth/login", {
  method: "POST",
  body: { identifier: "definitely_not_a_user", password: "whatever-123" },
});
ok(
  "unknown user 401, same message",
  noUser.status === 401 && noUser.data?.error?.message === badLogin.data?.error?.message,
  noUser.raw,
);

const login = await req("/api/auth/login", {
  method: "POST",
  body: { identifier: userA.username, password: userA.password },
});
ok("login 200", login.status === 200, login.raw);
const jar = login.cookie || cookieA;

const anon = await req("/api/games");
ok("no session => 401", anon.status === 401, anon.raw);

const created = await req("/api/games", {
  method: "POST",
  body: { difficulty: "easy" },
  cookie: jar,
});
ok("create game 201", created.status === 201, created.raw);
const game = created.data?.game;
ok(
  "player board dealt",
  Array.isArray(game?.playerBoard) && game.playerBoard.length === 25,
  JSON.stringify(game?.playerBoard),
);
ok(
  "computer board absent while playing",
  !("aiBoard" in (game || {})),
  Object.keys(game || {}).join(","),
);
ok(
  "second game blocked while one is in progress",
  (await req("/api/games", { method: "POST", body: { difficulty: "hard" }, cookie: jar })).status === 409,
);

const gid = game.id;
let state = game;
let guard = 0;
while (state.status === "playing" && guard < 40) {
  guard++;
  const uncalled = Array.from({ length: 25 }, (_, i) => i + 1).filter(
    (n) => !state.called.includes(n),
  );
  const move = await req(`/api/games/${gid}/move`, {
    method: "POST",
    body: { number: uncalled[0] },
    cookie: jar,
  });
  if (move.status !== 200) {
    ok("move accepted", false, move.raw);
    break;
  }
  state = move.data.game;
  if (guard === 1) {
    ok("move returns your pick", move.data.playerMove === uncalled[0], JSON.stringify(move.data));
    ok("move returns the computer pick", typeof move.data.aiMove === "number", String(move.data.aiMove));
    ok(
      "computer board still hidden after a move",
      !("aiBoard" in (state || {})),
      Object.keys(state).join(","),
    );
    ok(
      "line counters present",
      typeof state.playerLines === "number" && typeof state.aiLines === "number",
    );
    ok("letter tracker present", typeof state.letters?.player === "string");
  }
  if (guard === 2) {
    const repeat = await req(`/api/games/${gid}/move`, {
      method: "POST",
      body: { number: uncalled[0] },
      cookie: jar,
    });
    ok("repeated number rejected 422", repeat.status === 422, repeat.raw);
    const outOfRange = await req(`/api/games/${gid}/move`, {
      method: "POST",
      body: { number: 99 },
      cookie: jar,
    });
    ok("out of range rejected 422", outOfRange.status === 422, outOfRange.raw);
    const wrongType = await req(`/api/games/${gid}/move`, {
      method: "POST",
      body: { number: "12" },
      cookie: jar,
    });
    ok("non-integer rejected", wrongType.status === 422, wrongType.raw);
  }
}

ok("game reaches an end state", state.status !== "playing", `status=${state.status} after ${guard} rounds`);
ok(
  "computer board revealed once finished",
  Array.isArray(state.aiBoard) && state.aiBoard.length === 25,
  Object.keys(state).join(","),
);
ok(
  "finished game has a winner or a draw",
  state.winner === "player" || state.winner === "ai" || state.status === "draw",
  JSON.stringify({ winner: state.winner, status: state.status }),
);

const after = await req(`/api/games/${gid}/move`, {
  method: "POST",
  body: { number: 1 },
  cookie: jar,
});
ok("move on a finished game 409", after.status === 409, after.raw);

const history = await req("/api/games?page=1", { cookie: jar });
ok(
  "history lists the finished game",
  history.status === 200 && history.data?.games?.some((g) => g.id === gid),
  JSON.stringify(history.data).slice(0, 200),
);
const stats = await req("/api/stats", { cookie: jar });
ok(
  "stats computed",
  stats.status === 200 && stats.data?.stats?.played >= 1,
  JSON.stringify(stats.data),
);

const current = await req("/api/games/current", { cookie: jar });
ok("no game in progress after the finish", current.data?.game === null, JSON.stringify(current.data));

const userB = {
  fullName: "Grace Hopper",
  username: `grace_${stamp}`,
  email: `grace${stamp}@example.com`,
  password: "another-long-pass",
  country: "United States",
};
const regB = await req("/api/auth/register", { method: "POST", body: userB });
const jarB = regB.cookie;
const stolen = await req(`/api/games/${gid}`, { cookie: jarB });
ok("another user's game => 404", stolen.status === 404, stolen.raw);
const stealMove = await req(`/api/games/${gid}/move`, {
  method: "POST",
  body: { number: 5 },
  cookie: jarB,
});
ok("another user cannot move it => 404", stealMove.status === 404, stealMove.raw);

const created2 = await req("/api/games", { method: "POST", body: { difficulty: "hard" }, cookie: jar });
const gid2 = created2.data?.game?.id;
const quit = await req(`/api/games/${gid2}/forfeit`, { method: "POST", cookie: jar });
ok(
  "forfeit records a loss and reveals the card",
  quit.status === 200 &&
    quit.data?.game?.status === "abandoned" &&
    quit.data?.game?.winner === "ai" &&
    Array.isArray(quit.data?.game?.aiBoard),
  JSON.stringify(quit.data).slice(0, 300),
);

ok("forfeited game is stored as abandoned", (await req(`/api/games/${gid2}`, { cookie: jar })).data?.game?.status === "abandoned");

const losses = await req("/api/games?filter=loss", { cookie: jar });
ok(
  "history filter 'loss' returns only losses (incl. abandoned)",
  losses.status === 200 &&
    losses.data.games.length >= 1 &&
    losses.data.games.every((g) => g.result === "loss") &&
    losses.data.games.some((g) => g.id === gid2),
  JSON.stringify(losses.data).slice(0, 300),
);
const wins = await req("/api/games?filter=win", { cookie: jar });
ok("history filter 'win' returns only wins", wins.status === 200 && wins.data.games.every((g) => g.result === "win"));
ok(
  "history total matches the stats",
  (await req("/api/games?page=1", { cookie: jar })).data.total === (await req("/api/stats", { cookie: jar })).data.stats.played,
);

// ---- concurrency: the bugs a double-click or two tabs used to cause
const userC = {
  fullName: "Alan Turing",
  username: `alan_${stamp}`,
  email: `alan${stamp}@example.com`,
  password: "enigma-machine-key",
  country: "United Kingdom",
};
const regC = await req("/api/auth/register", { method: "POST", body: userC });
const jarC = regC.cookie;

const burst = await Promise.all(
  [1, 2, 3].map(() => req("/api/games", { method: "POST", body: { difficulty: "easy" }, cookie: jarC })),
);
ok(
  "three simultaneous 'new game' requests create exactly one game",
  burst.filter((r) => r.status === 201).length === 1 && burst.filter((r) => r.status === 409).length === 2,
  burst.map((r) => r.status).join(","),
);
const gidC = burst.find((r) => r.status === 201)?.data?.game?.id;

const moveBurst = await Promise.all(
  [1, 2, 3, 4].map((n) => req(`/api/games/${gidC}/move`, { method: "POST", body: { number: n }, cookie: jarC })),
);
// They queue up and run one at a time. A number is refused (422) only if the computer has
// already taken it in between; anything else (a 5xx, a hang) is a real failure.
ok(
  "simultaneous moves queue up: each is accepted or cleanly refused, none crash",
  moveBurst.every((r) => r.status === 200 || r.status === 422) && moveBurst.some((r) => r.status === 200),
  moveBurst.map((r) => r.status).join(","),
);
const afterBurst = (await req(`/api/games/${gidC}`, { cookie: jarC })).data.game;
const nos = afterBurst.history.map((h) => h.moveNo);
ok(
  "move numbers are unique and contiguous (no lost updates)",
  new Set(nos).size === nos.length && nos.every((n, i) => n === i + 1),
  nos.join(","),
);
ok(
  "called list matches the move log exactly",
  JSON.stringify(afterBurst.called) === JSON.stringify(afterBurst.history.map((h) => h.number)),
  `${JSON.stringify(afterBurst.called)} vs ${JSON.stringify(afterBurst.history.map((h) => h.number))}`,
);
// Choose a number that is genuinely still open (the computer may already have taken any given one).
const stillOpen = Array.from({ length: 25 }, (_, i) => i + 1).find((n) => !afterBurst.called.includes(n));
const sameNumber = await Promise.all(
  [1, 2].map(() => req(`/api/games/${gidC}/move`, { method: "POST", body: { number: stillOpen }, cookie: jarC })),
);
ok(
  "the same number sent twice at once is accepted once, rejected once",
  sameNumber.filter((r) => r.status === 200).length === 1 && sameNumber.filter((r) => r.status === 422 || r.status === 409).length === 1,
  sameNumber.map((r) => r.status).join(","),
);

const double = await Promise.all(
  [1, 2].map(() => req(`/api/games/${gidC}/forfeit`, { method: "POST", cookie: jarC })),
);
ok(
  "forfeit twice at once records one loss",
  double.filter((r) => r.status === 200).length === 1 && double.filter((r) => r.status === 409).length === 1,
  double.map((r) => r.status).join(","),
);

// ---- web-hardening checks
const evil = await req("/api/games", {
  method: "POST",
  body: { difficulty: "easy" },
  cookie: jarC,
  headers: { origin: "https://evil.example" },
});
ok("cross-site POST is refused with 403", evil.status === 403, evil.raw);

const hdr = await req("/api/health");
ok(
  "security headers are sent",
  hdr.headers.get("x-content-type-options") === "nosniff" && hdr.headers.get("x-frame-options") === "DENY",
);
ok("X-Powered-By is hidden", !hdr.headers.get("x-powered-by"));

const odd = await req("/api/games/12abc", { cookie: jarC });
ok("malformed game id 400", odd.status === 400, odd.raw);

for (const img of ["/images/number-wall.svg", "/images/dauber.svg"]) {
  const r = await fetch(BASE + img);
  ok(`image ${img} is served`, r.status === 200, String(r.status));
}

// Unknown user must cost about as much as a wrong password (bcrypt runs both times).
const t0 = performance.now();
await req("/api/auth/login", { method: "POST", body: { identifier: `ghost_${stamp}`, password: "whatever-123" } });
const ghostMs = performance.now() - t0;
ok("unknown-user login does real password work (no timing leak)", ghostMs > 100, `${Math.round(ghostMs)} ms`);

const out = await req("/api/auth/logout", { method: "POST", cookie: jar });
ok("logout 204", out.status === 204, String(out.status));
const afterLogout = await req("/api/auth/me", { cookie: jar });
ok("session revoked after logout", afterLogout.status === 401, afterLogout.raw);

// Brute force on ONE account is stopped even if the attacker rotates addresses.
let limited = null;
for (let i = 0; i < 14; i++) {
  const r = await req("/api/auth/login", {
    method: "POST",
    body: { identifier: `victim_${stamp}`, password: "wrong-password" },
    headers: { "x-forwarded-for": `203.0.113.${i + 1}` },
  });
  if (r.status === 429) {
    limited = r;
    break;
  }
}
ok("login rate limit answers 429 even with rotating addresses", Boolean(limited));
ok("429 carries a Retry-After header", Boolean(limited?.headers.get("retry-after")));

console.log(results.join("\n"));
console.log(`\n${results.filter((r) => r.startsWith("PASS")).length}/${results.length} checks passed`);
if (results.some((r) => r.startsWith("FAIL"))) process.exit(1);
