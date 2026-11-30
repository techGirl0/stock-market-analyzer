"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import styles from "../stocks/[symbol]/chat/chat.module.css";

/** Tickers like AAPL, BRK.B or RDS-A. */
const TICKER_PATTERN = /^[A-Z][A-Z0-9.-]{0,9}$/;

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
      setError("Enter a ticker symbol, for example AAPL or MSFT.");
      return;
    }
    router.push(`/stocks/${encodeURIComponent(symbol)}/chat`);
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
    </div>
  );
}
