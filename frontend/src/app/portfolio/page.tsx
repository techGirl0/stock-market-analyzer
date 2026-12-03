"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import { NoticeBar } from "@/components/ui/NoticeBar";
import styles from "./portfolio.module.css";

const MEME_GIF_URL =
  "https://media1.tenor.com/m/aNKgtdT5ymEAAAAd/cat-dance-cat.gif";

export default function PortfolioPage() {
  const [showMeme, setShowMeme] = useState(false);

  useEffect(() => {
    if (!showMeme) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setShowMeme(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showMeme]);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.heading}>Portfolio</h1>
        <span className={styles.badge}>Next semester</span>
      </div>

      <NoticeBar>
        Portfolio tracking arrives next semester — the backend API is already
        live and tested. Until then, track tickers in your watchlist, or press{" "}
        <button
          type="button"
          className={styles.memeButton}
          onClick={() => setShowMeme(true)}
        >
          here
        </button>
      </NoticeBar>

      <EmptyState
        title="Portfolio is coming next semester"
        description="This page is a placeholder for the next semester. Personal portfolio tracking — creating portfolios, managing holdings, and viewing live calculated portfolio value — is scheduled for the next semester. In the meantime, you can track tickers in your watchlist or review the product roadmap."
        action={
          <div className={styles.actions}>
            <Link href="/vision" className={styles.primaryLink}>
              View product vision
            </Link>
            <Link href="/watchlist" className={styles.secondaryLink}>
              Go to watchlist
            </Link>
          </div>
        }
      />

      {showMeme && (
        <div
          className={styles.overlay}
          role="dialog"
          aria-modal="true"
          aria-label="Dancing cat meme"
          onClick={() => setShowMeme(false)}
        >
          <div
            className={styles.modal}
            onClick={(event) => event.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={MEME_GIF_URL}
              alt="Dancing cat meme"
              className={styles.memeImage}
            />
            <button
              type="button"
              className={styles.closeBtn}
              onClick={() => setShowMeme(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
