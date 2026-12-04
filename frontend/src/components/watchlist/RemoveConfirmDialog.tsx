"use client";

import { useEffect, useRef } from "react";
import { useFocusTrap } from "@/lib/hooks/useFocusTrap";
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
  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap(dialogRef, onCancel);

  // Focus the first button ("No", the safe choice) on mount.
  useEffect(() => {
    dialogRef.current
      ?.querySelector<HTMLElement>("button:not([disabled])")
      ?.focus();
  }, []);

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="remove-dialog-title"
      ref={dialogRef}
    >
      <div className={styles.dialog}>
        <h2 id="remove-dialog-title" className={styles.heading}>
          Remove {symbol}?
        </h2>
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
