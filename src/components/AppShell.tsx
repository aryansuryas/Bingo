"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "./AuthProvider";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/play", label: "New game" },
  { href: "/history", label: "History" },
  { href: "/rules", label: "Rules" },
];

const FOOTER_LINKS = [
  ...LINKS,
  { href: "/privacy", label: "Privacy Policy" },
];

const fmtMemberDate = (d: string) =>
  new Date(d).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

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

function AccountMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!user) {
    return (
      <Link href="/login" className="btn btn-primary !min-h-9 !px-4 !py-1.5">
        Log in
      </Link>
    );
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account profile"
        className="flex items-center gap-2 rounded-sm border border-rule bg-card px-2 py-1 text-left transition-colors hover:border-ink focus-visible:border-ink"
      >
        <span
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold text-card"
          style={{ background: user.avatarColor || "#16324f" }}
          aria-hidden="true"
        >
          {user.fullName.charAt(0).toUpperCase()}
        </span>
        <span className="hidden text-sm font-semibold leading-none text-ink sm:inline">
          {user.username}
        </span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 16 16"
          aria-hidden="true"
          className={`shrink-0 text-ink-soft transition-transform duration-150 ${open ? "rotate-180" : ""}`}
        >
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Profile details"
          className="anim-rise absolute right-0 z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] border border-ink bg-card shadow-lg"
        >
          <div className="flex items-center gap-3 border-b border-rule bg-cream/60 px-4 py-3">
            <span
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold text-card"
              style={{ background: user.avatarColor || "#16324f" }}
              aria-hidden="true"
            >
              {user.fullName.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{user.fullName}</p>
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-navy">
                <svg width="11" height="11" viewBox="0 0 16 16" aria-hidden="true">
                  <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M5 8.2l2 2 4-4.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Active Member
              </p>
            </div>
          </div>

          <dl className="divide-y divide-rule px-4 py-1 text-sm">
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-warm">Username</dt>
              <dd className="tnum truncate text-right font-medium text-ink">{user.username}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-warm">Email</dt>
              <dd className="truncate text-right text-ink-soft" title={user.email}>
                {user.email}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-warm">Country</dt>
              <dd className="truncate text-right text-ink-soft">{user.country}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2.5">
              <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-warm">Member since</dt>
              <dd className="tnum text-right text-ink-soft">{fmtMemberDate(user.createdAt)}</dd>
            </div>
          </dl>

          <div className="border-t border-rule px-4 py-3">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                void logout();
              }}
              className="btn btn-ghost w-full !min-h-9 !px-3 !py-1.5"
            >
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAuthPage = pathname === "/login" || pathname === "/register";

  return (
    <div className="flex min-h-screen flex-col">
      {!isAuthPage && (
        <header className="sticky top-0 z-40 border-b border-ink bg-cream">
          <div className="mx-auto flex max-w-6xl items-center gap-x-5 gap-y-2 px-4 py-2.5 sm:px-5 sm:py-3">
            <Link href="/" className="flex shrink-0 items-center" aria-label="Home">
              <Mark />
            </Link>

            <nav className="min-w-0 overflow-x-auto" aria-label="Main">
              <ul className="flex items-center gap-4 sm:gap-5">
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

            <div className="ml-auto flex shrink-0 items-center">
              <AccountMenu />
            </div>
          </div>
        </header>
      )}

      <main className="flex-1">{children}</main>

      {!isAuthPage && (
        <footer className="mt-12 border-t border-rule bg-cream-deep/60">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 text-xs text-ink-soft sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="font-medium text-ink-soft">
              &copy; {new Date().getFullYear()} Bingo
            </p>
            <nav aria-label="Footer">
              <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {FOOTER_LINKS.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="text-ink-soft underline-offset-4 transition-colors hover:text-vermilion hover:underline"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </footer>
      )}
    </div>
  );
}
