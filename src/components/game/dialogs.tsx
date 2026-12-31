"use client";

import { useRouter } from "next/navigation";
import { Dialog } from "../ui";
import type { GameState } from "@/lib/types";

export function ResultDialog({
  game,
  open,
  onClose,
  onPlayAgain,
}: {
  game: GameState;
  open: boolean;
  onClose: () => void;
  onPlayAgain: () => void;
}) {
  const router = useRouter();
  const abandoned = game.status === "abandoned";
  const youWon = !abandoned && game.winner === "player";
  const draw = !abandoned && (game.status === "draw" || game.winner === null);

  const headline = abandoned
    ? "Game abandoned"
    : draw
      ? "It's a draw"
      : youWon
        ? "You win"
        : "Computer wins";
  const note = abandoned
    ? "You quit this game, so it is recorded as a loss."
    : draw
      ? "Both cards reached five lines on the same call."
      : youWon
        ? "Five lines, five letters. B-I-N-G-O."
        : "The computer finished five lines first.";
  const tone = draw
    ? "bg-ink text-card"
    : youWon
      ? "bg-navy text-card"
      : "bg-vermilion text-card";

  return (
    <Dialog open={open} onClose={onClose} label="Game result">
      <div className={`${tone} flex items-center gap-3 px-6 py-5`}>
        <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path
            d={draw ? "M6.5 12h11" : youWon ? "M6.5 12.5l4 4 7-8" : "M8 8l8 8M16 8l-8 8"}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
        <h2 className="font-display text-3xl tracking-wide">{headline}</h2>
      </div>

      <div className="flex flex-col gap-5 px-6 py-6">
        <p className="text-sm text-ink-soft">{note}</p>

        <dl className="grid grid-cols-2 gap-3 border-y border-rule py-4 text-center sm:grid-cols-4">
          <div>
            <dt className="smallcaps text-warm">Your lines</dt>
            <dd className="tnum text-xl font-bold">{game.playerLines} / 5</dd>
          </div>
          <div>
            <dt className="smallcaps text-warm">Computer lines</dt>
            <dd className="tnum text-xl font-bold">{game.aiLines} / 5</dd>
          </div>
          <div>
            <dt className="smallcaps text-warm">Calls</dt>
            <dd className="tnum text-xl font-bold">{game.called.length}</dd>
          </div>
          <div>
            <dt className="smallcaps text-warm">Level</dt>
            <dd className="text-xl font-bold capitalize">{game.difficulty}</dd>
          </div>
        </dl>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" className="btn btn-primary flex-1" onClick={onPlayAgain} autoFocus>
            Play again
          </button>
          <button
            type="button"
            className="btn btn-ghost flex-1"
            onClick={() => {
              onClose();
              router.push("/history");
            }}
          >
            View history
          </button>
          <button
            type="button"
            className="btn btn-ghost flex-1"
            onClick={() => {
              onClose();
              router.push("/");
            }}
          >
            Home
          </button>
        </div>
      </div>
    </Dialog>
  );
}

export function ConfirmQuit({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} label="Quit this game?">
      <div className="flex items-center gap-3 bg-vermilion px-6 py-5 text-card">
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3.5L22 20H2L12 3.5z" fill="none" stroke="currentColor" strokeWidth="1.7" />
          <path d="M12 9.5v5M12 16.7v.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <h2 className="font-display text-2xl tracking-wide">Quit this game?</h2>
      </div>
      <div className="flex flex-col gap-4 px-6 py-6">
        <p className="text-sm text-ink-soft">
          The game is recorded as abandoned, which counts as a loss. Your card will be revealed.
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <button type="button" className="btn btn-ghost flex-1" onClick={onClose} autoFocus>
            Keep playing
          </button>
          <button type="button" className="btn btn-danger flex-1" onClick={onConfirm}>
            Quit &amp; record loss
          </button>
        </div>
      </div>
    </Dialog>
  );
}
