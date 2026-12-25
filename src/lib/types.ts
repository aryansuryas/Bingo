export type GameState = {
  id: number;
  difficulty: string;
  mode: string;
  status: string;
  winner: string | null;
  turn: string;
  called: number[];
  playerBoard: number[];
  aiBoard?: number[];
  playerLines: number;
  aiLines: number;
  letters: { player: string; ai: string };
  history: { moveNo: number; by: string; number: number }[];
  moveCount: number;
  createdAt: string;
  finishedAt: string | null;
  lastLines?: { player: number[]; ai: number[] };
  playerMove?: number | null;
  aiMove?: number | null;
};

export type Difficulty = "easy" | "medium" | "hard";

export const DIFFICULTIES: Record<
  Difficulty,
  { name: string; blurb: string; detail: string }
> = {
  easy: {
    name: "Easy",
    blurb: "The computer calls at random.",
    detail: "No plan, no threat. Learn the rules here.",
  },
  medium: {
    name: "Medium",
    blurb: "It always calls the number that advances its own lines most.",
    detail: "Plays the odds from public information only.",
  },
  hard: {
    name: "Hard",
    blurb: "It also refuses to hand you a line, and takes a winning call.",
    detail: "Reads your board too — both cards are face-up in a real game, so this is stated, not hidden.",
  },
};
