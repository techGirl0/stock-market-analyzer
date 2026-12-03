"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { AI_DATA_SOURCE, CHAT_MESSAGE_MAX_LENGTH, type ChatMessage } from "@/lib/api/ai";
import { useAuth } from "@/lib/auth/context";
import { starterQuestions, useChat } from "@/lib/hooks/useChat";
import { SafeMarkdown } from "./SafeMarkdown";
import styles from "./ChatWidget.module.css";

/*
 * SCRUM-132: an always-available AI chat in the bottom-left corner.
 *
 * - Rendered once in the root layout, so it is on every page and keeps its
 *   conversation while the user moves between pages of the same stock.
 * - Opens as a non-modal overlay panel; it never navigates away.
 * - On /stocks/{symbol} pages it talks about that stock. Elsewhere the user picks a stock.
 * - Decision on the dedicated chat page: /stocks/{symbol}/chat stays as the
 *   expanded view ("Open full page" in the panel). The widget hides itself on
 *   the chat pages, so there are never two chats on screen.
 */

/** Tickers like AAPL, BRK.B or RDS-A (same rule as the /ai-chat page). */
const TICKER_PATTERN = /^[A-Z][A-Z0-9.-]{0,9}$/;
const SUGGESTED_TICKERS = ["AAPL", "MSFT", "NVDA"];

/** The stock in the URL, e.g. "AAPL" on /stocks/AAPL or /stocks/AAPL/brief. */
function symbolFromPath(pathname: string): string | null {
  const match = /^\/stocks\/([^/]+)/.exec(pathname);
  return match ? decodeURIComponent(match[1]).toUpperCase() : null;
}

function isChatPage(pathname: string): boolean {
  return pathname === "/ai-chat" || /^\/stocks\/[^/]+\/chat\/?$/.test(pathname);
}

export function ChatWidget() {
  const pathname = usePathname() ?? "/";
  const routeSymbol = symbolFromPath(pathname);
  const hidden = isChatPage(pathname);

  const [open, setOpen] = useState(false);
  const [chosenSymbol, setChosenSymbol] = useState<string | null>(null);
  const symbol = routeSymbol ?? chosenSymbol;

  const panelId = useId();
  const titleId = useId();
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Escape closes the panel and gives focus back to the launcher.
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        launcherRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Move focus into the panel when it opens.
  useEffect(() => {
    if (open) {
      panelRef.current
        ?.querySelector<HTMLElement>("textarea, input, [data-autofocus]")
        ?.focus({ preventScroll: true });
    }
  }, [open, symbol]);

  if (hidden) return null;

  function close() {
    setOpen(false);
    launcherRef.current?.focus();
  }

  return (
    <div className={styles.root}>
      {/* Hidden rather than removed when closed, so the conversation survives closing and reopening. */}
      <div
        ref={panelRef}
        id={panelId}
        className={styles.panel}
        role="dialog"
        aria-modal="false"
        aria-labelledby={titleId}
        hidden={!open}
      >
          <header className={styles.header}>
            <div className={styles.headerText}>
              <h2 id={titleId} className={styles.title}>
                AI research assistant
              </h2>
              <p className={styles.context}>
                {symbol ? (
                  <>
                    About <span className={styles.ticker}>{symbol}</span>
                    {!routeSymbol && (
                      <button
                        type="button"
                        className={styles.linkButton}
                        onClick={() => setChosenSymbol(null)}
                      >
                        Change
                      </button>
                    )}
                  </>
                ) : (
                  "Choose a stock to ask about"
                )}
              </p>
            </div>
            <div className={styles.headerActions}>
              {symbol && (
                <Link
                  href={`/stocks/${encodeURIComponent(symbol)}/chat`}
                  className={styles.iconButton}
                  aria-label={`Open the full chat page for ${symbol}`}
                  title="Open full page"
                  onClick={() => setOpen(false)}
                >
                  <ExpandIcon />
                </Link>
              )}
              <button
                type="button"
                className={styles.iconButton}
                onClick={close}
                aria-label="Close the chat"
                title="Close (Esc)"
              >
                <CloseIcon />
              </button>
            </div>
          </header>

          <PanelBody symbol={symbol} onChooseSymbol={setChosenSymbol} />
      </div>

      <button
        ref={launcherRef}
        type="button"
        className={`${styles.launcher} ${open ? styles.launcherOpen : ""}`}
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close the AI research assistant" : "Open the AI research assistant"}
      >
        {open ? <CloseIcon /> : <ChatIcon />}
        <span className={styles.launcherLabel}>{open ? "Close" : "Ask AI"}</span>
      </button>
    </div>
  );
}

