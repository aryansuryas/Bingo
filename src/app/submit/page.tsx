import Link from "next/link";
import { PageTitle } from "@/components/ui";

const CHECKLIST: [string, boolean][] = [
  ["All 10 game rules work, including the draw and the quit.", true],
  ["Login is compulsory and registration saves every field.", true],
  ["History shows every finished game, for the right user only.", true],
  ["The computer board is absent from the Network tab until the game ends.", true],
  ["Engine tests and API smoke tests pass.", true],
  ["README has title, video URL, description, run instructions, file guide and design decisions (≈750 words).", false],
  ["Video is 3 minutes or less, opens with the required details, uploaded public or unlisted.", false],
  ["node_modules, .env and real data removed; .env.example and schema included.", false],
  ["A fresh clone runs by following only the README.", false],
  ["Gradebook at cs50.me/cs50x shows the submission.", false],
];

const VIDEO: [string, string, string][] = [
  ["0:00–0:15", "Title card", "Project title, your name, GitHub and edX usernames, city and country, date recorded."],
  ["0:15–0:35", "Home page", "What Bingo (1-25) is in two sentences, and the rule that five lines spell BINGO."],
  ["0:35–1:00", "Register and log in", "Mention password hashing and that login is compulsory."],
  ["1:00–2:05", "A game vs the computer", "Choose difficulty, pick numbers, both boards marking, letters lighting, the computer thinking."],
  ["2:05–2:25", "Game over", "Winner popup and the computer's card flipping open."],
  ["2:25–2:40", "History page", "Past games and statistics saved to the database."],
  ["2:40–3:00", "Code / architecture", "React front end, API routes, Postgres, server-side referee, tests. Thank the viewer."],
];

const STEPS: [string, string][] = [
  ["1", "Record the video (max 3 minutes) and upload it to YouTube as public or unlisted — never private."],
  ["2", "Submit the Google form linked from the CS50x final project page."],
  ["3", "Run the submit50 command shown on that page, from inside your project folder."],
  ["4", "Visit cs50.me/cs50x a few minutes later and confirm the submission appears in your gradebook."],
];

export default function SubmitPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-12">
      <PageTitle
        kicker="CS50x · final project"
        title="Submission guide"
        lede="What the graders expect, what still has to be done by hand, and the three-minute script. Specs change between years — always check cs50.harvard.edu/x/project before you submit."
      />

      <section className="mt-12 grid gap-8 sm:grid-cols-2">
        <div>
          <h2 className="border-b border-ink pb-1.5 text-3xl">The three steps</h2>
          <ol className="mt-4">
            {STEPS.map(([n, text]) => (
              <li key={n} className="grid grid-cols-[2.5rem_1fr] gap-x-3 border-b border-rule py-4">
                <span aria-hidden="true" className="font-display text-3xl leading-none text-vermilion">
                  {n}
                </span>
                <p className="text-ink-soft">{text}</p>
              </li>
            ))}
          </ol>
        </div>

        <div>
          <h2 className="border-b border-ink pb-1.5 text-3xl">Video &amp; README</h2>
          <dl className="mt-4 text-sm">
            <div className="border-b border-rule py-3">
              <dt className="smallcaps text-vermilion">Video</dt>
              <dd className="mt-1 text-ink-soft">
                No longer than 3 minutes. Opens with the project title, your name, GitHub and edX
                usernames, city and country, and the recording date — then shows the project working.
              </dd>
            </div>
            <div className="border-b border-rule py-3">
              <dt className="smallcaps text-vermilion">Hosting</dt>
              <dd className="mt-1 text-ink-soft">
                YouTube public or unlisted, or a similar site if YouTube is blocked where you live.
              </dd>
            </div>
            <div className="border-b border-rule py-3">
              <dt className="smallcaps text-vermilion">README.md</dt>
              <dd className="mt-1 text-ink-soft">
                Named exactly README.md in the project folder. Multiple paragraphs: what the project
                is, what each file does, and the design choices you debated and why. Around 750 words
                — short enough to look thin may be read as too simple.
              </dd>
            </div>
            <div className="py-3">
              <dt className="smallcaps text-vermilion">Deadline</dt>
              <dd className="mt-1 text-ink-soft">
                Currently listed as 30 June 2027. Verify it yourself on the live page.
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="border-b border-ink pb-1.5 text-3xl">Three-minute demo script</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left">
            <thead>
              <tr className="border-b border-rule">
                {["Time", "On screen", "Say"].map((h) => (
                  <th key={h} className="smallcaps py-2.5 pr-4 text-warm">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {VIDEO.map(([time, screen, say]) => (
                <tr key={time} className="border-b border-rule align-top">
                  <td className="tnum whitespace-nowrap py-3 pr-4 text-sm">{time}</td>
                  <td className="py-3 pr-4 text-sm font-semibold">{screen}</td>
                  <td className="py-3 text-sm text-ink-soft">{say}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-warm">
          Rehearse twice and time it, record on a clean browser profile, zoom in so text is
          readable, and prepare a nearly finished game on Easy so the demo reaches the winner popup
          inside the time limit. Captions help.
        </p>
      </section>

      <section className="mt-12 border-2 border-vermilion bg-card p-6">
        <h2 className="text-3xl">Before you press submit</h2>
        <ul className="mt-4">
          {CHECKLIST.map(([item, doneInThisRepo]) => (
            <li key={item} className="flex items-start gap-3 border-b border-rule py-3 last:border-0">
              <span
                aria-hidden="true"
                className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center border ${
                  doneInThisRepo ? "border-navy bg-navy text-card" : "border-vermilion text-vermilion"
                }`}
              >
                <svg width="11" height="11" viewBox="0 0 16 16">
                  <path
                    d={doneInThisRepo ? "M3.5 8.5l3 3 6-7" : "M4 8h8"}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className="text-sm text-ink-soft">{item}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-warm">
          Filled squares are already true of this repository; empty squares are yours to finish —
          recording the video, writing the README in your own voice, and running submit50.
        </p>
      </section>

      <section className="mt-10 grid gap-6 sm:grid-cols-2">
        <div>
          <h2 className="text-2xl">Clean the folder</h2>
          <p className="mt-2 text-sm text-ink-soft">
            Delete <code className="tnum">node_modules</code> and any build output, keep{" "}
            <code className="tnum">.gitignore</code> covering them, remove your real{" "}
            <code className="tnum">.env</code> and any database holding real user data, and keep{" "}
            <code className="tnum">.env.example</code> plus the schema so a reviewer can create a
            fresh database.
          </p>
        </div>
        <div>
          <h2 className="text-2xl">Explain every file</h2>
          <p className="mt-2 text-sm text-ink-soft">
            CS50 states that using AI tools is reasonable, but the essence of the work must be
            yours, and staff audit submissions. Be ready to walk through the engine, the referee and
            your design decisions when asked.
          </p>
        </div>
      </section>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/rules" className="btn btn-primary">
          Rules
        </Link>
        <Link href="/play" className="btn btn-ghost">
          Play a game
        </Link>
      </div>
    </div>
  );
}
