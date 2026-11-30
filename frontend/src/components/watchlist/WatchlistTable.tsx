"use client";

import type { EnrichedItem } from "@/lib/hooks/useWatchlist";
import styles from "./WatchlistTable.module.css";

interface WatchlistTableProps {
  items: EnrichedItem[];
  onRemove: (item: EnrichedItem) => void;
}

export function WatchlistTable({ items, onRemove }: WatchlistTableProps) {
  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th className={styles.th}>Ticker</th>
            <th className={styles.th}>Company</th>
            <th className={`${styles.th} ${styles.right}`}>Price</th>
            <th className={`${styles.th} ${styles.right}`}>Change</th>
            <th className={styles.th} aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const pct = item.changePercent ? parseFloat(item.changePercent) : null;
            const isPositive = pct !== null && pct >= 0;
            return (
              <tr key={item.id} className={styles.row}>
                <td className={`${styles.td} ${styles.ticker}`}>{item.symbol}</td>
                <td className={styles.td}>{item.name}</td>
                <td className={`${styles.td} ${styles.right}`}>
                  {item.price ? `$${parseFloat(item.price).toFixed(2)}` : "—"}
                </td>
                <td
                  className={`${styles.td} ${styles.right} ${
                    pct === null ? "" : isPositive ? styles.positive : styles.negative
                  }`}
                >
                  {pct === null
                    ? "—"
                    : `${isPositive ? "+" : ""}${pct.toFixed(2)}%`}
                </td>
                <td className={styles.td}>
                  <button
                    className={styles.removeBtn}
                    onClick={() => onRemove(item)}
                    aria-label={`Remove ${item.symbol}`}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