/** What the panel shows: a sign-in note, a stock picker, or the conversation. */
function PanelBody({
  symbol,
  onChooseSymbol,
}: {
  symbol: string | null;
  onChooseSymbol: (symbol: string) => void;
}) {
  const { isAuthenticated, isLoading } = useAuth();

  // The real chat endpoint needs a login; the example data (fixtures) does not.
  if (AI_DATA_SOURCE === "api" && !isLoading && !isAuthenticated) {
    return (
      <div className={styles.notice}>
        <p className={styles.noticeTitle}>Sign in to chat</p>
        <p className={styles.noticeText}>
          The research assistant answers questions about a stock&apos;s price, risk, volatility
          and forecast scenarios. It is available to signed-in users.
        </p>
        <div className={styles.noticeActions}>
          <Link href="/login" className={styles.primaryButton} data-autofocus>
            Sign in
          </Link>
          <Link href="/register" className={styles.secondaryButton}>
            Create an account
          </Link>
        </div>
      </div>
    );
  }

  if (!symbol) return <SymbolPicker onChoose={onChooseSymbol} />;

  // key: a different stock starts a fresh conversation.
  return <Conversation key={symbol} symbol={symbol} />;
}

function SymbolPicker({ onChoose }: { onChoose: (symbol: string) => void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const ticker = value.trim().toUpperCase();
    if (!TICKER_PATTERN.test(ticker)) {
      setError("Enter a ticker symbol, for example AAPL or MSFT.");
      return;
    }
    onChoose(ticker);
  }

  return (
    <div className={styles.notice}>
      <p className={styles.noticeText}>
        The assistant answers questions about one stock at a time. Open a stock page and it
        follows along, or choose one here.
      </p>
      <form className={styles.pickerForm} onSubmit={handleSubmit} noValidate>
        <label htmlFor={inputId} className={styles.visuallyHidden}>
          Ticker symbol
        </label>
        <input
          id={inputId}
          className={styles.pickerInput}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          placeholder="Ticker, e.g. AAPL"
          autoComplete="off"
          autoCapitalize="characters"
          maxLength={10}
          aria-invalid={error !== null}
          aria-describedby={error ? `${inputId}-error` : undefined}
        />
        <button type="submit" className={styles.primaryButton}>
          Start
        </button>
      </form>
      {error && (
        <p id={`${inputId}-error`} className={styles.error} role="alert">
          {error}
        </p>
      )}
      <div className={styles.chips} aria-label="Suggested stocks">
        {SUGGESTED_TICKERS.map((t) => (
          <button key={t} type="button" className={styles.chip} onClick={() => onChoose(t)}>
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}

function Conversation({ symbol }: { symbol: string }) {
  const { messages, pending, input, setInput, error, ask } = useChat(symbol);
  const listRef = useRef<HTMLDivElement>(null);
  const inputId = useId();

  // Keep the newest message in view. Scrolls the message list only, never the page.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, pending, error]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void ask(input);
  }

  // Enter sends, Shift+Enter adds a new line.
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void ask(input);
    }
  }

  const isEmpty = messages.length === 0 && pending === null;

  return (
    <>
      <div ref={listRef} className={styles.messages} aria-live="polite" aria-label="Conversation">
        {isEmpty && (
          <div className={styles.starters}>
            <p className={styles.startersTitle}>Try asking</p>
            {starterQuestions(symbol).map((q) => (
              <button key={q} type="button" className={styles.starter} onClick={() => void ask(q)}>
                {q}
              </button>
            ))}
          </div>
        )}

        {messages.map((m, i) => (
          <Bubble key={i} message={m} />
        ))}

        {pending !== null && (
          <>
            <Bubble message={{ role: "user", content: pending }} />
            <div className={`${styles.bubble} ${styles.assistant}`} role="status">
              <span className={styles.typing} aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span className={styles.visuallyHidden}>Looking at the data for {symbol}…</span>
            </div>
          </>
        )}

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </div>

      <form className={styles.composer} onSubmit={handleSubmit}>
        <label htmlFor={inputId} className={styles.visuallyHidden}>
          Your question about {symbol}
        </label>
        <textarea
          id={inputId}
          className={styles.textarea}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={CHAT_MESSAGE_MAX_LENGTH}
          rows={2}
          placeholder={`Ask about ${symbol}…`}
          disabled={pending !== null}
        />
        <button
          type="submit"
          className={styles.sendButton}
          disabled={pending !== null || input.trim().length === 0}
          aria-label="Send"
        >
          <SendIcon />
        </button>
      </form>
      <p className={styles.footnote}>
        Educational information only, not investment advice.
        {AI_DATA_SOURCE === "fixtures" && " Example data (fixtures)."}
      </p>
    </>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={`${styles.bubble} ${isUser ? styles.user : styles.assistant}`}>
      <span className={styles.visuallyHidden}>{isUser ? "You:" : "Assistant:"}</span>
      {isUser ? (
        <p className={styles.userText}>{message.content}</p>
      ) : (
        <div className={styles.markdown}>
          <SafeMarkdown>{message.content}</SafeMarkdown>
        </div>
      )}
    </div>
  );
}

/* Small inline icons (no icon library in the project). */

function ChatIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6A.5.5 0 0 1 5 19.2V16a1 1 0 0 1-1-1V5.5Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path d="M8.5 8.5h7M8.5 11.5h4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function ExpandIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 12h13M13 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
