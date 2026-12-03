"use client";

import type { EnrichedItem } from "@/lib/hooks/useWatchlist";
import { formatChange, formatPrice } from "@/lib/format";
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
            <th className={`${styles.th} ${styles.company}`}>Company</th>
            <th className={`${styles.th} ${styles.right}`}>Price</th>
            <th className={`${styles.th} ${styles.right}`}>Change</th>
            <th className={styles.th} aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const change = formatChange(item.changePercent);
            return (
              <tr key={item.id} className={styles.row}>
                <td className={`${styles.td} ${styles.ticker}`}>{item.symbol}</td>
                <td className={`${styles.td} ${styles.company}`}>{item.name}</td>
                <td className={`${styles.td} ${styles.right}`}>
                  {formatPrice(item.price)}
                </td>
                <td
                  className={`${styles.td} ${styles.right} ${
                    change?.direction === "up"
                      ? styles.positive
                      : change?.direction === "down"
                        ? styles.negative
                        : ""
                  }`}
                >
                  {change ? change.text : "—"}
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
