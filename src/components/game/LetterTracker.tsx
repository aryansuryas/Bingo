"use client";

import { LETTERS } from "@/lib/engine";

export function LetterTracker({
  earned,
  side,
}: {
  earned: string;
  side: "YOU" | "COMPUTER";
}) {
  const count = earned.length;
  return (
    <div className="flex items-center gap-2.5" role="group" aria-label={`${side} letter progress`}>
      <span className="smallcaps hidden text-warm sm:inline">{side}</span>
      <ol className="flex gap-1.5">
        {LETTERS.split("").map((letter, i) => {
          const won = i < count;
          return (
            <li key={letter}>
              <span
                aria-hidden="true"
                className={[
                  "grid h-9 w-9 place-items-center font-display text-xl leading-none",
                  won
                    ? "anim-stamp bg-vermilion text-card"
                    : "border border-dashed border-rule text-warm/50",
                ].join(" ")}
                style={won ? { transform: "rotate(-6deg)" } : undefined}
              >
                {letter}
              </span>
              <span className="sr-only">
                {letter} {won ? "earned" : "not earned"}
              </span>
            </li>
          );
        })}
      </ol>
      <span className="tnum ml-1 text-xs text-warm">{count}/5</span>
    </div>
  );
}
