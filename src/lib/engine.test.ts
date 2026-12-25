import { describe, expect, it } from "vitest";
import {
  LINES,
  evaluate,
  generateBoard,
  isValidBoard,
  lettersEarned,
  lineCount,
  lineMembership,
  newLineIndices,
  validateMove,
} from "./engine";
import { aiPick } from "./ai";

/** Deterministic RNG so board tests are reproducible. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const boardOf = (order: number[]) => order; // helper for readable fixtures

describe("board generation", () => {
  it("deals every number from 1 to 25 exactly once", () => {
    for (let i = 0; i < 200; i++) {
      const b = generateBoard(seeded(i + 1));
      expect(isValidBoard(b)).toBe(true);
      expect([...b].sort((a, z) => a - z)).toEqual(
        Array.from({ length: 25 }, (_, k) => k + 1),
      );
    }
  });
});

describe("the 12 lines", () => {
  it("has 12 lines of 5 indexes each", () => {
    expect(LINES).toHaveLength(12);
    for (const line of LINES) {
      expect(line).toHaveLength(5);
      expect(new Set(line).size).toBe(5);
    }
  });

  it("puts every cell in 2, 3 or 4 lines, summing to 60", () => {
    const membership = lineMembership();
    expect(membership[12]).toBe(4); // centre
    expect(membership.filter((m) => m === 3)).toHaveLength(8);
    expect(membership.filter((m) => m === 2)).toHaveLength(16);
    expect(membership.reduce((a, b) => a + b, 0)).toBe(60);
  });
});

describe("completing lines", () => {
  // Row 1 complete after 5 calls, diagonal incomplete by one.
  const board = boardOf([
    7, 12, 3, 20, 25,
    1, 18, 9, 14, 22,
    16, 5, 11, 2, 24,
    8, 21, 13, 19, 6,
    23, 10, 17, 4, 15,
  ]);

  it("counts a completed row as exactly one line", () => {
    expect(lineCount(board, [7, 12, 3, 20, 25])).toBe(1);
  });

  it("counts a completed column", () => {
    expect(lineCount(board, [7, 1, 16, 8, 23])).toBe(1);
  });

  it("counts the main diagonal", () => {
    expect(lineCount(board, [7, 18, 11, 19, 15])).toBe(1);
  });

  it("counts the anti diagonal", () => {
    expect(lineCount(board, [25, 14, 11, 21, 23])).toBe(1);
  });

  it("counts a single call that completes two lines as two", () => {
    // Natural order board: row 1 is 1-5, column B is 1, 6, 11, 16, 21.
    // They cross on the number 1, so calling 1 last closes BOTH lines at once.
    const natural = Array.from({ length: 25 }, (_, i) => i + 1);
    const before = [2, 3, 4, 5, 6, 11, 16, 21];
    expect(lineCount(natural, before)).toBe(0);
    expect(lineCount(natural, [...before, 1])).toBe(2);
    // Both new lines are reported: row 1 (index 0) and column B (index 5).
    expect(newLineIndices(natural, before, [...before, 1])).toEqual([0, 5]);
  });

  it("reports only the newly finished line, not ones already closed", () => {
    const before = [7, 12, 3, 20, 25, 1, 9, 14, 22]; // row 1 closed, row 2 needs 18
    expect(lineCount(board, before)).toBe(1);
    expect(lineCount(board, [...before, 18])).toBe(2);
    expect(newLineIndices(board, before, [...before, 18])).toEqual([1]);
  });
});

describe("evaluate", () => {
  it("does not declare a winner before five lines", () => {
    const p = generateBoard(seeded(3));
    const a = generateBoard(seeded(9));
    const called = p.slice(0, 5); // first five cells of p are row 1
    const result = evaluate(p, a, called);
    expect(result.p).toBeGreaterThanOrEqual(1);
    expect(result.status).toBe("playing");
  });

  it("declares a draw when both reach five on the same call", () => {
    const p = [
      1, 2, 3, 4, 5,
      6, 7, 8, 9, 10,
      11, 12, 13, 14, 15,
      16, 17, 18, 19, 20,
      21, 22, 23, 24, 25,
    ];
    const a = [
      1, 6, 11, 16, 21,
      2, 7, 12, 17, 22,
      3, 8, 13, 18, 23,
      4, 9, 14, 19, 24,
      5, 10, 15, 20, 25,
    ];
    // Player rows 1-5 all complete after 1..25; so do AI columns... build a real double:
    const called = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25];
    const result = evaluate(p, a, called);
    expect(result.p).toBe(12);
    expect(result.a).toBe(12);
    expect(result.status).toBe("draw");
    expect(result.winner).toBeNull();
  });

  it("gives the win to the player who reaches five first", () => {
    // Player card in natural order: after calling 1–21 it owns four rows,
    // the first column and the anti-diagonal — six lines, well past five.
    const player = [
      1, 2, 3, 4, 5,
      6, 7, 8, 9, 10,
      11, 12, 13, 14, 15,
      16, 17, 18, 19, 20,
      21, 22, 23, 24, 25,
    ];
    // The computer's card parks 22–25 on four cells that break eight of the
    // twelve lines, so it sits on four lines when the player crosses five.
    const ai = [
      23, 1, 2, 3, 24,
      4, 5, 6, 7, 8,
      9, 10, 22, 11, 12,
      13, 14, 15, 16, 17,
      25, 18, 19, 20, 21,
    ];
    const called = Array.from({ length: 21 }, (_, i) => i + 1);

    const result = evaluate(player, ai, called);
    expect(result.p).toBeGreaterThanOrEqual(5);
    expect(result.a).toBeLessThan(5);
    expect(result.status).toBe("finished");
    expect(result.winner).toBe("player");
  });

  it("lets the computer win when it crosses five first", () => {
    const player = [
      23, 1, 2, 3, 24,
      4, 5, 6, 7, 8,
      9, 10, 22, 11, 12,
      13, 14, 15, 16, 17,
      25, 18, 19, 20, 21,
    ];
    const ai = [
      1, 2, 3, 4, 5,
      6, 7, 8, 9, 10,
      11, 12, 13, 14, 15,
      16, 17, 18, 19, 20,
      21, 22, 23, 24, 25,
    ];
    const called = Array.from({ length: 21 }, (_, i) => i + 1);
    const result = evaluate(player, ai, called);
    expect(result.status).toBe("finished");
    expect(result.winner).toBe("ai");
  });
});

describe("move validation", () => {
  it("rejects out-of-range, repeated and non-integer numbers", () => {
    expect(validateMove([], 0)).toBeTruthy();
    expect(validateMove([], 26)).toBeTruthy();
    expect(validateMove([], 7.5)).toBeTruthy();
    expect(validateMove([], "7" as unknown as number)).toBeTruthy();
    expect(validateMove([7], 7)).toContain("already called");
    expect(validateMove([7], 8)).toBeNull();
  });
});

describe("letters", () => {
  it("earns B, then I, up to BINGO", () => {
    expect(lettersEarned(0)).toBe("");
    expect(lettersEarned(1)).toBe("B");
    expect(lettersEarned(3)).toBe("BIN");
    expect(lettersEarned(5)).toBe("BINGO");
    expect(lettersEarned(9)).toBe("BINGO");
  });
});

describe("computer player", () => {
  it("never repeats a number", () => {
    const aiBoard = generateBoard(seeded(11));
    const playerBoard = generateBoard(seeded(12));
    const rand = seeded(77);
    const called: number[] = [];

    for (let turn = 0; turn < 25; turn++) {
      const open = aiBoard.filter((n) => !called.includes(n));
      if (open.length === 0) break;

      const pick = aiPick(aiBoard, playerBoard, called, "hard", rand);
      expect(called).not.toContain(pick);
      expect(open).toContain(pick);
      expect(Number.isInteger(pick) && pick >= 1 && pick <= 25).toBe(true);
      called.push(pick);

      // The opponent also takes an uncalled number, as a real game would.
      const replyPool = playerBoard.filter((n) => !called.includes(n));
      if (replyPool.length > 0) {
        called.push(replyPool[Math.floor(rand() * replyPool.length)]);
      }
    }

    expect(new Set(called).size).toBe(called.length);
    expect(called.length).toBeGreaterThanOrEqual(25);
  });

  it("Hard beats Easy in well over 60% of 400 seeded games", () => {
    // Seeded, so this test gives the same answer on every machine and every run.
    // The two sides alternate who calls first, so neither gets a free advantage.
    const play = (seed: number, hardCallsFirst: boolean): "hard" | "easy" | "draw" => {
      const rand = seeded(seed);
      const hardBoard = generateBoard(rand);
      const easyBoard = generateBoard(rand);
      const called: number[] = [];
      let hardToCall = hardCallsFirst;
      for (let i = 0; i < 25; i++) {
        const n = hardToCall
          ? aiPick(hardBoard, easyBoard, called, "hard", rand)
          : aiPick(easyBoard, hardBoard, called, "easy", rand);
        called.push(n);
        const r = evaluate(hardBoard, easyBoard, called); // "player" side = hard
        if (r.status === "draw") return "draw";
        if (r.status === "finished") return r.winner === "player" ? "hard" : "easy";
        hardToCall = !hardToCall;
      }
      return "draw";
    };

    let hard = 0;
    const games = 400;
    for (let i = 0; i < games; i++) if (play(1000 + i, i % 2 === 0) === "hard") hard++;
    expect(hard / games).toBeGreaterThan(0.6);
  }, 30_000);
});
