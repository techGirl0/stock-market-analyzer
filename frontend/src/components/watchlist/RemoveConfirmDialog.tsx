"use client";

import { useEffect, useRef } from "react";
import styles from "./RemoveConfirmDialog.module.css";

interface RemoveConfirmDialogProps {
  symbol: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const FOCUSABLE = 'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

export function RemoveConfirmDialog({
  symbol,
  onConfirm,
  onCancel,
}: RemoveConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Restore focus to trigger element when dialog closes.
  useEffect(() => {
    const trigger = document.activeElement as HTMLElement | null;
    return () => { trigger?.focus(); };
  }, []);

  // Focus first button on mount; trap focus; handle Escape.
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const nodes = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE));
    nodes[0]?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") { onCancel(); return; }
      if (e.key !== "Tab") return;
      const current = Array.from(el!.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!current.length) return;
      const first = current[0];
      const last = current[current.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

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
