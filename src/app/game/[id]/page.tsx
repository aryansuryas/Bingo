"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RequireAuth, useAuth } from "@/components/AuthProvider";
import { Board } from "@/components/game/Board";
import { CalledStrip } from "@/components/game/CalledStrip";
import { ComputerCard } from "@/components/game/ComputerCard";
import { LetterTracker } from "@/components/game/LetterTracker";
import { ConfirmQuit, ResultDialog } from "@/components/game/dialogs";
import { RecentGames } from "@/components/RecentGames";
import { Banner } from "@/components/ui";
import { api, ApiClientError } from "@/lib/client";
import { LINES } from "@/lib/engine";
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
    let alive = true;
    api<{ game: GameState }>(`/api/games/${gameId}`)
      .then((res) => {
        if (!alive) return;
        if (openedFinished.current === null) openedFinished.current = res.game.status !== "playing";
        setGame(res.game);
      })
      .catch((err) => {
        if (!alive) return;
        const message = err instanceof ApiClientError ? err.message : "Could not load this game";
        setLoadFailure({ status: err instanceof ApiClientError ? err.status : 0, message });
        setError(message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [gameId]);

  const over = Boolean(game && game.status !== "playing");
  useEffect(() => {
    if (over && !resultShown.current) {
      resultShown.current = true;
      if (openedFinished.current) return;
      const t = setTimeout(() => setShowResult(true), 250);
      return () => clearTimeout(t);
    }
  }, [over]);

  const called = useMemo(
    () => (game ? (pending !== null ? [...game.called, pending] : game.called) : []),
    [game, pending],
  );

  const playerCompleted = useMemo(() => {
    if (!game) return [];
    const set = new Set(called);
    return LINES.filter((line) => line.every((i) => set.has(game.playerBoard[i])));
  }, [game, called]);

  const aiCompleted = useMemo(() => {
    if (!game || game.status === "playing" || !game.aiBoard) return [];
    const set = new Set(called);
    return LINES.filter((line) => line.every((i) => set.has(game.aiBoard![i])));
  }, [game, called]);

  const glowPlayer = useMemo(
    () => (game?.lastLines?.player ?? []).map((i) => LINES[i]),
    [game?.lastLines?.player],
  );
  const glowAi = useMemo(
    () => (game?.lastLines?.ai ?? []).map((i) => LINES[i]),
    [game?.lastLines?.ai],
  );

  const pick = useCallback(
    async (number: number) => {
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
      } catch (err) {
        setPending(null); // roll back the optimistic mark
        setError(err instanceof ApiClientError ? err.message : "The move was rejected");
      } finally {
        setBusy(false);
      }
    },
    [game, busy, pending, gameId],
  );

  async function confirmQuit() {
    if (!game) return;
    setBusy(true);
    try {
      const res = await api<{ game: GameState }>(`/api/games/${gameId}/forfeit`, { method: "POST" });
      setGame(res.game);
      setShowQuit(false);
      setAnnounce("You quit. The game is recorded as a loss.");
      resultShown.current = true;
      setTimeout(() => setShowResult(true), 200);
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
        <div className="mx-auto flex max-w-2xl flex-col items-start gap-5 px-4 py-20 sm:px-5">
          <p className="smallcaps text-vermilion">Game #{gameId}</p>
          <h1 className="text-3xl leading-[1.02] sm:text-4xl">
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
          <div className="flex flex-wrap gap-3">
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
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-5">
        <p className="smallcaps text-warm">Loading game…</p>
      </div>
    );
  }

  const yourTurn = game.status === "playing" && pending === null && !busy;
  const stamp = game.winner === "player" || game.winner === "ai" ? "BINGO" : "DRAW";

  return (
    <div className="pb-12">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 pb-3 pt-5 sm:px-5">
        <div>
          <p className="smallcaps text-vermilion">Game #{game.id}</p>
          <h1 className="text-2xl sm:text-3xl">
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
        <div className="mx-auto mb-3 max-w-6xl px-4 sm:px-5">
          <Banner>{error}</Banner>
        </div>
      )}

      <CalledStrip called={called} />

      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-4 sm:px-5">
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
          <p className="w-full text-xs text-ink-soft sm:text-sm">
            First to <strong>five</strong> lines wins.{" "}
            <Link href="/rules" className="underline underline-offset-4 hover:text-vermilion">
              How to win
            </Link>
          </p>
        )}
      </div>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-5 lg:grid-cols-[1.35fr_1fr] lg:gap-10">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <LetterTracker earned={game.letters.player} side="YOU" />
            <span className="smallcaps text-warm">{game.playerLines} of 5 lines</span>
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
          <div className="flex max-w-[460px] flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs text-ink-soft">
            <span className="inline-flex items-center gap-1.5">
              <span className="relative inline-flex h-4 w-4 items-center justify-center bg-vermilion text-card" aria-hidden="true">
                <svg viewBox="0 0 24 24" className="h-2.5 w-2.5">
                  <path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" strokeWidth="3.5" />
                </svg>
              </span>
              Called number
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="relative inline-flex h-4 w-4 items-center justify-center border-2 border-brass bg-vermilion text-[#f6d982]"
                aria-hidden="true"
              >
                <svg viewBox="0 0 16 16" className="h-2.5 w-2.5">
                  <path
                    d="M8 1.5l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.2l-3.8 2.1.7-4.3-3.1-3 4.3-.6L8 1.5z"
                    fill="currentColor"
                  />
                </svg>
              </span>
              Completed line
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:pt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <LetterTracker earned={game.letters.ai} side="COMPUTER" />
            <span className="smallcaps text-warm">{game.aiLines} of 5 lines</span>
          </div>
          <div className="max-w-[460px] lg:max-w-none">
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
          </div>
        </div>
      </div>

      {game.history.length > 0 && (
        <section className="mx-auto mt-10 max-w-6xl px-4 sm:px-5">
          <h2 className="border-b border-ink pb-1.5 text-xl">Call log</h2>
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
