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
 * The full-page chat: the "expanded view" of the floating chat widget (SCRUM-132).
 * Both use the same conversation logic from useChat.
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

  const startOver = reset;

  const isEmpty = messages.length === 0 && pending === null;

  return (
    <div className={styles.page}>
      {fromAiChat ? (
        <Link href="/ai-chat" className={styles.backLink}>
          ← Choose another stock
        </Link>
      ) : (
        <Link href={`/stocks/${encodeURIComponent(symbol)}`} className={styles.backLink}>
          ← Back to {symbol} dashboard
        </Link>
      )}

      <div className={styles.titleRow}>
        <h1 className={styles.title}>AI research assistant: {symbol}</h1>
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
            <button type="button" className={styles.secondaryButton} onClick={startOver}>
              Start over
            </button>
          )}
        </div>
      </div>
      <p className={styles.subtitle}>
        Ask about {symbol}&apos;s price, risk, volatility or forecast scenarios. The assistant
        explains the data; it does not give buy, sell or hold advice.
        <FixturesNote className={styles.fixtureNote} />
      </p>

      <section className={styles.conversation} aria-label="Conversation" aria-live="polite">
        {isEmpty && (
          <div className={styles.starters}>
            <p className={styles.startersTitle}>Try one of these questions:</p>
            <ul>
              {starterQuestions(symbol).map((q) => (
                <li key={q}>
                  <button type="button" className={styles.starterButton} onClick={() => void ask(q)}>
                    {q}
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

      <form className={styles.form} onSubmit={handleSubmit}>
        <label htmlFor="chat-input" className={styles.label}>
          Your question about {symbol}
        </label>
        <textarea
          id="chat-input"
          className={styles.input}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={CHAT_MESSAGE_MAX_LENGTH}
          rows={3}
          placeholder={`For example: What drives ${symbol}'s risk score?`}
          disabled={pending !== null}
          aria-describedby="chat-hint"
        />
        <div className={styles.formFooter}>
          <span id="chat-hint" className={styles.hint}>
            Enter to send, Shift+Enter for a new line · {input.length}/{CHAT_MESSAGE_MAX_LENGTH}
          </span>
          <button
            type="submit"
            className={styles.sendButton}
            disabled={pending !== null || input.trim().length === 0}
          >
            {pending !== null ? "Sending…" : "Send"}
          </button>
        </div>
      </form>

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
          <button type="button" className={styles.copyButton} onClick={handleCopy}>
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
