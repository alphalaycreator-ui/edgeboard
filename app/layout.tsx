import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EdgeBoard — Is this contest worth entering?",
  description:
    "Expected-value calculator for hackathons, bounties and creator contests: win rate, expected prize and expected hourly return from real submission counts.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
