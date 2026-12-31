"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { RequireAuth, useAuth } from "@/components/AuthProvider";
import { ConfirmQuit } from "@/components/game/dialogs";
import { Banner, ResultChip, Stat } from "@/components/ui";
import { api, ApiClientError } from "@/lib/client";
import type { GameState } from "@/lib/types";

type Stats = {
  played: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  bestStreak: number;
  currentStreak: number;
};

type HistoryRow = {
  id: number;
  difficulty: string;
  result: "win" | "loss" | "draw";
  playerLines: number;
  aiLines: number;
  moveCount: number;
  createdAt: string;
};

const fmt = (d: string) =>
  new Date(d).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [current, setCurrent] = useState<GameState | null>(null);
  const [recent, setRecent] = useState<HistoryRow[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [s, c, h] = await Promise.all([
        api<{ stats: Stats }>("/api/stats"),
        api<{ game: GameState | null }>("/api/games/current"),
        api<{ games: HistoryRow[] }>("/api/games?page=1"),
      ]);
      setStats(s.stats);
      setCurrent(c.game);
      setRecent(h.games.slice(0, 5));
    } catch {
      /* session handled by RequireAuth */
    }
  }, []);

  useEffect(() => {
    let alive = true;
    Promise.all([
      api<{ stats: Stats }>("/api/stats"),
      api<{ game: GameState | null }>("/api/games/current"),
      api<{ games: HistoryRow[] }>("/api/games?page=1"),
    ])
      .then(([s, c, h]) => {
        if (!alive) return;
        setStats(s.stats);
        setCurrent(c.game);
        setRecent(h.games.slice(0, 5));
      })
      .catch(() => {
        /* session handled by RequireAuth */
      });
    return () => {
      alive = false;
    };
  }, []);

  async function abandon() {
    if (!current) return;
    setConfirming(false);
    setBusy("abandon");
    setError(null);
    try {
      await api(`/api/games/${current.id}/forfeit`, { method: "POST" });
      setCurrent(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not abandon the game");
    } finally {
      setBusy(null);
    }
  }

  const firstName = user?.fullName.split(" ")[0] ?? "player";

  return (
    <div>
      <section className="relative overflow-hidden border-b border-ink bg-navy">
        <Image
          src="/images/number-wall.svg"
          alt=""
          aria-hidden="true"
          fill
          priority
          unoptimized
          sizes="100vw"
          className="object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/90 to-navy/60" />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-5 px-4 py-12 text-card sm:px-5 sm:py-14">
          <p className="smallcaps text-[#9fc0dd]">
            {greeting()}, {firstName}
          </p>
          <h1 className="max-w-2xl text-4xl leading-[0.95] sm:text-5xl">
            Five lines <span className="text-[#f4704a]">spell B-I-N-G-O</span>
          </h1>
          <p className="max-w-xl text-sm text-card/85 sm:text-base">
            Pick a number to mark both cards. Every completed row, column, or diagonal earns a
            letter. First to five wins.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/play" className="btn btn-danger !min-h-10 !px-5">
              New game
            </Link>
            <Link
              href="/rules"
              className="btn btn-ghost !min-h-10 !border-card !px-5 !text-card hover:!bg-card hover:!text-navy"
            >
              Rules
            </Link>
          </div>
        </div>
      </section>

      <section className="border-b border-rule bg-cream-deep/50">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-6 sm:grid-cols-4 sm:px-5">
          <Stat value={stats?.played ?? "—"} label="Games played" />
          <Stat value={stats?.wins ?? "—"} label="Wins" />
          <Stat
            value={stats ? `${stats.winRate}%` : "—"}
            label={`Win rate · ${stats?.losses ?? 0}L ${stats?.draws ?? 0}D`}
          />
          <Stat value={stats?.bestStreak ?? "—"} label="Best streak" />
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-5">
        {error && <Banner>{error}</Banner>}

        {current && (
          <section className="anim-rise flex flex-col gap-4 border-2 border-vermilion bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="smallcaps text-vermilion">Game in progress · #{current.id}</p>
              <p className="mt-1 text-sm text-ink-soft">
                {current.called.length} numbers called ·{" "}
                <span className="tnum">
                  {current.playerLines}–{current.aiLines}
                </span>{" "}
                lines · {current.difficulty}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/game/${current.id}`} className="btn btn-primary !min-h-10 !px-4">
                Resume game
              </Link>
              <button
                type="button"
                className="btn btn-ghost !min-h-10 !px-4"
                onClick={() => setConfirming(true)}
                disabled={busy === "abandon"}
              >
                {busy === "abandon" ? "Recording…" : "Abandon"}
              </button>
            </div>
          </section>
        )}

        <section>
          <div className="flex items-baseline justify-between border-b border-ink pb-2">
            <h2 className="text-xl sm:text-2xl">Recent games</h2>
            <Link href="/history" className="smallcaps text-vermilion hover:underline">
              Full history →
            </Link>
          </div>

          {recent.length === 0 ? (
            <p className="py-8 text-sm text-ink-soft">
              No finished games yet.{" "}
              <Link href="/play" className="font-semibold text-vermilion underline underline-offset-4">
                Start your first game
              </Link>
              .
            </p>
          ) : (
            <ul className="divide-y divide-rule">
              {recent.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3">
                  <ResultChip result={g.result} />
                  <Link
                    href={`/game/${g.id}`}
                    className="tnum text-sm text-warm underline decoration-rule underline-offset-4 hover:text-vermilion"
                  >
                    #{g.id}
                  </Link>
                  <span className="text-sm capitalize text-ink-soft">{g.difficulty}</span>
                  <span className="tnum text-sm">
                    {g.playerLines}–{g.aiLines} lines
                  </span>
                  <span className="tnum text-sm text-warm">{g.moveCount} calls</span>
                  <span className="tnum ml-auto text-sm text-warm">{fmt(g.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <ConfirmQuit
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => void abandon()}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <RequireAuth>
      <Dashboard />
    </RequireAuth>
  );
}
