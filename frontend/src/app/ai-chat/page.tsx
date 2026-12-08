"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { TICKER_ERROR, TICKER_PATTERN } from "@/lib/ticker";
import styles from "./ai-chat.module.css";

const POPULAR_TICKERS = ["AAPL", "MSFT", "NVDA", "TSLA", "AMZN", "GOOGL"] as const;

/**
 * The assistant always answers about one stock, so this page only asks which
 * one and then opens /stocks/{symbol}/chat.
 */
export default function AiChatPage() {
  const router = useRouter();
  const [ticker, setTicker] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const symbol = ticker.trim().toUpperCase();
    if (!TICKER_PATTERN.test(symbol)) {
      setError(TICKER_ERROR);
      return;
    }
    router.push(`/stocks/${encodeURIComponent(symbol)}/chat?from=ai-chat`);
  }

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.heroPill}>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--primary-hover)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
          </svg>
          <span>AI Research Assistant</span>
        </div>
        <h1 className={styles.title}>Which stock would you like to research?</h1>
        <p className={styles.subtitle}>
          Choose a stock to ask about price, risk, volatility, scenarios, or company context.
          <br />
          Educational research only — no code, off-topic tasks, or buy/sell advice.
        </p>
      </div>

      <div className={styles.card}>
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <label htmlFor="ticker-input" className={styles.label}>
            Ticker symbol
          </label>
          <div className={styles.inputRow}>
            <div className={styles.inputWrap}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={styles.searchIcon}
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                id="ticker-input"
                className={styles.input}
                value={ticker}
                onChange={(e) => {
                  setTicker(e.target.value);
                  setError(null);
                }}
                placeholder="AAPL"
                autoComplete="off"
                autoCapitalize="characters"
                maxLength={10}
                aria-invalid={error !== null}
                aria-describedby={error ? "ticker-error" : undefined}
              />
            </div>
            <button type="submit" className={styles.sendButton}>
              Start chat →
            </button>
          </div>
          {error && (
            <p id="ticker-error" className={styles.error} role="alert">
              ! {error}
            </p>
          )}
          <p className={styles.hint}>
            Not sure of the ticker?{" "}
            <Link href="/search" className={styles.searchLink}>
              Use Search first.
            </Link>
          </p>
        </form>
      </div>

      <div className={styles.popular}>
        <p className={styles.popularLabel}>Popular tickers</p>
        <div className={styles.chips}>
          {POPULAR_TICKERS.map((symbol) => (
            <Link
              key={symbol}
              href={`/stocks/${symbol}/chat?from=ai-chat`}
              className={styles.chip}
            >
              {symbol}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
