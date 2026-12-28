"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "@/components/AuthProvider";
import { Banner, PageTitle, ResultChip } from "@/components/ui";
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
  finishedAt: string | null;
};

type Filter = "all" | "win" | "loss" | "draw";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All games" },
  { key: "win", label: "Wins" },
  { key: "loss", label: "Losses" },
  { key: "draw", label: "Draws" },
];

const fmt = (d: string) =>
  new Date(d).toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

function History() {
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ games: Row[]; total: number; page: number; pageSize: number }>(
        `/api/games?page=${page}${filter !== "all" ? `&filter=${filter}` : ""}`,
      );
      setRows(res.games);
      setTotal(res.total);
    } catch {
      setRows([]);
      setError("Could not load your history. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [page, filter]);

  useEffect(() => {
    let alive = true;
    api<{ games: Row[]; total: number; page: number; pageSize: number }>(
      `/api/games?page=${page}${filter !== "all" ? `&filter=${filter}` : ""}`,
    )
      .then((res) => {
        if (!alive) return;
        setRows(res.games);
        setTotal(res.total);
        setError(null);
      })
      .catch(() => {
        if (!alive) return;
        setRows([]);
        setError("Could not load your history. Check your connection and try again.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [page, filter]);

  const pages = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10 sm:px-5">
      <PageTitle
        title="Game history"
        lede="All of your finished and abandoned games."
      />

      {error && (
        <div className="flex flex-wrap items-center gap-3">
          <Banner>{error}</Banner>
          <button type="button" className="btn btn-ghost !min-h-9 !px-3 !py-1.5" onClick={() => void load()}>
            Retry
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter history">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => {
              setFilter(f.key);
              setPage(1);
            }}
            aria-pressed={filter === f.key}
            className={`btn !min-h-9 !px-3 !py-1.5 ${
              filter === f.key ? "btn-primary" : "btn-ghost"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto border-t border-ink">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr className="border-b border-rule">
              {["Result", "Game", "Level", "Lines", "Calls", "Started", "Status"].map((h) => (
                <th key={h} className="smallcaps py-3 pr-4 text-warm">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={7} className="py-8 text-warm">
                  Loading history…
                </td>
              </tr>
            )}
            {!loading && !error && rows.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-ink-soft">
                  Nothing here yet.{" "}
                  <Link href="/play" className="font-semibold text-vermilion underline underline-offset-4">
                    Play a game
                  </Link>
                  .
                </td>
              </tr>
            )}
            {!loading &&
              rows.map((g) => (
                <tr key={g.id} className="border-b border-rule hover:bg-card">
                  <td className="py-3 pr-4">
                    <ResultChip result={g.result} />
                  </td>
                  <td className="tnum py-3 pr-4">
                    <Link href={`/game/${g.id}`} className="underline decoration-rule underline-offset-4 hover:text-vermilion">
                      #{g.id}
                    </Link>
                  </td>
                  <td className="py-3 pr-4 capitalize">{g.difficulty}</td>
                  <td className="tnum py-3 pr-4">
                    {g.playerLines}–{g.aiLines}
                  </td>
                  <td className="tnum py-3 pr-4">{g.moveCount}</td>
                  <td className="tnum py-3 pr-4 text-sm text-warm">{fmt(g.createdAt)}</td>
                  <td className="py-3 pr-4 text-sm capitalize text-ink-soft">
                    {g.status === "abandoned" ? "abandoned" : "finished"}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <nav className="flex items-center gap-3" aria-label="History pages">
          <button
            type="button"
            className="btn btn-ghost !min-h-9 !px-3 !py-1.5"
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            ← Prev
          </button>
          <span className="tnum text-sm text-warm">
            page {page} of {pages}
          </span>
          <button
            type="button"
            className="btn btn-ghost !min-h-9 !px-3 !py-1.5"
            disabled={page >= pages}
            onClick={() => setPage((p) => Math.min(pages, p + 1))}
          >
            Next →
          </button>
        </nav>
      )}
    </div>
  );
}

export default function HistoryPage() {
  return (
    <RequireAuth>
      <History />
    </RequireAuth>
  );
}
