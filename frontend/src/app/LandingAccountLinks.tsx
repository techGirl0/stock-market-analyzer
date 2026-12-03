"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth/context";
import styles from "./landing.module.css";

/**
 * Secondary calls to action on the landing page (SCRUM-131). New visitors are
 * invited to register or log in; signed-in users go straight to their watchlist.
 * While the session is still loading nothing is shown, so the links never flicker.
 */
export function LandingAccountLinks() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <div className={styles.accountLinks} aria-hidden="true" />;

  if (isAuthenticated) {
    return (
      <div className={styles.accountLinks}>
        <Link href="/watchlist" className={styles.secondaryButton}>
          Open your watchlist
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.accountLinks}>
      <Link href="/register" className={styles.secondaryButton}>
        Create a free account
      </Link>
      <Link href="/login" className={styles.textLink}>
        Log in
      </Link>
    </div>
  );
}
