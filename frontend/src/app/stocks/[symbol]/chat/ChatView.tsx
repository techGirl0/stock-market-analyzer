"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  CHAT_MESSAGE_MAX_LENGTH,
  parseFixtureScenario,
  type ChatMessage,
} from "@/lib/api/ai";
import { formatDateTime } from "@/lib/format";
import { starterQuestions, useChat } from "@/lib/hooks/useChat";
import { FixturesNote } from "@/components/ai/FixturesNote";
import { SafeMarkdown } from "@/components/ai/SafeMarkdown";
import styles from "./chat.module.css";

/**
 * Full-page AI research assistant (redesigned after the Stitch layout).
 * Shares conversation logic with the floating widget via useChat.
 */
export function ChatView({ symbol }: { symbol: string }) {
  // With fixtures, ?fixture=error shows the error state.
  const searchParams = useSearchParams();
  const scenario = parseFixtureScenario(searchParams.get("fixture"));
  const fromAiChat = searchParams.get("from") === "ai-chat";

  const { messages, pending, input, setInput, error, disclaimer, answeredAt, ask, reset } =
    useChat(symbol, scenario);
  const endRef = useRef<HTMLDivElement>(null);

  // Keep the newest message in view.
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "end" });
  }, [messages, pending]);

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
    <div className={styles.page}>
      <div className={styles.workspace}>
        <header className={styles.workspaceHeader}>
          <div className={styles.headerLeft}>
            {fromAiChat ? (
              <Link href="/ai-chat" className={styles.backLink}>
                ← Choose another stock
              </Link>
            ) : (
              <Link href={`/stocks/${encodeURIComponent(symbol)}`} className={styles.backLink}>
                ← Back to {symbol} dashboard
              </Link>
            )}

            <div className={styles.titleGroup}>
              <span className={styles.tickerBadge}>{symbol}</span>
              <h1 className={styles.title}>AI research assistant</h1>
            </div>

            <p className={styles.scopeNote}>
              Educational research only — ask about {symbol}&apos;s market data, risk, scenarios, or
              company context. No code, off-topic tasks, or buy/sell advice.
              <FixturesNote className={styles.fixtureNote} />
            </p>
          </div>

          <div className={styles.titleActions}>
            {fromAiChat ? (
              <Link href={`/stocks/${encodeURIComponent(symbol)}`} className={styles.secondaryLink}>
                Open {symbol} dashboard
              </Link>
            ) : (
              <Link href="/ai-chat" className={styles.secondaryLink}>
                Change stock
              </Link>
            )}
            {messages.length > 0 && (
              <button type="button" className={styles.secondaryButton} onClick={reset}>
                Start over
              </button>
            )}
          </div>
        </header>

        <section
          className={`${styles.conversation} ${isEmpty ? styles.conversationEmpty : ""}`}
          aria-label="Conversation"
          aria-live="polite"
        >
          {isEmpty && (
            <div className={styles.emptyState}>
              <div className={styles.emptyPill}>
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--primary-hover)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
                </svg>
                <span className={styles.emptyPillTicker}>{symbol}</span>
                <span>AI Research Assistant</span>
              </div>
              <h2 className={styles.emptyTitle}>
                What would you like to research about {symbol}?
              </h2>
              <p className={styles.emptySubtitle}>
                Explore fundamentals, market trends, risk factors, and scenario analysis. For
                educational research only — not financial or buy/sell advice.
              </p>
              <ul className={styles.starterGrid}>
                {starterQuestions(symbol).map((q, idx) => (
                  <li key={q}>
                    <button
                      type="button"
                      className={styles.starterCard}
                      onClick={() => void ask(q)}
                    >
                      <span className={styles.starterIcon} aria-hidden="true">
                        <StarterIcon index={idx} />
                      </span>
                      <span>{q}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {messages.map((m, i) => (
            <Message key={i} message={m} />
          ))}

          {pending !== null && (
            <>
              <Message message={{ role: "user", content: pending }} />
              <div className={`${styles.message} ${styles.assistant}`} role="status">
                <p className={styles.author}>Assistant</p>
                <p className={styles.thinking}>Looking at the data for {symbol}…</p>
              </div>
            </>
          )}
          <div ref={endRef} />
        </section>

        {error && (
          <p className={styles.error} role="alert">
            ! {error} Your question is still in the box below, so you can send it again.
          </p>
        )}

        <form className={styles.composerWrap} onSubmit={handleSubmit}>
          <div className={styles.composerBox}>
            <label htmlFor="chat-input" className="visually-hidden">
              Your question about {symbol}
            </label>
            <textarea
              id="chat-input"
              className={styles.input}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              maxLength={CHAT_MESSAGE_MAX_LENGTH}
              rows={2}
              placeholder={`Ask about ${symbol}'s fundamentals, risks, scenarios, or company news...`}
              disabled={pending !== null}
              aria-describedby="chat-hint"
            />
            <div className={styles.formFooter}>
              <span id="chat-hint" className={styles.hint}>
                {input.length}/{CHAT_MESSAGE_MAX_LENGTH} · Enter to send, Shift+Enter for new line
              </span>
              <button
                type="submit"
                className={styles.sendButton}
                disabled={pending !== null || input.trim().length === 0}
              >
                {pending !== null ? "Sending…" : "Send ↑"}
              </button>
            </div>
          </div>
        </form>
      </div>

      <p className={styles.disclaimer}>
        Educational information only. Answers are generated from market data and can be wrong; this
        is not investment advice.
        {disclaimer && <> {disclaimer}</>}
        {answeredAt && <> Last answer: {formatDateTime(answeredAt)}.</>}
      </p>
    </div>
  );
}

function Message({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard?.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can be denied in insecure or restricted contexts.
    }
  }

  return (
    <div className={`${styles.message} ${isUser ? styles.user : styles.assistant}`}>
      <div className={styles.messageHeader}>
        <p className={styles.author}>{isUser ? "You" : "Assistant"}</p>
        {!isUser && (
          <button type="button" className={styles.copyButton} onClick={() => void handleCopy()}>
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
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

function StarterIcon({ index }: { index: number }) {
  if (index === 0) {
    return (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
        <polyline points="16 7 22 7 22 13" />
      </svg>
    );
  }
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
    </svg>
  );
}
