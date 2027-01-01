"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { RequireAuth, useAuth } from "@/components/AuthProvider";
import { Board } from "@/components/game/Board";
import { CalledStrip } from "@/components/game/CalledStrip";
import { ComputerCard } from "@/components/game/ComputerCard";
import { LetterTracker } from "@/components/game/LetterTracker";
import { ConfirmQuit, ResultDialog } from "@/components/game/dialogs";
import { RecentGames } from "@/components/RecentGames";
import { Banner } from "@/components/ui";
import { api, ApiClientError, sleep } from "@/lib/client";
import { LINES, lettersEarned, newLineIndices } from "@/lib/engine";
import type { GameState } from "@/lib/types";

function GameScreen() {
  const params = useParams<{ id: string }>();
  const gameId = Number(params.id);
  const router = useRouter();
  const { user } = useAuth();

  const [game, setGame] = useState<GameState | null>(null);
  const [pending, setPending] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [showResult, setShowResult] = useState(false);
  const [showQuit, setShowQuit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadFailure, setLoadFailure] = useState<{ status: number; message: string } | null>(null);
  const resultShown = useRef(false);
  // A game that was already finished when the page opened (from History) should
  // not throw its result popup at you again; one that ends while you play should.
  const openedFinished = useRef<boolean | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api<{ game: GameState }>(`/api/games/${gameId}`);
      if (openedFinished.current === null) openedFinished.current = res.game.status !== "playing";
      setGame(res.game);
    } catch (err) {
      const message = err instanceof ApiClientError ? err.message : "Could not load this game";
      setLoadFailure({ status: err instanceof ApiClientError ? err.status : 0, message });
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [gameId]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  const over = Boolean(game && game.status !== "playing");
  useEffect(() => {
    if (over && !resultShown.current) {
      resultShown.current = true;
      if (openedFinished.current) return;
      const t = setTimeout(() => setShowResult(true), game?.winner === "ai" ? 900 : 450);
      return () => clearTimeout(t);
    }
  }, [over, game?.winner]);

  async function pick(number: number) {
    if (!game || busy || game.status !== "playing") return;
    if (game.called.includes(number) || pending !== null) return;

    setBusy(true);
    setError(null);
    setPending(number); // your own call is shown immediately

    try {
      const res = await api<{ game: GameState }>(`/api/games/${gameId}/move`, {
        method: "POST",
        body: { number },
      });
      const next = res.game;
      setGame(next);
      setPending(null);
      setAnnounce(
        `You called ${number}.` +
          (next.aiMove !== null && next.aiMove !== undefined ? ` Computer called ${next.aiMove}.` : "") +
          ` You have ${next.playerLines} lines, the computer has ${next.aiLines}.`,
      );
      if (next.status === "playing") await sleep(650); // "computer is choosing…"
    } catch (err) {
      setPending(null); // roll back the optimistic mark
      setError(err instanceof ApiClientError ? err.message : "The move was rejected");
    } finally {
      setBusy(false);
    }
  }

  async function confirmQuit() {
    if (!game) return;
    setBusy(true);
    try {
      const res = await api<{ game: GameState }>(`/api/games/${gameId}/forfeit`, { method: "POST" });
      setGame(res.game);
      setShowQuit(false);
      setAnnounce("You quit. The game is recorded as a loss.");
      resultShown.current = true;
      setTimeout(() => setShowResult(true), 400);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not quit the game");
      setShowQuit(false);
    } finally {
      setBusy(false);
    }
  }

  if (loading || !game) {
    if (error && !loading) {
      return (
        <div className="mx-auto flex max-w-2xl flex-col items-start gap-5 px-5 py-24">
          <p className="smallcaps text-vermilion">Game #{gameId}</p>
          <h1 className="text-5xl leading-[0.9]">
            {loadFailure?.status === 404 ? "Card not found" : "Could not load the game"}
          </h1>
          <div className="w-full max-w-md">
            <Banner>{error}</Banner>
          </div>
          <p className="text-sm text-warm">
            {loadFailure?.status === 404
              ? "This game belongs to another account, or it was never dealt."
              : "Check your connection and try again."}
          </p>
          <div className="flex gap-3">
            {loadFailure?.status !== 404 && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setError(null);
                  setLoadFailure(null);
                  setLoading(true);
                  void load();
                }}
              >
                Try again
              </button>
            )}
            <Link href="/" className="btn btn-primary">
              Home
            </Link>
            <Link href="/play" className="btn btn-ghost">
              New game
            </Link>
          </div>
        </div>
      );
    }
    return (
      <div className="mx-auto max-w-6xl px-5 py-20">
        <p className="smallcaps text-warm">Dealing the cards…</p>
      </div>
    );
  }

  const called = pending !== null ? [...game.called, pending] : game.called;
  const playerCompleted = LINES.filter((line) =>
    line.every((i) => called.includes(game.playerBoard[i])),
  );
  const playerLineCount = Math.min(playerCompleted.length, 5);
  const aiCompleted =
    game.status !== "playing" && game.aiBoard
      ? LINES.filter((line) => line.every((i) => called.includes(game.aiBoard![i])))
      : [];

  const glowPlayer = (
    pending !== null
      ? newLineIndices(game.playerBoard, game.called, called)
      : (game.lastLines?.player ?? [])
  ).map((i) => LINES[i]);
  const glowAi = (game.lastLines?.ai ?? []).map((i) => LINES[i]);

  const yourTurn = game.status === "playing" && pending === null && !busy;
  const stamp = game.winner === "player" || game.winner === "ai" ? "BINGO" : "DRAW";

  if (game.status !== "playing" && game.playerBoard.length === 0) {
    const text = game.winner === "player" ? "You won" : game.winner === "ai" ? "You lost" : "Draw";
    return (
      <section className="mx-auto max-w-xl px-5 py-16 text-center">
        <h1 className="text-4xl">{text}</h1>
        <p className="mt-3 mb-6 text-warm">Only the result is kept for past games.</p>
        <Link href="/history" className="btn btn-primary">Back to history</Link>
      </section>
    );
  }

  return (
    <div className="pb-16">
      {/* Header */}
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 pb-4 pt-6">
        <div>
          <p className="smallcaps text-vermilion">Game #{game.id}</p>
          <h1 className="text-3xl sm:text-4xl">
            {game.difficulty} <span className="text-warm">level</span>
          </h1>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <span className="tnum hidden text-sm text-warm sm:inline">
            {game.called.length} calls · you {game.playerLines} · computer {game.aiLines} lines
          </span>
          <button
            type="button"
            className="btn btn-ghost !min-h-9 !px-3 !py-1.5"
            onClick={() => (game.status === "playing" ? setShowQuit(true) : router.push("/"))}
            disabled={busy}
          >
            {game.status === "playing" ? "Quit game" : "Leave"}
          </button>
        </div>
      </div>

      {error && (
        <div className="mx-auto mb-3 max-w-6xl px-5">
          <Banner>{error}</Banner>
        </div>
      )}

      {/* Full-bleed called-numbers band */}
      <CalledStrip called={called} />

      {/* Status line */}
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
        <p className="flex items-center gap-2 text-sm font-semibold" aria-live="polite">
          {game.status !== "playing" ? (
            <>
              <span className="smallcaps text-navy">
                {game.status === "abandoned"
                  ? "You quit — recorded as a loss"
                  : game.status === "draw"
                    ? "Draw — five lines each on the same call"
                    : game.winner === "player"
                      ? "You completed five lines"
                      : "The computer completed five lines"}
              </span>
              <button
                type="button"
                className="btn btn-ghost !min-h-8 !px-3 !py-1"
                onClick={() => setShowResult(true)}
              >
                Show result
              </button>
            </>
          ) : busy ? (
            <>
              <span className="flex gap-1" aria-hidden="true">
                <span className="dot h-1.5 w-1.5 rounded-full bg-vermilion" />
                <span className="dot h-1.5 w-1.5 rounded-full bg-vermilion [animation-delay:150ms]" />
                <span className="dot h-1.5 w-1.5 rounded-full bg-vermilion [animation-delay:300ms]" />
              </span>
              Computer is choosing…
            </>
          ) : (
            <>
              <span className="inline-block h-2.5 w-2.5 bg-vermilion" aria-hidden="true" />
              Your turn — pick a number
            </>
          )}
        </p>
        <p className="smallcaps text-warm">
          {user?.username} vs computer · {game.status === "playing" ? "in play" : "finished"}
        </p>
        {game.status === "playing" && (
          <p className="w-full text-sm text-ink-soft">
            Tip: the first to complete <strong>five</strong> lines wins, and the computer&apos;s lines
            count too. Call numbers that sit on lines you have almost finished.{" "}
            <Link href="/rules" className="underline underline-offset-4">
              How to win
            </Link>
          </p>
        )}
      </div>

      {/* Asymmetric boards: yours dominant, theirs lying at an angle */}
      <div className="mx-auto grid max-w-6xl gap-10 px-5 lg:grid-cols-[1.35fr_1fr]">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <LetterTracker earned={lettersEarned(playerLineCount)} side="YOU" />
            <span className="smallcaps text-warm">{playerLineCount} of 5 lines</span>
          </div>
          <div className="relative max-w-[460px]">
            <Board
              board={game.playerBoard}
              called={called}
              completed={playerCompleted}
              glow={glowPlayer}
              interactive={yourTurn}
              onPick={pick}
              label="Your card"
              sublabel={`you · ${game.difficulty}`}
            />
            {(game.winner === "player" || game.status === "draw") && (
              <span
                aria-hidden="true"
                className="anim-stamp pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-display text-6xl tracking-widest sm:text-7xl"
                style={{
                  color: game.winner === "player" ? "#c0331a" : "#16324f",
                  textShadow: "0 0 18px rgba(246,239,226,0.95)",
                  WebkitTextStroke: "2px currentColor",
                }}
              >
                {stamp}
              </span>
            )}
          </div>
          <p className="max-w-[460px] text-sm text-warm">
            Marked cells show a tick as well as the colour, so the state never depends on colour
            alone. Completed lines keep a brass ring.
          </p>
        </div>

        <div className="flex flex-col gap-4 lg:pt-10 lg:[transform:rotate(-1.2deg)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <LetterTracker earned={game.letters.ai} side="COMPUTER" />
            <span className="smallcaps text-warm">{game.aiLines} of 5 lines</span>
          </div>
          <ComputerCard
            board={game.aiBoard}
            called={called}
            completed={aiCompleted}
            glow={glowAi}
            revealed={game.status !== "playing"}
            gameId={game.id}
            winner={game.winner}
            status={game.status}
          />
          {game.status !== "playing" && (
            <p className="text-sm text-warm">
              The final board shows every marked number and completed line.
            </p>
          )}
        </div>
      </div>

      {/* Move log */}
      {game.history.length > 0 && (
        <section className="mx-auto mt-12 max-w-6xl px-5">
          <h2 className="border-b border-ink pb-1.5 text-2xl">Call log</h2>
          <ol className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
            {game.history.map((m) => (
              <li key={m.moveNo} className="flex items-center gap-1.5 text-sm">
                <span className="tnum text-warm">{String(m.moveNo).padStart(2, "0")}</span>
                <span
                  className={`tnum inline-flex h-7 min-w-7 items-center justify-center px-1.5 font-bold ${
                    m.by === "player" ? "bg-vermilion text-card" : "border border-navy text-navy"
                  }`}
                >
                  {m.number}
                </span>
                <span className="smallcaps text-warm">{m.by === "player" ? "you" : "cpu"}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <RecentGames limit={5} refreshKey={game.status} />

      <div className="sr-only" role="status" aria-live="polite">
        {announce}
      </div>

      <ResultDialog
        game={game}
        open={showResult}
        onClose={() => setShowResult(false)}
        onPlayAgain={() => router.push("/play")}
      />
      <ConfirmQuit
        open={showQuit}
        onClose={() => setShowQuit(false)}
        onConfirm={() => void confirmQuit()}
      />
    </div>
  );
}

export default function GamePage() {
  return (
    <RequireAuth>
      <GameScreen />
    </RequireAuth>
  );
}
