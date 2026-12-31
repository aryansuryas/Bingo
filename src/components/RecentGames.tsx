"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ResultChip } from "@/components/ui";
import { api } from "@/lib/client";

type Row = {
  id: number;
  difficulty: string;
  result: "win" | "loss" | "draw";
  playerLines: number;
  aiLines: number;
  moveCount: number;
  status: string;
  createdAt: string;
};

const fmt = (d: string) =>
  new Date(d).toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

/**
 * Compact list of the player's finished games, shown next to the game itself so
 * history is always in view while playing. `refreshKey` reloads the list (for
 * example when the current game ends and becomes part of the history).
 */
export function RecentGames({
  limit = 5,
  refreshKey,
  bare = false,
}: {
  limit?: number;
  refreshKey?: string;
  /** Drop the page-width wrapper when the parent already provides one. */
  bare?: boolean;
}) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [total, setTotal] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    api<{ games: Row[]; total: number }>("/api/games?page=1")
      .then((res) => {
        if (!alive) return;
        setRows(res.games.slice(0, limit));
        setTotal(res.total);
        setFailed(false);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [limit, refreshKey]);

  return (
    <section aria-label="Your game history" className={bare ? "" : "mx-auto mt-12 max-w-6xl px-5"}>
      <div className="flex items-baseline justify-between border-b border-ink pb-1.5">
        <h2 className="text-2xl">Your history</h2>
        <Link href="/history" className="smallcaps text-vermilion">
          All {total || ""} games →
        </Link>
      </div>

      {failed ? (
        <p className="py-6 text-sm text-ink-soft">Could not load your history right now.</p>
      ) : rows === null ? (
        <p className="py-6 text-sm text-warm">Loading history…</p>
      ) : rows.length === 0 ? (
        <p className="py-6 text-sm text-ink-soft">No finished games yet — this one will be the first.</p>
      ) : (
        <ul className="divide-y divide-rule">
          {rows.map((g) => (
            <li key={g.id} className="flex flex-wrap items-center gap-x-5 gap-y-1.5 py-3">
              <ResultChip result={g.result} />
              <Link
                href={`/game/${g.id}`}
                className="tnum text-sm underline decoration-rule underline-offset-4 hover:text-vermilion"
              >
                #{g.id}
              </Link>
              <span className="text-sm capitalize text-ink-soft">{g.difficulty}</span>
              <span className="tnum text-sm">
                {g.playerLines}–{g.aiLines} lines
              </span>
              <span className="tnum text-sm text-warm">{g.moveCount} calls</span>
              {g.status === "abandoned" && <span className="smallcaps text-warm">abandoned</span>}
              <span className="tnum ml-auto text-sm text-warm">{fmt(g.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
