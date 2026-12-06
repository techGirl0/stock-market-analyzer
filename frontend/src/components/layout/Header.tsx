"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth/context";
import { isChatRoute } from "@/lib/routes";
import { AccountMenu } from "./AccountMenu";
import styles from "./Header.module.css";

const NAV_LINKS = [
  { label: "Search", href: "/search" },
  { label: "Watchlist", href: "/watchlist" },
  { label: "Portfolio", href: "/portfolio" },
  { label: "AI Chat", href: "/ai-chat" },
  { label: "Vision", href: "/vision" },
] as const;

export function Header() {
  const pathname = usePathname();
  const { isAuthenticated, isLoading } = useAuth();
  const isStockChat = isChatRoute(pathname);
  const showSignIn = !isLoading && !isAuthenticated;
  const isAuthPage = pathname === "/login" || pathname === "/register";

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand}>
          <Image
            src="/logo-emblem.png"
            alt=""
            width={28}
            height={28}
            className={styles.brandLogo}
            priority
          />
          WolfStreet Signal
        </Link>
        <nav className={styles.nav} aria-label="Main navigation">
          {NAV_LINKS.map(({ label, href }) => {
            const isActive =
              href === "/search"
                ? pathname === "/search" || (pathname.startsWith("/stocks/") && !isStockChat)
                : href === "/ai-chat"
                  ? pathname.startsWith(href) || isStockChat
                  : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`${styles.navLink} ${isActive ? styles.navLinkActive : ""}`}
                aria-current={isActive ? "page" : undefined}
              >
                {label}
              </Link>
            );
          })}
          {/* Session slot (SCRUM-141): account menu when signed in, a sign-in
              link otherwise, nothing while the session is still loading. */}
          {isAuthenticated && <AccountMenu />}
          {showSignIn && (
            <Link
              href="/login"
              className={`${styles.navLink} ${isAuthPage ? styles.navLinkActive : ""}`}
              aria-current={isAuthPage ? "page" : undefined}
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
