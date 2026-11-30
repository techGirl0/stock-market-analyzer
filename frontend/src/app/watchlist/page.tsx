"use client";

import { useState } from "react";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { WatchlistTable } from "@/components/watchlist/WatchlistTable";
import { AddStockDialog } from "@/components/watchlist/AddStockDialog";
import { RemoveConfirmDialog } from "@/components/watchlist/RemoveConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";
import { useWatchlist, type EnrichedItem } from "@/lib/hooks/useWatchlist";
import styles from "./watchlist.module.css";

function WatchlistContent() {
  const { items, isLoading, error, addItem, removeItem } = useWatchlist();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<EnrichedItem | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  async function handleAdd(symbol: string): Promise<string | null> {
    const err = await addItem(symbol);
    if (!err) {
      setSuccessBanner(`${symbol.toUpperCase()} added to your watchlist`);
      setTimeout(() => setSuccessBanner(null), 4000);
    }
    return err;
  }

  async function handleRemoveConfirm() {
    if (!pendingRemove) return;
    await removeItem(pendingRemove.id);
    setPendingRemove(null);
  }

  if (isLoading) {
    return (
      <div className={styles.center}>
        <Spinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.center}>
        <p className={styles.errorText}>{error}</p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.heading}>My watchlist</h1>
        <button className={styles.addBtn} onClick={() => setShowAddDialog(true)}>
          + Add stock
        </button>
      </div>

      {successBanner && (
        <div className={styles.banner} role="status">
          {successBanner}
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState
          title="Your watchlist is empty"
          description="Add stocks to track their prices and performance."
          action={
            <button
              className={styles.addBtn}
              onClick={() => setShowAddDialog(true)}
            >
              + Add your first stock
            </button>
          }
        />
      ) : (
        <WatchlistTable items={items} onRemove={setPendingRemove} />
      )}

      {showAddDialog && (
        <AddStockDialog
          onAdd={handleAdd}
          onClose={() => setShowAddDialog(false)}
        />
      )}

      {pendingRemove && (
        <RemoveConfirmDialog
          symbol={pendingRemove.symbol}
          onConfirm={() => void handleRemoveConfirm()}
          onCancel={() => setPendingRemove(null)}
        />
      )}
    </div>
  );
}

export default function WatchlistPage() {
  return (
    <AuthGuard>
      <WatchlistContent />
    </AuthGuard>
  );
}
