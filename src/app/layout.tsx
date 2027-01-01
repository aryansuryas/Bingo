import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Bingo (1–25)",
  description:
    "A turn-based 5×5 Bingo game for numbers 1 to 25. Every number you call marks both boards; five completed lines spell B-I-N-G-O. Play the computer on easy, medium or hard.",
};

const fontHref =
  "https://fonts.googleapis.com/css2?family=Bungee&family=Montserrat:wght@800&family=Work+Sans:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href={fontHref} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        <AuthProvider>
          <AppShell>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}
