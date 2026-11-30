"use client";

import { useState } from "react";
import { NoticeBar } from "@/components/ui/NoticeBar";
import styles from "./search.module.css";

export default function SearchPage() {
  const [query, setQuery] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>Search stocks</h1>
      <form onSubmit={handleSubmit} className={styles.searchRow}>
        <input
          type="search"
          className={styles.input}
          placeholder="Ticker or company name"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search for a stock"
        />
        <button type="submit" className={styles.button} disabled={!query.trim()}>
          Search
        </button>
      </form>
      <p className={styles.hint}>e.g. AAPL, MSFT, Apple Inc.</p>
      <NoticeBar>
        WolfStreet Signal provides market data and analysis for educational purposes only.
        Nothing here constitutes financial advice.
      </NoticeBar>
    </div>
  );
}
