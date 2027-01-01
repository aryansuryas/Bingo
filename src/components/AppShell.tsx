"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "./AuthProvider";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/play", label: "New game" },
  { href: "/history", label: "History" },
  { href: "/rules", label: "Rules" },
];

function Mark() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true" className="shrink-0">
      <rect x="1.5" y="1.5" width="31" height="31" fill="#fdfbf6" stroke="#16130f" strokeWidth="1.5" />
      <path d="M1.5 8.5h31M1.5 15.5h31M1.5 22.5h31M8.5 1.5v31M15.5 1.5v31M22.5 1.5v31" stroke="#ddd2bf" strokeWidth="1" />
      <rect x="9.5" y="9.5" width="5" height="5" fill="#d33c1f" />
      <rect x="16.5" y="16.5" width="5" height="5" fill="#d33c1f" />
      <rect x="23.5" y="9.5" width="5" height="5" fill="#16324f" />
    </svg>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const isAuthPage = pathname === "/login" || pathname === "/register";

  return (
    <div className="flex min-h-screen flex-col">
      {!isAuthPage && (
        <header className="sticky top-0 z-40 border-b border-ink bg-cream/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
            <Link href="/" className="flex items-center gap-2.5" aria-label="Bingo 1 to 25, home">
              <Mark />
              <span className="flex flex-col leading-none">
                <span className="font-display text-xl tracking-wide">Bingo</span>
                <span className="tnum text-[10px] tracking-[0.3em] text-warm">1—25</span>
              </span>
            </Link>

            <nav className="order-3 w-full overflow-x-auto md:order-none md:w-auto" aria-label="Main">
              <ul className="flex items-center gap-5">
                {LINKS.map((l) => {
                  const active = pathname === l.href;
                  return (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className={`smallcaps whitespace-nowrap border-b-2 pb-0.5 pt-1 transition-colors ${
                          active
                            ? "border-vermilion text-ink"
                            : "border-transparent text-ink-soft hover:text-vermilion"
                        }`}
                        aria-current={active ? "page" : undefined}
                      >
                        {l.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="ml-auto flex items-center gap-3">
              {user ? (
                <>
                  <span className="hidden items-center gap-2 sm:flex">
                    <span
                      className="grid h-8 w-8 place-items-center rounded-full text-xs font-bold text-card"
                      style={{ background: user.avatarColor || "#16324f" }}
                      aria-hidden="true"
                    >
                      {user.fullName.charAt(0).toUpperCase()}
                    </span>
                    <span className="flex flex-col leading-tight">
                      <span className="text-sm font-semibold">{user.username}</span>
                      <span className="smallcaps text-warm">{user.country}</span>
                    </span>
                  </span>
                  <button type="button" onClick={() => void logout()} className="btn btn-ghost !min-h-9 !px-3 !py-1.5">
                    Log out
                  </button>
                </>
              ) : (
                <Link href="/login" className="btn btn-primary !min-h-9 !px-4 !py-1.5">
                  Log in
                </Link>
              )}
            </div>
          </div>
        </header>
      )}

      <main className="flex-1">{children}</main>

      {!isAuthPage && (
        <footer className="mt-16 border-t border-rule bg-cream-deep/60">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 text-xs text-ink-soft sm:flex-row sm:items-center sm:justify-between">
            <p className="smallcaps text-warm">
              Bingo (1–25) · CS50x final project ·{" "}
              <Link href="/submit" className="text-vermilion underline underline-offset-4">
                submission guide
              </Link>
            </p>
            <p>
              The server is the referee. The computer&apos;s card stays sealed until the game ends.
            </p>
          </div>
        </footer>
      )}
    </div>
  );
}
