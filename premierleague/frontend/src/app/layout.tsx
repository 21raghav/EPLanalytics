import type { Metadata } from "next";
import { Inter, Saira_Condensed } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import UpcomingBar from "@/components/UpcomingBar";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const saira = Saira_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Premier League Analytics",
  description: "EPL match predictions and analytics powered by machine learning",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${saira.variable} bg-[var(--bg-primary)]`}>
      <body className="min-h-screen flex flex-col">
        <Navbar />
        <UpcomingBar />
        <main className="max-w-7xl w-full mx-auto px-4 py-8 flex-1">{children}</main>
        <footer className="border-t border-[var(--border)] mt-8">
          <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <span>
              <span className="text-[var(--accent)] font-bold">PL</span> Analytics — powered by machine learning
            </span>
            <span>Data: Fantasy Premier League · 2019–2026</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
