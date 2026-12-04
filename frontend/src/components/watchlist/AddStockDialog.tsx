"use client";

import { useRef, useState } from "react";
import { useFocusTrap } from "@/lib/hooks/useFocusTrap";
import styles from "./AddStockDialog.module.css";

interface AddStockDialogProps {
  onAdd: (symbol: string) => Promise<string | null>;
  onClose: () => void;
  /** Pre-filled symbol, e.g. from the /watchlist?add=SYMBOL dashboard link. */
  initialSymbol?: string;
}

export function AddStockDialog({ onAdd, onClose, initialSymbol }: AddStockDialogProps) {
  const [symbol, setSymbol] = useState(initialSymbol ?? "");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap(dialogRef, onClose);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = symbol.trim();
    if (!trimmed) {
      setError("Enter a ticker symbol");
      return;
    }
    setError(null);
    setLoading(true);
    const err = await onAdd(trimmed);
    setLoading(false);
    if (err) {
      setError(err);
    } else {
      onClose();
    }
  }

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-stock-title"
      ref={dialogRef}
    >
      <div className={styles.dialog}>
        <h2 id="add-stock-title" className={styles.heading}>Add stock</h2>
        <form onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label htmlFor="ticker" className={styles.label}>
              Ticker symbol
            </label>
            <input
              id="ticker"
              type="text"
              className={styles.input}
              placeholder="e.g. AAPL"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              autoFocus
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          <div className={styles.actions}>
            <button
              type="button"
              className={`${styles.button} ${styles.cancel}`}
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`${styles.button} ${styles.add}`}
              disabled={loading || !symbol.trim()}
            >
              {loading ? "Adding…" : "Add"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
