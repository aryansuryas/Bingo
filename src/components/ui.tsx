"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function Field({
  label,
  hint,
  error,
  children,
  htmlFor,
  required,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  htmlFor: string;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="smallcaps flex items-baseline gap-2 text-ink-soft">
        {label}
        {required && <span className="text-vermilion" aria-hidden="true">★</span>}
        {hint && !error && <span className="font-normal normal-case tracking-normal text-warm">{hint}</span>}
      </label>
      {children}
      {error && (
        <p id={`${htmlFor}-error`} role="alert" className="text-sm font-medium text-vermilion-deep">
          {error}
        </p>
      )}
    </div>
  );
}

export function Banner({ tone = "error", children }: { tone?: "error" | "info"; children: ReactNode }) {
  const isError = tone === "error";
  return (
    <div
      role={isError ? "alert" : "status"}
      className={`anim-rise flex items-start gap-2 border px-3 py-2.5 text-sm ${
        isError
          ? "border-vermilion bg-[#fdf1ee] text-vermilion-deep"
          : "border-navy bg-[#eef3f8] text-navy"
      }`}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className="mt-0.5 shrink-0">
        <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d={isError ? "M5 5l6 6M11 5l-6 6" : "M8 4.5v5M8 11.2v.6"} stroke="currentColor" strokeWidth="1.7" />
      </svg>
      <span>{children}</span>
    </div>
  );
}

/** Native <dialog> gives focus trapping, Escape and a backdrop for free. */
export function Dialog({
  open,
  onClose,
  children,
  label,
  dismissable = true,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label: string;
  dismissable?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const handleCancel = (e: Event) => {
      if (!dismissable) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      onClose();
    };
    el.addEventListener("cancel", handleCancel);
    return () => el.removeEventListener("cancel", handleCancel);
  }, [onClose, dismissable]);

  return (
    <dialog ref={ref} className="sheet" aria-label={label}>
      {children}
    </dialog>
  );
}

export function ResultChip({ result }: { result: "win" | "loss" | "draw" }) {
  const map = {
    win: { text: "Win", cls: "bg-navy text-card", icon: "M4 8.5l3 3 5-6" },
    loss: { text: "Loss", cls: "bg-vermilion text-card", icon: "M5 5l6 6M11 5l-6 6" },
    draw: { text: "Draw", cls: "border border-ink bg-cream text-ink", icon: "M4.5 8h7" },
  }[result];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-bold uppercase tracking-[0.14em] ${map.cls}`}>
      <svg width="11" height="11" viewBox="0 0 16 16" aria-hidden="true">
        <path d={map.icon} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      {map.text}
    </span>
  );
}

export function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="tnum text-3xl font-bold leading-none">{value}</span>
      <span className="smallcaps text-warm">{label}</span>
    </div>
  );
}

export function PageTitle({ kicker, title, lede }: { kicker?: string; title: string; lede?: string }) {
  return (
    <div className="flex flex-col gap-2">
      {kicker && <p className="smallcaps text-vermilion">{kicker}</p>}
      <h1 className="text-3xl leading-[1.02] sm:text-4xl">{title}</h1>
      {lede && <p className="max-w-2xl text-sm text-ink-soft sm:text-base">{lede}</p>}
    </div>
  );
}
