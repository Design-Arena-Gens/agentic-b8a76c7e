import "../styles/globals.css";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata = {
  title: "Jarvis-like Voice Agent",
  description: "Voice AI for daily tasks and catalog automation",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="container">
          <nav className="nav">
            <Link href="/">Home</Link>
            <Link href="/catalog">Catalog Assistant</Link>
          </nav>
          {children}
        </div>
      </body>
    </html>
  );
}
