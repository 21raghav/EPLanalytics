import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import UpcomingBar from "@/components/UpcomingBar";

export const metadata: Metadata = {
  title: "Premier League Analytics",
  description: "EPL match predictions and analytics powered by machine learning",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <Navbar />
        <UpcomingBar />
        <main className="max-w-7xl mx-auto px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
