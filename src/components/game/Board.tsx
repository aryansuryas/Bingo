"use client";

import { memo, useMemo } from "react";

type CellProps = {
  number: number;
  called: boolean;
  interactive: boolean;
  inCompletedLine: boolean;
  justCompleted: boolean;
  onPick?: (n: number) => void;
};

export const Cell = memo(function Cell({
  number,
  called,
  interactive,
  inCompletedLine,
  justCompleted,
  onPick,
}: CellProps) {
  const isCompleted = inCompletedLine && called;

  return (
    <button
      type="button"
      onClick={() => onPick?.(number)}
      disabled={!interactive}
      aria-label={`Number ${number}, ${called ? "called" : "not called"}${
        isCompleted ? ", in completed line" : ""
      }${interactive ? "" : ", unavailable"}`}
      aria-pressed={called}
      className={[
        "relative flex aspect-square items-center justify-center",
        "font-mono text-base font-bold sm:text-lg",
        "transition-[background-color,color,transform,border-color] duration-120",
        called
          ? "bg-vermilion text-card"
          : "border border-rule bg-card text-ink hover:border-ink hover:bg-cream-deep",
        interactive && !called ? "cursor-pointer hover:-translate-y-0.5" : "cursor-default",
        isCompleted
          ? "border-2 border-brass ring-2 ring-brass ring-offset-1 ring-offset-cream shadow-[inset_0_0_0_1px_rgba(253,251,246,0.55)]"
          : "",
        justCompleted ? "anim-glow" : "",
        "disabled:opacity-100",
      ].join(" ")}
    >
      {isCompleted && (
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          className="absolute left-0.5 top-0.5 h-3 w-3 text-[#f6d982]"
        >
          <path
            d="M8 1.5l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.2l-3.8 2.1.7-4.3-3.1-3 4.3-.6L8 1.5z"
            fill="currentColor"
          />
        </svg>
      )}
      <span className={called ? "anim-ink" : ""}>{number}</span>
      {called && (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="absolute bottom-0.5 right-0.5 h-2.5 w-2.5 text-card/90"
        >
          <path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" strokeWidth="3.5" />
        </svg>
      )}
    </button>
  );
});

function cellCenter(idx: number): [number, number] {
  const r = Math.floor(idx / 5);
  const c = idx % 5;
  return [c * 20 + 10, r * 20 + 10];
}

function CompletedLinesOverlay({ completed }: { completed: number[][] }) {
  if (completed.length === 0) return null;
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {completed.map((line, i) => {
        const [x1, y1] = cellCenter(line[0]);
        const [x2, y2] = cellCenter(line[line.length - 1]);
        return (
          <g key={`${line[0]}-${line[line.length - 1]}-${i}`}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#b98b2e"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.5"
            />
          </g>
        );
      })}
    </svg>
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
  const calledSet = useMemo(() => new Set(called), [called]);
  const completedCells = useMemo(() => new Set(completed.flat()), [completed]);
  const glowCells = useMemo(() => new Set(glow.flat()), [glow]);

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
      <CompletedLinesOverlay completed={completed} />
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
        <h2 className="font-display text-lg tracking-wide sm:text-xl">{label}</h2>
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
