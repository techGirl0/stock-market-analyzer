"use client";

import styles from "./RemoveConfirmDialog.module.css";

interface RemoveConfirmDialogProps {
  symbol: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function RemoveConfirmDialog({
  symbol,
  onConfirm,
  onCancel,
}: RemoveConfirmDialogProps) {
  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={`Remove ${symbol}`}
    >
      <div className={styles.dialog}>
        <h2 className={styles.heading}>Remove {symbol}?</h2>
        <p className={styles.body}>
          Remove <strong>{symbol}</strong> from your watchlist?
        </p>
        <div className={styles.actions}>
          <button
            type="button"
            className={`${styles.button} ${styles.no}`}
            onClick={onCancel}
          >
            No
          </button>
          <button
            type="button"
            className={`${styles.button} ${styles.yes}`}
            onClick={onConfirm}
          >
            Yes
          </button>
        </div>
      </div>
    </div>
  );
}
