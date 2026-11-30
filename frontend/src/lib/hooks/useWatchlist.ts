"use client";

import { useCallback, useEffect, useState } from "react";
import { authApiClient } from "@/lib/api/authClient";
import { apiClient } from "@/lib/api/client";

export interface EnrichedItem {
  id: string;
  symbol: string;
  name: string;
  price: string | null;
  changePercent: string | null;
}

export interface WatchlistState {
  watchlistId: string | null;
  items: EnrichedItem[];
  isLoading: boolean;
  error: string | null;
  addItem: (symbol: string) => Promise<string | null>;
  removeItem: (itemId: string) => Promise<void>;
  refresh: () => void;
}

export function useWatchlist(): WatchlistState {
  const [watchlistId, setWatchlistId] = useState<string | null>(null);
  const [items, setItems] = useState<EnrichedItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setIsLoading(true);
      setError(null);

      const { data: lists, error: listErr } =
        await authApiClient.GET("/api/v1/watchlists");
      if (listErr || !lists) {
        if (!cancelled) {
          setError("Failed to load watchlist");
          setIsLoading(false);
        }
        return;
      }

      let wl = lists[0];

      if (!wl) {
        const { data: created, error: createErr } =
          await authApiClient.POST("/api/v1/watchlists", {
            body: { name: "My Watchlist" },
          });
        if (createErr || !created) {
          if (!cancelled) {
            setError("Failed to create watchlist");
            setIsLoading(false);
          }
          return;
        }
        wl = created;
      }

      if (cancelled) return;
      setWatchlistId(wl.id);

      const enriched = await Promise.all(
        wl.items.map(async (item): Promise<EnrichedItem> => {
          const { data: quote } = await apiClient.GET(
            "/api/v1/instruments/{symbol}/quote",
            { params: { path: { symbol: item.symbol } } }
          );
          return {
            id: item.id,
            symbol: item.symbol,
            name: quote?.instrument.name ?? item.symbol,
            price: quote?.price ?? null,
            changePercent: quote?.change_percent ?? null,
          };
        })
      );

      if (!cancelled) {
        setItems(enriched);
        setIsLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [tick]);

  const addItem = useCallback(
    async (symbol: string): Promise<string | null> => {
      if (!watchlistId) return "No watchlist";
      const upper = symbol.toUpperCase().trim();

      const { data: quote, error: qErr } = await apiClient.GET(
        "/api/v1/instruments/{symbol}/quote",
        { params: { path: { symbol: upper } } }
      );
      if (qErr || !quote) return "Ticker not found. Try AAPL, MSFT or TSLA.";

      const { data, error: addErr } = await authApiClient.POST(
        "/api/v1/watchlists/{watchlist_id}/items",
        {
          params: { path: { watchlist_id: watchlistId } },
          body: { symbol: upper },
        }
      );
      if (addErr || !data) {
        const body = addErr as Record<string, unknown> | undefined;
        const errObj = body?.error as Record<string, unknown> | undefined;
        return (errObj?.message as string) ?? "Failed to add stock";
      }
      refresh();
      return null;
    },
    [watchlistId, refresh]
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      if (!watchlistId) return;
      await authApiClient.DELETE(
        "/api/v1/watchlists/{watchlist_id}/items/{item_id}",
        {
          params: { path: { watchlist_id: watchlistId, item_id: itemId } },
        }
      );
      refresh();
    },
    [watchlistId, refresh]
  );

  return { watchlistId, items, isLoading, error, addItem, removeItem, refresh };
}
