"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth/context";
import { isChatRoute } from "@/lib/routes";
import styles from "./Header.module.css";

const NAV_LINKS = [
  { label: "Search", href: "/search" },
  { label: "Watchlist", href: "/watchlist" },
  { label: "Portfolio", href: "/portfolio" },
  { label: "AI Chat", href: "/ai-chat" },
  { label: "Account", href: "/account" },
  { label: "Vision", href: "/vision" },
] as const;

export function Header() {
  const pathname = usePathname();
  const { isAuthenticated, isLoading } = useAuth();
  const isStockChat = isChatRoute(pathname);
  const showSignIn = !isLoading && !isAuthenticated;

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand}>
          <Image
            src="/logo-emblem.png"
            alt=""
            width={32}
            height={32}
            className={styles.brandLogo}
            priority
          />
          WolfStreet Signal
        </Link>
        <nav className={styles.nav} aria-label="Main navigation">
          {NAV_LINKS.map(({ label, href }) => {
            const isAccountLink = href === "/account";
            const targetHref = isAccountLink && showSignIn ? "/login" : href;
            const targetLabel = isAccountLink && showSignIn ? "Sign in" : label;
            const isActive =
              href === "/search"
                ? pathname === "/search" || (pathname.startsWith("/stocks/") && !isStockChat)
                : href === "/ai-chat"
                  ? pathname.startsWith(href) || isStockChat
                  : isAccountLink && showSignIn
                    ? pathname === "/login" || pathname === "/register"
                    : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={targetHref}
                className={`${styles.navLink} ${isActive ? styles.navLinkActive : ""}`}
                aria-current={isActive ? "page" : undefined}
                aria-label={isAccountLink && isAuthenticated ? "Account (signed in)" : undefined}
              >
                {isAccountLink && isAuthenticated && (
                  <span className={styles.statusDot} aria-hidden="true" />
                )}
                {targetLabel}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
