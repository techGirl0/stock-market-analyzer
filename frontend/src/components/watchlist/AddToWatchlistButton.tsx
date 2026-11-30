"use client";

import { useState } from "react";
import { AddStockDialog } from "./AddStockDialog";
import styles from "./AddToWatchlistButton.module.css";

interface AddToWatchlistButtonProps {
  onAdd: (symbol: string) => Promise<string | null>;
}

export function AddToWatchlistButton({ onAdd }: AddToWatchlistButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button className={styles.button} onClick={() => setOpen(true)}>
        + Add to watchlist
      </button>
      {open && (
        <AddStockDialog onAdd={onAdd} onClose={() => setOpen(false)} />
      )}
    </>
  );
}
