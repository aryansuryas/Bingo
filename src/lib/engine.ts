/**
 * Pure Bingo (1-25) rules engine.
 *
 * No database, no HTTP, no side effects: every function takes its inputs and
 * returns a result, which is what makes the rules testable in isolation.
 */

export const WIN_LINES = 5;
export const LETTERS = "BINGO";
export const BOARD_SIZE = 25;

export type GameStatus = "playing" | "finished" | "draw" | "abandoned";
export type Side = "player" | "ai";

export function shuffle<T>(arr: readonly T[], rand: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A fresh board: every number from 1 to 25 exactly once, shuffled. */
export function generateBoard(rand: () => number = Math.random): number[] {
  return shuffle(
    Array.from({ length: BOARD_SIZE }, (_, i) => i + 1),
    rand,
  );
}

export function isValidBoard(board: unknown): board is number[] {
  return (
    Array.isArray(board) &&
    board.length === BOARD_SIZE &&
    new Set(board).size === BOARD_SIZE &&
    board.every((n) => Number.isInteger(n) && n >= 1 && n <= BOARD_SIZE)
  );
}

/** The 12 winning lines, as index lists into a flat 25-item board. */
export const LINES: number[][] = (() => {
  const idx = [0, 1, 2, 3, 4];
  return [
    ...idx.map((r) => idx.map((c) => r * 5 + c)), // 5 rows
    ...idx.map((c) => idx.map((r) => r * 5 + c)), // 5 columns
    idx.map((i) => i * 5 + i), // main diagonal
    idx.map((i) => i * 5 + (4 - i)), // anti diagonal
  ];
})();

export const LINE_NAMES: string[] = [
  "row 1",
  "row 2",
  "row 3",
  "row 4",
  "row 5",
  "column B",
  "column I",
  "column N",
  "column G",
  "column O",
  "diagonal",
  "anti-diagonal",
];

/** How many lines each cell belongs to: centre 4, eight diagonal cells 3, rest 2. */
export function lineMembership(): number[] {
  return Array.from({ length: BOARD_SIZE }, (_, cell) =>
    LINES.filter((line) => line.includes(cell)).length,
  );
}

export function completedLineIndices(board: number[], called: number[]): number[] {
  const mask = new Uint8Array(BOARD_SIZE + 1);
  for (let i = 0; i < called.length; i++) {
    const n = called[i];
    if (n >= 1 && n <= BOARD_SIZE) mask[n] = 1;
  }
  const out: number[] = [];
  for (let i = 0; i < LINES.length; i++) {
    const line = LINES[i];
    if (
      mask[board[line[0]]] &&
      mask[board[line[1]]] &&
      mask[board[line[2]]] &&
      mask[board[line[3]]] &&
      mask[board[line[4]]]
    ) {
      out.push(i);
    }
  }
  return out;
}

export function completedLines(board: number[], called: number[]): number[][] {
  return completedLineIndices(board, called).map((i) => LINES[i]);
}

export const lineCount = (board: number[], called: number[]): number =>
  completedLineIndices(board, called).length;

/** Lines completed by calls that happened after `prevCalled`. */
export function newLineIndices(
  board: number[],
  prevCalled: number[],
  nextCalled: number[],
): number[] {
  const before = new Set(completedLineIndices(board, prevCalled));
  return completedLineIndices(board, nextCalled).filter((i) => !before.has(i));
}

export const lettersEarned = (count: number): string =>
  LETTERS.slice(0, Math.min(Math.max(count, 0), WIN_LINES));

/** null means the move is legal. */
export function validateMove(called: number[], number: unknown): string | null {
  if (typeof number !== "number" || !Number.isInteger(number) || number < 1 || number > BOARD_SIZE) {
    return "Number must be a whole number between 1 and 25";
  }
  if (called.includes(number)) return "That number was already called";
  return null;
}

export interface Evaluation {
  status: "playing" | "finished" | "draw";
  winner: Side | null;
  p: number;
  a: number;
}

/**
 * The single source of truth for who won. Reaching five lines on the same
 * call for both players is a draw — the caller does not get a free win.
 */
export function evaluate(playerBoard: number[], aiBoard: number[], called: number[]): Evaluation {
  const p = lineCount(playerBoard, called);
  const a = lineCount(aiBoard, called);
  if (p >= WIN_LINES && a >= WIN_LINES) return { status: "draw", winner: null, p, a };
  if (p >= WIN_LINES) return { status: "finished", winner: "player", p, a };
  if (a >= WIN_LINES) return { status: "finished", winner: "ai", p, a };
  return { status: "playing", winner: null, p, a };
}
