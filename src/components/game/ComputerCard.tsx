"use client";

import { CardGrid } from "./Board";

function Guilloche() {
  return (
    <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <pattern id="guilloche" width="20" height="20" patternUnits="userSpaceOnUse">
          <rect width="20" height="20" fill="#16324f" />
          <circle cx="10" cy="10" r="7.4" fill="none" stroke="#2b547a" strokeWidth="0.6" />
          <circle cx="10" cy="10" r="4.4" fill="none" stroke="#2b547a" strokeWidth="0.6" />
          <circle cx="0" cy="0" r="7.4" fill="none" stroke="#2b547a" strokeWidth="0.6" />
          <circle cx="20" cy="20" r="7.4" fill="none" stroke="#2b547a" strokeWidth="0.6" />
          <path d="M0 10 Q5 3 10 10 T20 10" fill="none" stroke="#2b547a" strokeWidth="0.5" />
          <path d="M10 0 Q3 5 10 10 T10 20" fill="none" stroke="#2b547a" strokeWidth="0.5" />
        </pattern>
      </defs>
      <rect width="100" height="100" fill="url(#guilloche)" />
    </svg>
  );
}

/**
 * The computer's card. While the game is running only the printed back is
 * shown — the numbers themselves are never sent to the browser at all.
 */
export function ComputerCard({
  board,
  called,
  completed,
  glow,
  revealed,
  gameId,
  winner,
  status,
}: {
  board?: number[];
  called: number[];
  completed: number[][];
  glow: number[][];
  revealed: boolean;
  gameId: number;
  winner?: string | null;
  status?: string;
}) {
  return (
    <section aria-label="Computer's card" className="flex flex-col gap-2.5">
      <header className="flex items-baseline justify-between gap-3 border-b border-ink pb-1.5">
        <h2 className="font-display text-xl tracking-wide">Computer</h2>
        <span className="smallcaps text-warm">
          {revealed ? "card revealed" : "sealed until the end"}
        </span>
      </header>

      <div className="relative" style={{ perspective: "1200px" }}>
        {revealed && board ? (
          <div className="anim-flip relative">
            <CardGrid
              board={board}
              called={called}
              completed={completed}
              glow={glow}
              interactive={false}
              name="computer"
            />
            {winner === "ai" && status === "finished" && (
              <span
                aria-hidden="true"
                className="anim-stamp pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-display text-5xl tracking-widest text-[#c0331a] sm:text-6xl"
                style={{
                  textShadow: "0 0 18px rgba(246,239,226,0.95)",
                  WebkitTextStroke: "2px currentColor",
                }}
              >
                BINGO
              </span>
            )}
          </div>
        ) : (
          <div className="relative grid aspect-square grid-cols-5 gap-1.5 overflow-hidden border border-ink">
            <div className="absolute inset-0">
              <Guilloche />
            </div>
            {Array.from({ length: 25 }, (_, i) => (
              <div
                key={i}
                className="relative border border-[#25496c]/70"
                aria-hidden="true"
              />
            ))}
            <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 text-center">
              <span className="border border-[#9fc0dd] px-3 py-1 font-display text-2xl tracking-[0.2em] text-card sm:text-3xl">
                SEALED
              </span>
              <span className="smallcaps px-4 text-[#9fc0dd]">
                the computer&apos;s card is not in your browser
              </span>
              <span
                className="tnum border border-[#6f95b7] px-3 py-1 text-xs text-card"
                aria-label={`${called.length} of 25 numbers marked on the computer's card`}
              >
                {called.length} / 25 marked
              </span>
              <span className="tnum text-[10px] tracking-[0.25em] text-[#6f95b7]">
                № {String(gameId).padStart(5, "0")}
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
