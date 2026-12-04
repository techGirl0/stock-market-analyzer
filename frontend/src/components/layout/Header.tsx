"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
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

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand}>
          <Image
            src="/logo-icon.png"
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
            const isStockChat = isChatRoute(pathname);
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
        </nav>
      </div>
    </header>
  );
}
