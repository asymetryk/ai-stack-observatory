import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Stack Observatory",
  description:
    "Know what exists, know what you already have, understand the overlap, and know what is worth your attention.",
  openGraph: {
    title: "AI Stack Observatory",
    description: "Decision intelligence for your AI stack. Paste a URL. Get a recommendation.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
