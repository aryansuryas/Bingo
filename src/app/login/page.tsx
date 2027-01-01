"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Banner, Field } from "@/components/ui";
import { api, ApiClientError, type PublicUser } from "@/lib/client";

const safeNext = (raw: string | null) =>
  raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";

export default function LoginPage() {
  const { user, loading, setUser } = useAuth();
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Read the intended destination at the moment we need it, so no state has to
  // be synchronously updated inside an effect.
  const destination = () => safeNext(new URLSearchParams(window.location.search).get("next"));

  useEffect(() => {
    if (!loading && user) router.replace(destination());
  }, [loading, user, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!identifier.trim() || !password) {
      setError("Enter your username (or email) and password");
      return;
    }
    setBusy(true);
    try {
      await api("/api/auth/login", {
        method: "POST",
        body: { identifier: identifier.trim(), password },
      });
      const me = await api<{ user: PublicUser }>("/api/auth/me");
      setUser(me.user);
      router.replace(destination());
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not log in");
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <div className="flex flex-col justify-center px-6 py-14 sm:px-12">
        <div className="mx-auto w-full max-w-md">
          <Link href="/" className="smallcaps text-vermilion">
            ← Back to the hall
          </Link>
          <p className="smallcaps mt-8 text-warm">CS50x final project</p>
          <h1 className="mt-2 text-6xl leading-[0.85] sm:text-7xl">
            Bingo
            <span className="tnum block text-2xl font-bold tracking-[0.3em] text-vermilion sm:text-3xl">
              1—25
            </span>
          </h1>
          <p className="mt-4 max-w-sm text-ink-soft">
            Five completed lines spell B-I-N-G-O. Log in to pick up your cards.
          </p>

          <form onSubmit={submit} className="mt-8 flex flex-col gap-5" noValidate>
            {error && <Banner>{error}</Banner>}

            <Field label="Username or email" htmlFor="identifier" required>
              <input
                id="identifier"
                className="input"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                aria-invalid={Boolean(error)}
              />
            </Field>

            <Field label="Password" htmlFor="password" required>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="input pr-20"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={Boolean(error)}
                />
                <button
                  type="button"
                  className="smallcaps absolute inset-y-0 right-3 text-vermilion"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </Field>

            <button type="submit" className="btn btn-primary w-full" disabled={busy}>
              {busy ? "Logging in…" : "Log in"}
            </button>
          </form>

          <p className="mt-6 text-sm text-ink-soft">
            No card yet?{" "}
            <Link href="/register" className="font-semibold text-vermilion underline underline-offset-4">
              Create an account
            </Link>
          </p>
        </div>
      </div>

      <div className="relative hidden overflow-hidden border-l border-ink bg-navy lg:block">
        <Image
          src="/images/dauber.svg"
          alt="An illustration of a bingo card with red ink marks and a dauber"
          fill
          priority
          unoptimized
          sizes="50vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/40 to-transparent" />
        <blockquote className="absolute inset-x-0 bottom-0 p-10 text-card">
          <p className="font-display text-3xl leading-tight tracking-wide">
            Call a number.<br />It marks both cards.
          </p>
          <footer className="smallcaps mt-3 text-[#9fc0dd]">
            The computer&apos;s card stays sealed until the end
          </footer>
        </blockquote>
      </div>
    </div>
  );
}
