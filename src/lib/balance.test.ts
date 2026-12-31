import { describe, expect, it } from "vitest";
import { aiPick, lineProgress } from "./ai";
import { evaluate, generateBoard, lineCount } from "./engine";

/**
 * Difficulty balance, measured by playing hundreds of seeded games. Seeded, so
 * every machine gets the same answer. "Casual" picks any open number at random;
 * "thoughtful" always calls the number that advances its own lines the most.
 * The human moves first, exactly as in the real game.
 */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const openNumbers = (called: number[]) =>
  Array.from({ length: 25 }, (_, k) => k + 1).filter((n) => !called.includes(n));

function play(style: "casual" | "thoughtful", level: "easy" | "medium" | "hard", games = 600) {
  let you = 0;
  let computer = 0;
  let draws = 0;
  let ruleBreaks = 0;

  for (let g = 0; g < games; g++) {
    const rand = seeded(9000 + g);
    const playerBoard = generateBoard(rand);
    const aiBoard = generateBoard(rand);
    const called: number[] = [];

    for (let turn = 0; turn < 25; turn++) {
      const open = openNumbers(called);
      const pick =
        style === "casual"
          ? open[Math.floor(rand() * open.length)]
          : open.reduce(
              (best, n) =>
                lineProgress(playerBoard, called, n) > lineProgress(playerBoard, called, best) ? n : best,
              open[0],
            );
      called.push(pick);
      let result = evaluate(playerBoard, aiBoard, called);
      if (result.status === "playing") {
        called.push(aiPick(aiBoard, playerBoard, called, level, rand));
        result = evaluate(playerBoard, aiBoard, called);
      }
      if (result.status !== "playing") {
        // The rule the whole game stands on: nobody wins with fewer than 5 lines.
        const most = Math.max(lineCount(playerBoard, called), lineCount(aiBoard, called));
        if (most < 5) ruleBreaks++;
        if (result.status === "draw") draws++;
        else if (result.winner === "player") you++;
        else computer++;
        break;
      }
    }
  }
  return { you: you / games, computer: computer / games, draws: draws / games, ruleBreaks };
}

describe("difficulty balance (seeded simulations)", () => {
  it("a win or draw is never declared with fewer than five lines", () => {
    for (const level of ["easy", "medium", "hard"] as const) {
      for (const style of ["casual", "thoughtful"] as const) {
        expect(play(style, level, 300).ruleBreaks).toBe(0);
      }
    }
  }, 60_000);

  it("Easy: a casual player clearly beats the computer", () => {
    const r = play("casual", "easy");
    expect(r.you).toBeGreaterThan(0.45);
    expect(r.computer).toBeLessThan(0.25);
    expect(play("thoughtful", "easy").you).toBeGreaterThan(0.9);
  }, 60_000);

  it("Medium: rewards a player who chooses numbers on purpose", () => {
    expect(play("thoughtful", "medium").you).toBeGreaterThan(0.65);
  }, 60_000);

  it("Hard: still the hardest, but a thoughtful player can win some", () => {
    const hard = play("thoughtful", "hard");
    const medium = play("thoughtful", "medium");
    expect(hard.you).toBeGreaterThan(0.15); // beatable
    expect(hard.you).toBeLessThan(0.45); // but the computer is ahead
    expect(hard.computer).toBeGreaterThan(hard.you);
    expect(hard.you).toBeLessThan(medium.you); // harder than Medium
    expect(play("casual", "hard").you).toBeLessThan(0.05);
  }, 60_000);
});
