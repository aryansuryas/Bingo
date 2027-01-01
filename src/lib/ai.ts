import { LINES, lineCount } from "./engine";

export type Difficulty = "easy" | "medium" | "hard";

/**
 * How much would calling `n` help this board?
 * Lines that are nearly complete are worth much more than lines just started.
 */
export function lineProgress(board: number[], called: number[], n: number): number {
  const set = new Set(called);
  let score = 0;
  for (const line of LINES) {
    if (!line.some((i) => board[i] === n)) continue;
    const marked = line.filter((i) => set.has(board[i])).length;
    score += (marked + 1) ** 2;
    if (marked === 4) score += 50; // this call completes the line
  }
  return score;
}

/**
 * How often each level ignores its own plan and calls a random number instead,
 * like a person who is not concentrating. Measured over thousands of seeded
 * games (see engine.test.ts): without these slips Medium beat a casual player
 * 95% of the time and Hard 99%, which felt like "the computer always wins".
 * A free winning call is never thrown away.
 */
export const SLIP_RATE = { medium: 0.6, hard: 0.1 } as const;

/** Easy plays the number that helps it LEAST this often; otherwise a random one. */
export const EASY_CLUMSY_RATE = 0.5;

/**
 * easy   — half the time the number that helps it least, otherwise random.
 *          A casual player should win clearly more often than lose.
 * medium — sometimes (see SLIP_RATE) the number that advances its own lines
 *          the most (public info only), otherwise a random one.
 * hard   — medium without the slips (1 in 10) plus it refuses to hand you a
 *          line and takes a winning call. Hard reads the player's board; both
 *          boards are face-up in a real game, so this is a stated design
 *          choice, not a hidden one.
 */
export function aiPick(
  aiBoard: number[],
  playerBoard: number[],
  called: number[],
  level: Difficulty | string,
  rand: () => number = Math.random,
): number {
  const open = aiBoard.filter((n) => !called.includes(n));
  if (open.length === 0) throw new Error("No numbers left to call");
  if (level === "easy") {
    if (rand() < EASY_CLUMSY_RATE) {
      return open.reduce(
        (worst, n) =>
          lineProgress(aiBoard, called, n) < lineProgress(aiBoard, called, worst) ? n : worst,
        open[0],
      );
    }
    return open[Math.floor(rand() * open.length)];
  }

  // A slip: a random call instead of the plan, unless a winning call is on offer.
  const slip = level === "hard" ? SLIP_RATE.hard : SLIP_RATE.medium;
  if (rand() < slip) {
    const winning = open.find((n) => lineCount(aiBoard, [...called, n]) >= 5);
    return winning ?? open[Math.floor(rand() * open.length)];
  }

  let best = open[0];
  let bestScore = -Infinity;
  for (const n of open) {
    let score = lineProgress(aiBoard, called, n) + rand() * 0.5;
    if (level === "hard") {
      score -= 0.7 * lineProgress(playerBoard, called, n);
      const next = [...called, n];
      const mine = lineCount(aiBoard, next);
      const theirs = lineCount(playerBoard, next);
      if (mine >= 5 && theirs < 5) score += 1000;
      if (theirs >= 5 && mine < 5) score -= 1000;
    }
    if (score > bestScore) {
      bestScore = score;
      best = n;
    }
  }
  return best;
}
