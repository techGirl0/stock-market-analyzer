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
      <h1 className={styles.title}>AI research assistant</h1>
      <p className={styles.subtitle}>
        Choose a stock to ask about. The assistant explains price, risk, volatility and forecast
        scenarios. Educational information only; it does not give personalized investment advice.
      </p>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <label htmlFor="ticker-input" className={styles.label}>
          Ticker symbol
        </label>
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
        {error && (
          <p id="ticker-error" className={styles.error} role="alert">
            ! {error}
          </p>
        )}
        <div className={styles.formFooter}>
          <span className={styles.hint}>Not sure of the ticker? Use Search first.</span>
          <button type="submit" className={styles.sendButton}>
            Start chat
          </button>
        </div>
      </form>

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
