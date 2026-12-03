import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { ChatWidget } from "@/components/ai/ChatWidget";
import { AuthProvider } from "@/lib/auth/context";

// Inter is the closest free substitute for Linear's typeface (DESIGN.md, "Note on Font Substitutes").
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "WolfStreet Signal",
  description: "Market intelligence platform for retail investors and fintech learners.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <AuthProvider>
          <Header />
          <main id="main-content" className="main-content">{children}</main>
          <footer className="site-footer">
            <p>WolfStreet Signal — market data for educational purposes only. Not investment advice.</p>
          </footer>
          <ChatWidget />
        </AuthProvider>
      </body>
    </html>
  );
}
