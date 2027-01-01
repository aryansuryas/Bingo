"use client";

import type { CSSProperties } from "react";

type CellProps = {
  number: number;
  called: boolean;
  interactive: boolean;
  inCompletedLine: boolean;
  justCompleted: boolean;
  onPick?: (n: number) => void;
};

export function Cell({ number, called, interactive, inCompletedLine, justCompleted, onPick }: CellProps) {
  const state = called ? "called" : "open";
  const style: CSSProperties = {};
  if (called) {
    style.animation = "ink-pop 170ms ease-out both";
  }

  return (
    <button
      type="button"
      onClick={() => onPick?.(number)}
      disabled={!interactive}
      aria-label={`Number ${number}, ${called ? "called" : "not called"}${
        interactive ? "" : ", unavailable"
      }`}
      aria-pressed={called}
      className={[
        "relative flex aspect-square items-center justify-center",
        "bingo-number",
        "transition-[background-color,color,transform] duration-150",
        called
          ? "bg-vermilion text-card"
          : "border border-rule bg-card text-ink hover:border-ink hover:bg-cream-deep",
        interactive && !called ? "cursor-pointer hover:-translate-y-0.5" : "cursor-default",
        inCompletedLine && called ? "ring-2 ring-brass" : "",
        justCompleted ? "anim-glow" : "",
        "disabled:opacity-100",
      ].join(" ")}
      style={style}
    >
      <span className={called ? "anim-ink" : ""}>{number}</span>
      {called && (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="absolute bottom-0.5 right-0.5 h-2.5 w-2.5 text-card/80"
        >
          <path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" strokeWidth="3.5" />
        </svg>
      )}
    </button>
  );
}

type BoardProps = {
  board: number[];
  called: number[];
  /** Winning lines as index lists, straight from the engine's LINES. */
  completed: number[][];
  glow: number[][];
  interactive: boolean;
  onPick?: (n: number) => void;
  label: string;
  sublabel?: string;
};

/** The bare 5x5 grid, used directly by the computer card once it flips open. */
export function CardGrid({
  board,
  called,
  completed,
  glow,
  interactive,
  onPick,
  name,
}: {
  board: number[];
  called: number[];
  completed: number[][];
  glow: number[][];
  interactive: boolean;
  onPick?: (n: number) => void;
  name: string;
}) {
  const calledSet = new Set(called);
  const completedCells = new Set(completed.flat());
  const glowCells = new Set(glow.flat());
  const glowLines = new Set(glow.map((line) => line.join(",")));

  return (
    <div className="relative">
      <div className="grid grid-cols-5 gap-1.5">
        {board.map((n, i) => (
          <Cell
            key={`${name}-${i}`}
            number={n}
            called={calledSet.has(n)}
            interactive={interactive && !calledSet.has(n)}
            inCompletedLine={completedCells.has(i)}
            justCompleted={glowCells.has(i)}
            onPick={onPick}
          />
        ))}
      </div>
      {completed.length > 0 && (
        <svg
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {completed.map((line) => {
            const start = line[0];
            const end = line[line.length - 1];
            const key = line.join(",");
            return (
              <line
                key={key}
                x1={(start % 5) * 20 + 10}
                y1={Math.floor(start / 5) * 20 + 10}
                x2={(end % 5) * 20 + 10}
                y2={Math.floor(end / 5) * 20 + 10}
                pathLength="100"
                className={glowLines.has(key) ? "line-strike line-strike-animate" : "line-strike"}
              />
            );
          })}
        </svg>
      )}
    </div>
  );
}

export function Board({
  board,
  called,
  completed,
  glow,
  interactive,
  onPick,
  label,
  sublabel,
}: BoardProps) {
  return (
    <section aria-label={label} className="flex flex-col gap-2.5">
      <header className="flex items-baseline justify-between gap-3 border-b border-ink pb-1.5">
        <h2 className="font-display text-xl tracking-wide">{label}</h2>
        {sublabel && <span className="smallcaps text-warm">{sublabel}</span>}
      </header>
      <CardGrid
        board={board}
        called={called}
        completed={completed}
        glow={glow}
        interactive={interactive}
        onPick={onPick}
        name={label}
      />
      <span className="sr-only">{completed.length} completed lines</span>
    </section>
  );
}
