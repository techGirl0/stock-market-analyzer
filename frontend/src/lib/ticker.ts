/**
 * The ticker shape the UI accepts, like AAPL, BRK.B or RDS-A. One rule for
 * every place a user types a ticker (the /ai-chat page, the chat widget's
 * stock picker).
 */
export const TICKER_PATTERN = /^[A-Z][A-Z0-9.-]{0,9}$/;

export const TICKER_ERROR = "Enter a ticker symbol, for example AAPL or MSFT.";
