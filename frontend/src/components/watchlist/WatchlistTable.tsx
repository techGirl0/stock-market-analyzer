"use client";

import Link from "next/link";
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
            <th className={`${styles.th} ${styles.actions}`} aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const change = formatChange(item.changePercent);
            const href = `/stocks/${encodeURIComponent(item.symbol)}`;
            return (
              <tr key={item.id} className={styles.row}>
                <td className={`${styles.td} ${styles.ticker}`}>
                  <Link
                    href={href}
                    className={styles.stockLink}
                    aria-label={`Open ${item.symbol} dashboard`}
                  >
                    {item.symbol}
                  </Link>
                </td>
                <td className={`${styles.td} ${styles.company}`}>
                  <Link href={href} className={styles.stockLink}>
                    {item.name}
                  </Link>
                </td>
                <td className={`${styles.td} ${styles.right}`}>
                  {formatPrice(item.price, item.currency)}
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
                <td className={`${styles.td} ${styles.actions}`}>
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
