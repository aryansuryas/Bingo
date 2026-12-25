"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { RequireAuth } from "@/components/AuthProvider";
import { ConfirmQuit } from "@/components/game/dialogs";
import { RecentGames } from "@/components/RecentGames";
import { Banner, PageTitle } from "@/components/ui";
import { api, ApiClientError } from "@/lib/client";
import { DIFFICULTIES, type Difficulty, type GameState } from "@/lib/types";

function Setup() {
  const router = useRouter();
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [current, setCurrent] = useState<GameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    void api<{ game: GameState | null }>("/api/games/current")
      .then((r) => setCurrent(r.game))
      .catch(() => undefined);
  }, []);

  async function start() {
    setError(null);
    setBusy(true);
    try {
      const res = await api<{ game: GameState }>("/api/games", {
        method: "POST",
        body: { difficulty },
      });
      router.push(`/game/${res.game.id}`);
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "game_in_progress") {
        const id = err.extra.gameId;
        setCurrent((c) => (c && typeof id === "number" ? { ...c, id } : c));
        setError("You already have a game in progress — resume it below, or abandon it first.");
      } else {
        setError(err instanceof ApiClientError ? err.message : "Could not start a game");
      }
      setBusy(false);
    }
  }

  async function abandon() {
    if (!current) return;
    setConfirming(false);
    setBusy(true);
    try {
      await api(`/api/games/${current.id}/forfeit`, { method: "POST" });
      setCurrent(null);
      await start();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not abandon the game");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10 px-5 py-12">
      <PageTitle
        kicker="New game · step 1 of 1"
        title="Choose your opponent"
        lede="Three levels, one referee. Your card and the computer's card are dealt from 1–25 the moment you start."
      />

      {error && <Banner>{error}</Banner>}

      {current && (
        <section className="flex flex-col gap-3 border-2 border-navy bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="smallcaps text-navy">Game #{current.id} in progress</p>
            <p className="mt-1 text-ink-soft">
              {current.difficulty} · {current.called.length} calls ·{" "}
              <span className="tnum">
                {current.playerLines}–{current.aiLines}
              </span>{" "}
              lines
            </p>
          </div>
          <div className="flex gap-2">
            <Link href={`/game/${current.id}`} className="btn btn-primary">
              Resume
            </Link>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirming(true)} disabled={busy}>
              Abandon &amp; restart
            </button>
          </div>
        </section>
      )}

      {/* Ledger-style picker: rows, not identical cards */}
      <fieldset>
        <legend className="sr-only">Difficulty</legend>
        <ul className="border-t border-ink">
          {(Object.keys(DIFFICULTIES) as Difficulty[]).map((level, i) => {
            const active = difficulty === level;
            const info = DIFFICULTIES[level];
            return (
              <li key={level} className="border-b border-rule">
                <label
                  className={`flex cursor-pointer items-start gap-4 px-2 py-5 transition-colors sm:items-center sm:gap-6 ${
                    active ? "bg-card" : "hover:bg-card/70"
                  }`}
                >
                  <input
                    type="radio"
                    name="difficulty"
                    value={level}
                    checked={active}
                    onChange={() => setDifficulty(level)}
                    className="sr-only"
                  />
                  <span
                    className={`tnum text-3xl leading-none sm:text-4xl ${
                      active ? "text-vermilion" : "text-rule"
                    }`}
                    aria-hidden="true"
                  >
                    0{i + 1}
                  </span>
                  <span className="flex-1">
                    <span className="flex flex-wrap items-baseline gap-3">
                      <span className="font-display text-2xl uppercase tracking-wide sm:text-3xl">
                        {info.name}
                      </span>
                      {active && (
                        <span className="smallcaps bg-vermilion px-2 py-0.5 text-card">Selected</span>
                      )}
                    </span>
                    <span className="mt-1 block text-ink-soft">{info.blurb}</span>
                    <span className="mt-1 block text-sm text-warm">{info.detail}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={`mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${
                      active ? "border-vermilion" : "border-rule"
                    }`}
                  >
                    {active && <span className="h-3 w-3 rounded-full bg-vermilion" />}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>

      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className="btn btn-primary" onClick={() => void start()} disabled={busy}>
          {busy ? "Dealing…" : "Deal the cards"}
        </button>
        <p className="text-sm text-warm">
          Login is compulsory and every finished game is saved to your account.
        </p>
      </div>

      <RecentGames limit={10} bare />

      <ConfirmQuit
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => void abandon()}
      />
    </div>
  );
}

export default function PlayPage() {
  return (
    <RequireAuth>
      <Setup />
    </RequireAuth>
  );
}
