import { LINES, lineCount } from "./engine";

export type Difficulty = "easy" | "medium" | "hard";

/**
 * How much would calling `n` help this board?
 * Lines that are nearly complete are worth much more than lines just started.
 */
function lineProgress(board: number[], called: number[], n: number): number {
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
 * easy   — random uncalled number, beatable by anyone.
 * medium — the number that advances its own lines the most (public info only).
 * hard   — medium plus it refuses to hand you a line and takes a winning call.
 *          Hard reads the player's board; both boards are face-up in a real
 *          game, so this is a stated design choice, not a hidden one.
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
  if (level === "easy") return open[Math.floor(rand() * open.length)];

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
