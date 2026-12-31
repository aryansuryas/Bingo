import Link from "next/link";
import { PageTitle } from "@/components/ui";

const RULES = [
  "Each player has a 5×5 board holding the numbers 1 to 25, each exactly once, in a random arrangement.",
  "Players take turns. On your turn you choose one number that has not been called yet.",
  "A chosen number is called for both players. It is marked on both boards, wherever it sits on each one.",
  "A line is complete when all five of its cells are marked. There are 12 possible lines: five rows, five columns and two diagonals.",
  "Each completed line counts once. Your first completed line lights the letter B, the second I, then N, G, O.",
  "One number can complete two or more lines at once. Each of them counts.",
  "The first player to complete five lines — spelling BINGO — wins.",
  "If both players reach five lines on the same call, the game is a draw.",
  "A game ends as a win, a loss, a draw, or abandoned. Quitting mid-game is recorded as a loss.",
  "Called numbers cannot be called again. The server rejects any attempt, and the board disables those cells anyway.",
];

const EDGE_CASES: [string, string][] = [
  ["Both players hit five lines on the same call", "Draw. The caller does not get a free win."],
  ["You pick an already-called number", "Server returns 422; the cell is disabled in the UI."],
  ["You click when it is not your turn", "Rejected by the server — turn and state are checked there."],
  ["Browser refresh mid-game", "State lives on the server, so the game resumes exactly where it was."],
  ["You quit mid-game", "Confirmation popup, then recorded as abandoned (a loss)."],
  ["A number completes several lines", "All of them count; the letters advance by that many."],
  ["You already have five lines", "The game ends at once; the computer never takes another turn."],
];

const STRATEGY: [string, string][] = [
  ["Centre cell", "4 lines"],
  ["The eight other diagonal cells", "3 lines each"],
  ["The remaining sixteen cells", "2 lines each"],
];

export default function RulesPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <PageTitle
        kicker="How to play · researched from the 1–25 tick-on-both-boards variant"
        title="The rules"
        lede="Bingo (1–25) replaces the random caller with alternating player choices, which turns luck into strategy. Twelve lines, five letters, one card each."
      />

      <ol className="mt-10">
        {RULES.map((rule, i) => (
          <li key={i} className="grid grid-cols-[3.25rem_1fr] gap-x-4 border-b border-rule py-5">
            <span
              aria-hidden="true"
              className="font-display text-4xl leading-none text-vermilion sm:text-5xl"
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            <p className="text-ink-soft">{rule}</p>
          </li>
        ))}
      </ol>

      <section className="mt-12 grid gap-8 sm:grid-cols-2">
        <div>
          <h2 className="border-b border-ink pb-1.5 text-3xl">Worked example</h2>
          <pre className="tnum mt-4 overflow-x-auto bg-card p-4 text-sm leading-relaxed hairline">
{` 7 12  3 20 25
 1 18  9 14 22
16  5 11  2 24
 8 21 13 19  6
23 10 17  4 15`}
          </pre>
          <p className="mt-4 text-sm text-ink-soft">
            If 7, 12, 3, 20 and 25 have all been called, row 1 is complete and the B lights. If 11
            is later called while the main diagonal (7, 18, 11, 19, 15) is complete apart from it,
            that single call finishes the diagonal and lights the next letter.
          </p>
        </div>

        <div>
          <h2 className="border-b border-ink pb-1.5 text-3xl">Where the points are</h2>
          <table className="mt-4 w-full text-left text-sm">
            <thead>
              <tr className="border-b border-rule">
                <th className="smallcaps py-2 text-warm">Cell</th>
                <th className="smallcaps py-2 text-warm">Lines it belongs to</th>
              </tr>
            </thead>
            <tbody>
              {STRATEGY.map(([cell, lines]) => (
                <tr key={cell} className="border-b border-rule">
                  <td className="py-2.5 pr-3">{cell}</td>
                  <td className="tnum py-2.5">{lines}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-sm text-ink-soft">
            Check: 1×4 + 8×3 + 16×2 = 60 = 12 lines × 5 cells. Numbers that sit in more lines are
            worth more, which is exactly what the computer is thinking about.
          </p>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="border-b border-ink pb-1.5 text-3xl">Edge cases, and the decision taken</h2>
        <dl className="mt-4">
          {EDGE_CASES.map(([q, a]) => (
            <div key={q} className="grid gap-1 border-b border-rule py-4 sm:grid-cols-[1fr_1.2fr] sm:gap-6">
              <dt className="font-semibold">{q}</dt>
              <dd className="text-ink-soft">{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-12 border-2 border-navy bg-card p-6">
        <h2 className="text-3xl">Difficulty levels</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="smallcaps text-vermilion">Easy</dt>
            <dd className="mt-1 text-sm text-ink-soft">
              Often picks a number that does nothing for it, otherwise a random one. Start here.
            </dd>
          </div>
          <div>
            <dt className="smallcaps text-vermilion">Medium</dt>
            <dd className="mt-1 text-sm text-ink-soft">
              Plays the number that advances its own lines most about 4 calls in 10; the rest are
              random. Public information only.
            </dd>
          </div>
          <div>
            <dt className="smallcaps text-vermilion">Hard</dt>
            <dd className="mt-1 text-sm text-ink-soft">
              Rarely slips (about 1 call in 10), avoids numbers that help you and takes a winning
              call. It reads your board — stated openly, because both cards are face-up in a
              physical game.
            </dd>
          </div>
        </dl>
        <p className="mt-5 text-sm text-ink-soft">
          Because every number appears on both boards, no number can be blocked. Strategy is about
          choosing numbers that help you more than your opponent. When it is your turn, call a
          number that sits on a line you have almost finished; picking numbers at random is how
          the computer wins.
        </p>
      </section>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/play" className="btn btn-primary">
          Play a game
        </Link>
        <Link href="/" className="btn btn-ghost">
          Home
        </Link>
      </div>
    </div>
  );
}
