import { BOARD_SIZE, LINES, WIN_LINES } from "./engine";

export type Difficulty = "easy" | "medium" | "hard";

/** Precomputed lookup: for each cell index 0..24, which line indices (0..11) contain it. */
const CELL_LINES: number[][] = Array.from({ length: BOARD_SIZE }, (_, cell) => {
  const out: number[] = [];
  for (let l = 0; l < LINES.length; l++) {
    if (LINES[l].includes(cell)) out.push(l);
  }
  return out;
});

function buildMask(called: number[]): Uint8Array {
  const mask = new Uint8Array(BOARD_SIZE + 1);
  for (let i = 0; i < called.length; i++) {
    const n = called[i];
    if (n >= 1 && n <= BOARD_SIZE) mask[n] = 1;
  }
  return mask;
}

/** Count how many cells in each of the 12 lines are currently marked, plus total completed lines. */
function boardLineState(board: number[], mask: Uint8Array): { counts: Int8Array; total: number; pos: Int8Array } {
  const counts = new Int8Array(LINES.length);
  const pos = new Int8Array(BOARD_SIZE + 1);
  for (let i = 0; i < BOARD_SIZE; i++) {
    pos[board[i]] = i;
  }
  let total = 0;
  for (let l = 0; l < LINES.length; l++) {
    const line = LINES[l];
    let c = 0;
    for (let k = 0; k < 5; k++) {
      if (mask[board[line[k]]]) c++;
    }
    counts[l] = c;
    if (c === 5) total++;
  }
  return { counts, total, pos };
}

function fastLineProgress(pos: Int8Array, counts: Int8Array, n: number): number {
  const lines = CELL_LINES[pos[n]];
  let score = 0;
  for (let i = 0; i < lines.length; i++) {
    const marked = counts[lines[i]];
    score += (marked + 1) * (marked + 1);
    if (marked === 4) score += 50;
  }
  return score;
}

function linesAfterAdding(pos: Int8Array, counts: Int8Array, total: number, n: number): number {
  const lines = CELL_LINES[pos[n]];
  let nextTotal = total;
  for (let i = 0; i < lines.length; i++) {
    if (counts[lines[i]] === 4) nextTotal++;
  }
  return nextTotal;
}

/**
 * How much would calling `n` help this board?
 * Lines that are nearly complete are worth much more than lines just started.
 */
export function lineProgress(board: number[], called: number[], n: number): number {
  const mask = buildMask(called);
  let score = 0;
  for (let l = 0; l < LINES.length; l++) {
    const line = LINES[l];
    let contains = false;
    let marked = 0;
    for (let k = 0; k < 5; k++) {
      const val = board[line[k]];
      if (val === n) contains = true;
      if (mask[val]) marked++;
    }
    if (!contains) continue;
    score += (marked + 1) * (marked + 1);
    if (marked === 4) score += 50; // this call completes the line
  }
  return score;
}

/**
 * How often each level ignores its own plan and calls a random number instead,
 * like a person who is not concentrating. Measured over thousands of seeded
 * games (see balance.test.ts). A free winning call is never thrown away.
 */
export const SLIP_RATE = { medium: 0.6, hard: 0.1 } as const;

/** Easy plays the number that helps it LEAST this often; otherwise a random one. */
export const EASY_CLUMSY_RATE = 0.5;

/**
 * Fast zero-allocation-loop computer move selector.
 *
 * easy   — half the time the number that helps it least, otherwise random.
 * medium — sometimes (see SLIP_RATE) the number that advances its own lines
 *          the most (public info only), otherwise a random one.
 * hard   — medium without the slips (1 in 10) plus it refuses to hand you a
 *          line and takes a winning call.
 */
export function aiPick(
  aiBoard: number[],
  playerBoard: number[],
  called: number[],
  level: Difficulty | string,
  rand: () => number = Math.random,
): number {
  const mask = buildMask(called);
  const open: number[] = [];
  for (let i = 0; i < BOARD_SIZE; i++) {
    const n = aiBoard[i];
    if (!mask[n]) open.push(n);
  }
  if (open.length === 0) throw new Error("No numbers left to call");

  const ai = boardLineState(aiBoard, mask);

  if (level === "easy") {
    if (rand() < EASY_CLUMSY_RATE) {
      let worst = open[0];
      let worstScore = fastLineProgress(ai.pos, ai.counts, worst);
      for (let i = 1; i < open.length; i++) {
        const n = open[i];
        const s = fastLineProgress(ai.pos, ai.counts, n);
        if (s < worstScore) {
          worstScore = s;
          worst = n;
        }
      }
      return worst;
    }
    return open[Math.floor(rand() * open.length)];
  }

  // A slip: a random call instead of the plan, unless a winning call is on offer.
  const slip = level === "hard" ? SLIP_RATE.hard : SLIP_RATE.medium;
  if (rand() < slip) {
    for (let i = 0; i < open.length; i++) {
      const n = open[i];
      if (linesAfterAdding(ai.pos, ai.counts, ai.total, n) >= WIN_LINES) return n;
    }
    return open[Math.floor(rand() * open.length)];
  }

  const isHard = level === "hard";
  const player = isHard ? boardLineState(playerBoard, mask) : null;

  let best = open[0];
  let bestScore = -Infinity;
  for (let i = 0; i < open.length; i++) {
    const n = open[i];
    let score = fastLineProgress(ai.pos, ai.counts, n) + rand() * 0.5;
    if (isHard && player) {
      score -= 0.7 * fastLineProgress(player.pos, player.counts, n);
      const mine = linesAfterAdding(ai.pos, ai.counts, ai.total, n);
      const theirs = linesAfterAdding(player.pos, player.counts, player.total, n);
      if (mine >= WIN_LINES && theirs < WIN_LINES) score += 1000;
      if (theirs >= WIN_LINES && mine < WIN_LINES) score -= 1000;
    }
    if (score > bestScore) {
      bestScore = score;
      best = n;
    }
  }
  return best;
}
