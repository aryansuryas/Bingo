import Link from "next/link";
import { PageTitle } from "@/components/ui";

const SECTIONS = [
  {
    title: "Account information",
    body: "When you register, we store your full name, username, email address, country, optional avatar colour, and account creation date so you can sign in and access your profile.",
  },
  {
    title: "Game history",
    body: "Your completed and abandoned games — including difficulty level, line counts, calls, and timestamps — are saved strictly to your account so you can review your history and statistics.",
  },
  {
    title: "Security & cookies",
    body: "Passwords are stored only as cryptographic hashes and never in plain text. An essential HttpOnly session cookie keeps you logged in while you play. We do not use advertising or third-party tracking cookies.",
  },
  {
    title: "Data access",
    body: "Each player can only view their own profile, active game, and game history. Your information is not sold or shared with external marketing services.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-10 sm:px-5">
      <PageTitle
        title="Privacy Policy"
        lede="How your account information and game records are used and protected."
      />

      <div className="divide-y divide-rule border-t border-ink">
        {SECTIONS.map((section) => (
          <section key={section.title} className="py-5">
            <h2 className="text-xl text-ink">{section.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{section.body}</p>
          </section>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/" className="btn btn-primary !min-h-10 !px-4">
          Home
        </Link>
        <Link href="/rules" className="btn btn-ghost !min-h-10 !px-4">
          Rules
        </Link>
      </div>
    </div>
  );
}
