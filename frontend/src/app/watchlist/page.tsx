"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { WatchlistTable } from "@/components/watchlist/WatchlistTable";
import { AddStockDialog } from "@/components/watchlist/AddStockDialog";
import { RemoveConfirmDialog } from "@/components/watchlist/RemoveConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { LoadingState } from "@/components/feedback/LoadingState";
import { MessageBox } from "@/components/feedback/MessageBox";
import { useWatchlist, type EnrichedItem } from "@/lib/hooks/useWatchlist";
import styles from "./watchlist.module.css";

function WatchlistContent() {
  const { items, isLoading, error, addItem, removeItem, refresh } = useWatchlist();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<EnrichedItem | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  // The stock dashboard links here as /watchlist?add=SYMBOL to pre-fill the add dialog.
  const searchParams = useSearchParams();
  const router = useRouter();
  const presetSymbol = searchParams.get("add");
  useEffect(() => {
    if (presetSymbol) setShowAddDialog(true);
  }, [presetSymbol]);

  function clearPreset() {
    if (presetSymbol) router.replace("/watchlist", { scroll: false });
  }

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
    return <LoadingState label="Loading your watchlist…" />;
  }

  if (error) {
    return (
      <MessageBox
        variant="error"
        title="Your watchlist could not be loaded"
        message={error}
        actionLabel="Try again"
        onAction={refresh}
      />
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
          onClose={() => {
            setShowAddDialog(false);
            clearPreset();
          }}
          initialSymbol={presetSymbol ?? undefined}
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
      {/* useSearchParams needs a Suspense boundary during static rendering. */}
      <Suspense fallback={<LoadingState label="Loading your watchlist…" />}>
        <WatchlistContent />
      </Suspense>
    </AuthGuard>
  );
}
