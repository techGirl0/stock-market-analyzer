/**
 * Route shapes more than one component needs to know. The chat widget hides
 * itself on chat routes, and the header highlights the AI Chat nav link for
 * the same routes — one definition so they cannot drift.
 */

/** The stock in the URL, e.g. "AAPL" on /stocks/AAPL or /stocks/AAPL/brief. */
export function symbolFromPath(pathname: string): string | null {
  const match = /^\/stocks\/([^/]+)/.exec(pathname);
  return match ? decodeURIComponent(match[1]).toUpperCase() : null;
}

/** Routes that already show a chat, so the floating widget hides itself there. */
export function isChatRoute(pathname: string): boolean {
  return pathname === "/ai-chat" || /^\/stocks\/[^/]+\/chat\/?$/.test(pathname);
}
