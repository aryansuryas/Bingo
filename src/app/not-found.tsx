import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-start gap-6 px-5 py-24">
      <p className="tnum text-sm tracking-[0.3em] text-vermilion">ERROR 404</p>
      <h1 className="text-6xl leading-[0.9] sm:text-7xl">
        That number
        <span className="block text-warm">was never called</span>
      </h1>
      <p className="max-w-md text-ink-soft">
        The page you asked for is not on this card. Try the hall instead — the rules, your history or
        a fresh game.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href="/" className="btn btn-primary">
          Home
        </Link>
        <Link href="/rules" className="btn btn-ghost">
          Rules
        </Link>
        <Link href="/play" className="btn btn-ghost">
          New game
        </Link>
      </div>
    </div>
  );
}
