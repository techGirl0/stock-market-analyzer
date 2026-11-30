"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useSearchParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import {
  AI_DATA_SOURCE,
  CHAT_MESSAGE_MAX_LENGTH,
  sendChat,
  type ChatMessage,
  type FixtureScenario,
} from "@/lib/api/ai";
import { formatDateTime } from "@/lib/format";
import styles from "./chat.module.css";

/** Starter questions, so a first-time user sees what the assistant can answer. */
function starterQuestions(symbol: string): string[] {
  return [
    `How risky is ${symbol} compared to the market?`,
    `Explain the forecast scenarios for ${symbol}.`,
    "What does annualized volatility mean?",
  ];
}

export function ChatView({ symbol }: { symbol: string }) {
  // With fixtures, ?fixture=error shows the error state.
  const searchParams = useSearchParams();
  const scenario: FixtureScenario = searchParams.get("fixture") === "error" ? "error" : "full";

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState<string | null>(null); // question waiting for a reply
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [disclaimer, setDisclaimer] = useState<string | null>(null);
  const [answeredAt, setAnsweredAt] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // Keep the newest message in view.
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "end" });
  }, [messages, pending]);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || pending !== null) return;

    setError(null);
    setPending(text);
    setInput("");

    const result = await sendChat(symbol, messages, text, scenario);
    setPending(null);

    if (!result.ok) {
      // Give the question back, so the user can send it again without retyping.
      setInput(text);
      setError(result.message);
      return;
    }
    // Append locally instead of using result.data.messages: the backend may trim
    // old messages from its copy, but the user should still see the whole chat.
    setMessages((prev) => [
      ...prev,
      { role: "user", content: text },
      { role: "assistant", content: result.data.reply },
    ]);
    setDisclaimer(result.data.disclaimer);
    setAnsweredAt(result.data.generated_at);
  }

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

  function startOver() {
    setMessages([]);
    setError(null);
    setDisclaimer(null);
    setAnsweredAt(null);
  }

  const isEmpty = messages.length === 0 && pending === null;

  return (
    <div className={styles.page}>
      <Link href={`/stocks/${encodeURIComponent(symbol)}`} className={styles.backLink}>
        &lt; Back to {symbol} dashboard
      </Link>

      <div className={styles.titleRow}>
        <h1 className={styles.title}>AI research assistant: {symbol}</h1>
        {messages.length > 0 && (
          <button type="button" className={styles.secondaryButton} onClick={startOver}>
            Start over
          </button>
        )}
      </div>
      <p className={styles.subtitle}>
        Ask about {symbol}&apos;s price, risk, volatility or forecast scenarios. The assistant
        explains the data; it does not give buy, sell or hold advice.
        {AI_DATA_SOURCE === "fixtures" && (
          <span className={styles.fixtureNote}> Example data (fixtures), not live answers.</span>
        )}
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
  return (
    <div className={`${styles.message} ${isUser ? styles.user : styles.assistant}`}>
      <p className={styles.author}>{isUser ? "You" : "Assistant"}</p>
      {isUser ? (
        <p className={styles.userText}>{message.content}</p>
      ) : (
        <div className={styles.markdown}>
          {/* skipHtml: the AI text is never allowed to inject HTML into the page. */}
          <ReactMarkdown
            skipHtml
            components={{
              a: ({ href, children }) => (
                <a href={href} target="_blank" rel="noopener noreferrer">
                  {children}
                </a>
              ),
            }}
          >
            {message.content}
          </ReactMarkdown>
        </div>
      )}
    </div>
  );
}
