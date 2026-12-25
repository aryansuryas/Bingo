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
  const { user, logout } = useAuth();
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
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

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
      {/* Hero band: the hall's number wall */}
      <section className="relative overflow-hidden border-b border-ink bg-navy">
        <Image
          src="/images/number-wall.svg"
          alt=""
          aria-hidden="true"
          fill
          priority
          unoptimized
          sizes="100vw"
          className="object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/90 to-navy/55" />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-6 px-5 py-14 text-card sm:py-16">
          <p className="smallcaps text-[#9fc0dd]">
            {greeting()}, {firstName} · {user?.country}
          </p>
          <h1 className="max-w-3xl text-5xl leading-[0.88] sm:text-6xl">
            Five lines
            <span className="block text-[#f4704a]">spell B-I-N-G-O</span>
          </h1>
          <p className="max-w-xl text-card/85">
            Pick a number, it marks both cards. Every row, column and diagonal you close earns the
            next letter. First to all five wins the round.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/play" className="btn btn-danger">
              New game
            </Link>
            <Link href="/rules" className="btn btn-ghost !border-card !text-card hover:!bg-card hover:!text-navy">
              Read the rules
            </Link>
          </div>
        </div>
      </section>

      {/* Stats ledger */}
      <section className="border-b border-rule bg-cream-deep/50">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 py-7 sm:grid-cols-4">
          <Stat value={stats?.played ?? "—"} label="Games played" />
          <Stat value={stats?.wins ?? "—"} label="Wins" />
          <Stat
            value={stats ? `${stats.winRate}%` : "—"}
            label={`Win rate · ${stats?.losses ?? 0}L ${stats?.draws ?? 0}D`}
          />
          <Stat value={stats?.bestStreak ?? "—"} label="Best streak" />
        </div>
      </section>

      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 py-10">
        {error && <Banner>{error}</Banner>}

        {current && (
          <section className="anim-rise flex flex-col gap-4 border-2 border-vermilion bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="smallcaps text-vermilion">Unfinished game · #{current.id}</p>
              <p className="mt-1 text-ink-soft">
                {current.called.length} numbers called ·{" "}
                <span className="tnum">
                  {current.playerLines}–{current.aiLines}
                </span>{" "}
                lines · {current.difficulty} level
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/game/${current.id}`} className="btn btn-primary">
                Resume game
              </Link>
              <button
                type="button"
                className="btn btn-ghost"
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
            <h2 className="text-3xl">Recent games</h2>
            <Link href="/history" className="smallcaps text-vermilion">
              Full history →
            </Link>
          </div>

          {recent.length === 0 ? (
            <p className="py-10 text-ink-soft">
              No finished games yet.{" "}
              <Link href="/play" className="font-semibold text-vermilion underline underline-offset-4">
                Deal your first hand
              </Link>
              .
            </p>
          ) : (
            <ul className="divide-y divide-rule">
              {recent.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3.5">
                  <ResultChip result={g.result} />
                  <span className="tnum text-sm text-warm">#{g.id}</span>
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

        <section className="grid gap-6 border-t border-rule pt-8 sm:grid-cols-3">
          <div>
            <h3 className="text-2xl">How scoring works</h3>
            <p className="mt-2 text-sm text-ink-soft">
              Twelve lines exist: five rows, five columns, two diagonals. Each completed line earns
              one letter. A single call can complete two lines at once — both count.
            </p>
          </div>
          <div>
            <h3 className="text-2xl">Hidden card</h3>
            <p className="mt-2 text-sm text-ink-soft">
              The computer&apos;s numbers never leave the server while you play. Open the Network
              tab: there is nothing to read.
            </p>
          </div>
          <div>
            <h3 className="text-2xl">Your account</h3>
            <dl className="mt-2 text-sm text-ink-soft">
              <div className="flex justify-between border-b border-rule py-1">
                <dt>Username</dt>
                <dd className="tnum">{user?.username}</dd>
              </div>
              <div className="flex justify-between border-b border-rule py-1">
                <dt>Email</dt>
                <dd className="tnum truncate pl-3">{user?.email}</dd>
              </div>
              <div className="flex justify-between py-1">
                <dt>Member since</dt>
                <dd className="tnum">{user ? fmt(user.createdAt) : ""}</dd>
              </div>
            </dl>
            <button type="button" onClick={() => void logout()} className="btn btn-ghost mt-3 !min-h-9 !px-3 !py-1.5">
              Log out
            </button>
          </div>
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
