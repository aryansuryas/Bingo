"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { Banner, Field } from "@/components/ui";
import { api, ApiClientError, type PublicUser } from "@/lib/client";
import { COUNTRIES, registerSchema } from "@/lib/validation";

const SWATCHES = ["#D33C1F", "#16324F", "#B98B2E", "#2F6F4E", "#6A3FA0", "#16130F"];

type Form = {
  fullName: string;
  username: string;
  email: string;
  password: string;
  country: string;
  dateOfBirth: string;
  avatarColor: string;
};

const EMPTY: Form = {
  fullName: "",
  username: "",
  email: "",
  password: "",
  country: "",
  dateOfBirth: "",
  avatarColor: SWATCHES[0],
};

export default function RegisterPage() {
  const { user, loading, setUser } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace("/");
  }, [loading, user, router]);

  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBanner(null);

    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) {
      const next: typeof errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof Form;
        if (!next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await api("/api/auth/register", { method: "POST", body: parsed.data });
      const me = await api<{ user: PublicUser }>("/api/auth/me");
      setUser(me.user);
      router.replace("/");
    } catch (err) {
      const field = err instanceof ApiClientError ? err.extra.field : undefined;
      if (err instanceof ApiClientError && typeof field === "string" && field in EMPTY) {
        // Show the server's complaint next to the field it is about.
        setErrors({ [field]: err.message });
      } else {
        setBanner(err instanceof ApiClientError ? err.message : "Could not create the account");
      }
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.15fr_0.85fr]">
      <div className="flex flex-col px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-xl">
          <Link href="/" className="smallcaps text-vermilion">
            ← Back to the hall
          </Link>
          <p className="smallcaps mt-8 text-warm">Registration · every field is saved</p>
          <h1 className="mt-2 text-5xl leading-[0.9] sm:text-6xl">Take a seat</h1>

          <form onSubmit={submit} className="mt-8 flex flex-col gap-5" noValidate>
            {banner && <Banner>{banner}</Banner>}

            <Field label="Full name" htmlFor="fullName" required error={errors.fullName}>
              <input
                id="fullName"
                className="input"
                value={form.fullName}
                onChange={set("fullName")}
                aria-invalid={Boolean(errors.fullName)}
                placeholder="Ada Lovelace"
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="Username"
                htmlFor="username"
                required
                hint="3–20 letters, digits, _"
                error={errors.username}
              >
                <input
                  id="username"
                  className="input tnum"
                  value={form.username}
                  onChange={set("username")}
                  aria-invalid={Boolean(errors.username)}
                  autoComplete="username"
                />
              </Field>
              <Field label="Email" htmlFor="email" required error={errors.email}>
                <input
                  id="email"
                  type="email"
                  className="input"
                  value={form.email}
                  onChange={set("email")}
                  aria-invalid={Boolean(errors.email)}
                  autoComplete="email"
                />
              </Field>
            </div>

            <Field
              label="Password"
              htmlFor="password"
              hint="at least 10 characters"
              required
              error={errors.password}
            >
              <input
                id="password"
                type="password"
                className="input"
                value={form.password}
                onChange={set("password")}
                aria-invalid={Boolean(errors.password)}
                autoComplete="new-password"
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Country" htmlFor="country" required error={errors.country}>
                <select
                  id="country"
                  className="input"
                  value={form.country}
                  onChange={set("country")}
                  aria-invalid={Boolean(errors.country)}
                >
                  <option value="">Choose…</option>
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Date of birth" htmlFor="dob" hint="optional" error={errors.dateOfBirth}>
                <input
                  id="dob"
                  type="date"
                  className="input tnum"
                  value={form.dateOfBirth}
                  onChange={set("dateOfBirth")}
                  aria-invalid={Boolean(errors.dateOfBirth)}
                />
              </Field>
            </div>

            <fieldset>
              <legend className="smallcaps mb-2 text-ink-soft">Avatar colour · optional</legend>
              <div className="flex flex-wrap items-center gap-2.5">
                {SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Avatar colour ${c}`}
                    aria-pressed={form.avatarColor === c}
                    onClick={() => setForm((f) => ({ ...f, avatarColor: c }))}
                    className={`h-9 w-9 border-2 transition-transform ${
                      form.avatarColor === c ? "scale-110 border-ink" : "border-transparent"
                    }`}
                    style={{ background: c }}
                  />
                ))}
                <label className="ml-2 flex items-center gap-2 text-sm text-ink-soft">
                  Custom
                  <input
                    type="color"
                    value={form.avatarColor}
                    onChange={set("avatarColor")}
                    className="h-9 w-12 border border-rule bg-card"
                    aria-label="Custom avatar colour"
                  />
                </label>
              </div>
            </fieldset>

            <button type="submit" className="btn btn-primary w-full" disabled={busy}>
              {busy ? "Creating account…" : "Create account & log in"}
            </button>
          </form>

          <p className="mt-6 text-sm text-ink-soft">
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-vermilion underline underline-offset-4">
              Log in
            </Link>
          </p>
        </div>
      </div>

      <div className="relative hidden overflow-hidden border-l border-ink bg-cream-deep lg:block">
        <Image
          src="/images/dauber.svg"
          alt="An illustration of a bingo card with red ink marks and a dauber"
          fill
          unoptimized
          sizes="40vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#16130f]/85 via-transparent to-transparent" />
        <p className="smallcaps absolute inset-x-0 bottom-0 p-8 text-card">
          Passwords are stored only as bcrypt hashes · sessions live in an HttpOnly cookie
        </p>
      </div>
    </div>
  );
}
