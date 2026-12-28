"use client";

import { useMemo } from "react";

/** The full-bleed called-numbers board: 1 to 25, called ones struck out. */
export function CalledStrip({ called }: { called: number[] }) {
  const set = useMemo(() => new Set(called), [called]);
  return (
    <section
      aria-label="Called numbers"
      className="border-y border-ink bg-navy px-4 py-3 text-card sm:px-6"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <h2 className="smallcaps text-[#9fc0dd]">Called so far</h2>
          <span className="tnum text-xs text-[#9fc0dd]">{called.length} / 25</span>
        </div>
        <ol
          className="grid gap-1"
          style={{ gridTemplateColumns: "repeat(auto-fit, minmax(38px, 1fr))" }}
        >
          {Array.from({ length: 25 }, (_, i) => i + 1).map((n) => {
            const isCalled = set.has(n);
            return (
              <li key={n}>
                <span
                  className={[
                    "tnum flex h-8 items-center justify-center text-xs font-bold sm:h-9 sm:text-sm",
                    isCalled
                      ? "bg-vermilion text-card line-through decoration-card decoration-2"
                      : "border border-[#2c5175] text-[#87aecd]",
                  ].join(" ")}
                  aria-label={`${n} ${isCalled ? "called" : "not called"}`}
                >
                  {n}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
