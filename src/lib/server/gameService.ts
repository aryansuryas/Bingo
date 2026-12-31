import { and, desc, eq, isNull, ne, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { games, moves, type Game } from "@/db/schema";
import {
  evaluate,
  generateBoard,
  isValidBoard,
  lettersEarned,
  newLineIndices,
  validateMove,
} from "@/lib/engine";
import { aiPick, type Difficulty } from "@/lib/ai";
import { ApiError, conflict, isUniqueViolation, notFound, unprocessable } from "./http";

const parseJson = <T>(raw: string, fallback: T): T => {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

export interface PublicGame {
  id: number;
  difficulty: string;
  mode: string;
  status: string;
  winner: string | null;
  turn: string;
  called: number[];
  playerBoard: number[];
  playerLines: number;
  aiLines: number;
  letters: { player: string; ai: string };
  createdAt: Date | string;
  finishedAt: Date | string | null;
  moveCount: number;
  history: { moveNo: number; by: string; number: number }[];
  /** Present only once the game is over. */
  aiBoard?: number[];
  /** Line indexes completed by the most recent call, for the glow animation. */
  lastLines?: { player: number[]; ai: number[] };
}

/**
 * The shape the browser is allowed to see. `aiBoard` is dropped entirely
 * while the game is in progress — a CSS cover would leak it in the Network tab.
 */
export function publicGame(
  row: Game,
  opts: { reveal?: boolean; lastLines?: { player: number[]; ai: number[] } } = {},
): PublicGame {
  const called = parseJson<number[]>(row.called, []);
  const playerBoard = parseJson<number[]>(row.playerBoard, []);
  const reveal = opts.reveal ?? row.status !== "playing";

  const game: PublicGame = {
    id: row.id,
    difficulty: row.difficulty,
    mode: row.mode,
    status: row.status,
    winner: row.winner,
    turn: row.turn,
    called,
    playerBoard,
    playerLines: row.playerLines,
    aiLines: row.aiLines,
    letters: { player: lettersEarned(row.playerLines), ai: lettersEarned(row.aiLines) },
    createdAt: row.createdAt,
    finishedAt: row.finishedAt,
    moveCount: called.length,
    history: [],
  };
  if (reveal) game.aiBoard = parseJson<number[]>(row.aiBoard, []);
  if (opts.lastLines) game.lastLines = opts.lastLines;
  return game;
}

/** `db` or a transaction handle: anything that can run a select. */
type Reader = Pick<typeof db, "select">;

async function withMoveHistory(game: PublicGame, reader: Reader = db): Promise<PublicGame> {
  const rows = await reader
    .select()
    .from(moves)
    .where(eq(moves.gameId, game.id))
    .orderBy(moves.moveNo)
    .limit(120);
  game.history = rows.map((m) => ({ moveNo: m.moveNo, by: m.byWhom, number: m.number }));
  game.moveCount = rows.length;
  return game;
}

async function loadOwnGame(userId: number, gameId: number): Promise<Game> {
  const rows = await db
    .select()
    .from(games)
    .where(and(eq(games.id, gameId), eq(games.userId, userId)))
    .limit(1);
  // 404 for someone else's game too — never confirm that it exists.
  if (!rows[0]) throw notFound("Game not found");
  return rows[0];
}

export async function createGame(userId: number, difficulty: Difficulty): Promise<PublicGame> {
  const existing = await db
    .select({ id: games.id })
    .from(games)
    .where(and(eq(games.userId, userId), eq(games.status, "playing")))
    .limit(1);
  if (existing[0]) {
    throw conflict("You already have a game in progress", "game_in_progress", {
      gameId: existing[0].id,
    });
  }

  const playerBoard = generateBoard();
  const aiBoard = generateBoard();
  if (!isValidBoard(playerBoard) || !isValidBoard(aiBoard)) {
    throw new ApiError(500, "engine", "Board generation failed");
  }

  let created: Game;
  try {
    const rows = await db
      .insert(games)
      .values({
        userId,
        difficulty,
        playerBoard: JSON.stringify(playerBoard),
        aiBoard: JSON.stringify(aiBoard),
        called: "[]",
        turn: "player",
        status: "playing",
      })
      .returning();
    created = rows[0];
  } catch (error) {
    // Two "new game" clicks at the same instant: the partial unique index lets
    // exactly one through and this branch answers the other one cleanly.
    if (isUniqueViolation(error)) {
      const again = await db
        .select({ id: games.id })
        .from(games)
        .where(and(eq(games.userId, userId), eq(games.status, "playing")))
        .limit(1);
      throw conflict("You already have a game in progress", "game_in_progress", {
        gameId: again[0]?.id,
      });
    }
    throw error;
  }

  return publicGame(created, { reveal: false });
}

export async function getGame(userId: number, gameId: number): Promise<PublicGame> {
  const row = await loadOwnGame(userId, gameId);
  return withMoveHistory(publicGame(row));
}

export async function getCurrentGame(userId: number): Promise<PublicGame | null> {
  const rows = await db
    .select()
    .from(games)
    .where(and(eq(games.userId, userId), eq(games.status, "playing")))
    .orderBy(desc(games.createdAt))
    .limit(1);
  if (!rows[0]) return null;
  return withMoveHistory(publicGame(rows[0]));
}

export interface MoveResult extends PublicGame {
  playerMove: number | null;
  aiMove: number | null;
  thinking: boolean;
}

/**
 * The referee. One turn = one database transaction that LOCKS the game row
 * first (SELECT … FOR UPDATE). If the browser sends two moves at once, the
 * second waits for the first to finish and then sees the updated game, so a
 * turn can never be half-applied, repeated or interleaved.
 */
export async function makeMove(
  userId: number,
  gameId: number,
  number: number,
): Promise<MoveResult> {
  return db.transaction(async (tx) => {
    const found = await tx
      .select({
        id: games.id,
        userId: games.userId,
        mode: games.mode,
        difficulty: games.difficulty,
        playerBoard: games.playerBoard,
        aiBoard: games.aiBoard,
        called: games.called,
        turn: games.turn,
        status: games.status,
        winner: games.winner,
        playerLines: games.playerLines,
        aiLines: games.aiLines,
        createdAt: games.createdAt,
        finishedAt: games.finishedAt,
        moveHistory: sql<{ moveNo: number; by: string; number: number }[]>`coalesce((
          select json_agg(
            json_build_object('moveNo', m.move_no, 'by', m.by_whom, 'number', m.number)
            order by m.move_no
          )
          from moves m
          where m.game_id = ${games.id}
        ), '[]'::json)`,
      })
      .from(games)
      .where(and(eq(games.id, gameId), eq(games.userId, userId)))
      .limit(1)
      .for("update");
    // 404 for someone else's game too — never confirm that it exists.
    const row = found[0];
    if (!row) throw notFound("Game not found");
    if (row.status !== "playing") throw conflict("This game is already over", "game_over");
    if (row.turn !== "player") throw conflict("It is not your turn", "not_your_turn");

    const called = parseJson<number[]>(row.called, []);
    const playerBoard = parseJson<number[]>(row.playerBoard, []);
    const aiBoard = parseJson<number[]>(row.aiBoard, []);

    const problem = validateMove(called, number);
    if (problem) throw unprocessable(problem, "illegal_move");

    const prevCalled = [...called];
    called.push(number);

    let result = evaluate(playerBoard, aiBoard, called);
    let aiMove: number | null = null;

    if (result.status === "playing") {
      aiMove = aiPick(aiBoard, playerBoard, called, row.difficulty);
      called.push(aiMove);
      result = evaluate(playerBoard, aiBoard, called);
    }

    const done = result.status !== "playing";

    const lastLines = {
      player: newLineIndices(playerBoard, prevCalled, called),
      ai: newLineIndices(aiBoard, prevCalled, called),
    };

    const startNo = prevCalled.length;
    const newMoves: { gameId: number; moveNo: number; byWhom: string; number: number }[] = [
      { gameId, moveNo: startNo + 1, byWhom: "player", number },
    ];
    if (aiMove !== null) {
      newMoves.push({ gameId, moveNo: startNo + 2, byWhom: "ai", number: aiMove });
    }

    const [updated] = await tx
      .update(games)
      .set({
        called: JSON.stringify(called),
        status: done ? result.status : "playing",
        winner: result.winner,
        playerLines: result.p,
        aiLines: result.a,
        turn: done ? "over" : "player",
        finishedAt: done ? new Date() : null,
      })
      .where(eq(games.id, gameId))
      .returning();

    await tx.insert(moves).values(newMoves);

    const priorHistory = Array.isArray(row.moveHistory) ? row.moveHistory : [];
    const combinedHistory = [
      ...priorHistory,
      ...newMoves.map((m) => ({ moveNo: m.moveNo, by: m.byWhom, number: m.number })),
    ];

    const game = publicGame(updated, { reveal: done, lastLines });
    game.history = combinedHistory;
    game.moveCount = combinedHistory.length;
    return { ...game, playerMove: number, aiMove, thinking: aiMove !== null };
  });
}

export async function forfeitGame(userId: number, gameId: number): Promise<PublicGame> {
  return db.transaction(async (tx) => {
    const found = await tx
      .select()
      .from(games)
      .where(and(eq(games.id, gameId), eq(games.userId, userId)))
      .limit(1)
      .for("update");
    const row = found[0];
    if (!row) throw notFound("Game not found");
    if (row.status !== "playing") throw conflict("This game is already over", "game_over");

    const updated = await tx
      .update(games)
      .set({
        status: "abandoned",
        winner: "ai",
        turn: "over",
        finishedAt: new Date(),
      })
      .where(eq(games.id, gameId))
      .returning();

    return withMoveHistory(publicGame(updated[0], { reveal: true }), tx);
  });
}

export interface HistoryEntry {
  id: number;
  difficulty: string;
  status: string;
  winner: string | null;
  playerLines: number;
  aiLines: number;
  moveCount: number;
  createdAt: Date | string;
  finishedAt: Date | string | null;
  result: "win" | "loss" | "draw";
}

export const resultOf = (g: { status: string; winner: string | null }): HistoryEntry["result"] =>
  g.status === "draw" || g.winner === null
    ? "draw"
    : g.winner === "player"
      ? "win"
      : "loss";

export async function listHistory(
  userId: number,
  opts: { filter?: "all" | "win" | "loss" | "draw"; page?: number } = {},
): Promise<{ games: HistoryEntry[]; total: number; page: number; pageSize: number }> {
  const pageSize = 20;
  const page = opts.page ?? 1;

  const finished = and(eq(games.userId, userId), ne(games.status, "playing"));
  let where: SQL | undefined = finished;
  // Same meaning as resultOf(): a draw is status "draw" or no winner at all.
  if (opts.filter === "win") where = and(finished, eq(games.winner, "player"));
  if (opts.filter === "loss") where = and(finished, eq(games.winner, "ai"));
  if (opts.filter === "draw") where = and(finished, or(eq(games.status, "draw"), isNull(games.winner)));

  // Filter, count and paginate in parallel in the database, not in JavaScript.
  const [[counted], rows] = await Promise.all([
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(games)
      .where(where),
    db
      .select()
      .from(games)
      .where(where)
      .orderBy(desc(games.createdAt), desc(games.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
  ]);

  const entries: HistoryEntry[] = rows.map((g) => ({
    id: g.id,
    difficulty: g.difficulty,
    status: g.status,
    winner: g.winner,
    playerLines: g.playerLines,
    aiLines: g.aiLines,
    moveCount: parseJson<number[]>(g.called, []).length,
    createdAt: g.createdAt,
    finishedAt: g.finishedAt,
    result: resultOf(g),
  }));

  return { games: entries, total: counted?.n ?? 0, page, pageSize };
}

export interface Stats {
  played: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  bestStreak: number;
  currentStreak: number;
  byDifficulty: { easy: number; medium: number; hard: number };
}

export async function getStats(userId: number): Promise<Stats> {
  const rows = await db
    .select({
      id: games.id,
      status: games.status,
      winner: games.winner,
      difficulty: games.difficulty,
      createdAt: games.createdAt,
    })
    .from(games)
    .where(and(eq(games.userId, userId), ne(games.status, "playing")))
    .orderBy(games.createdAt);

  const stats: Stats = {
    played: rows.length,
    wins: 0,
    losses: 0,
    draws: 0,
    winRate: 0,
    bestStreak: 0,
    currentStreak: 0,
    byDifficulty: { easy: 0, medium: 0, hard: 0 },
  };

  let streak = 0;
  for (const row of rows) {
    const result = resultOf(row);
    if (result === "win") {
      stats.wins += 1;
      streak += 1;
      stats.bestStreak = Math.max(stats.bestStreak, streak);
      stats.currentStreak = streak;
      if (row.difficulty in stats.byDifficulty) {
        stats.byDifficulty[row.difficulty as Difficulty] += 1;
      }
    } else if (result === "loss") {
      stats.losses += 1;
      streak = 0;
      stats.currentStreak = 0;
    } else {
      stats.draws += 1;
      streak = 0;
      stats.currentStreak = 0;
    }
  }
  stats.winRate = stats.played ? Math.round((stats.wins / stats.played) * 100) : 0;
  return stats;
}
