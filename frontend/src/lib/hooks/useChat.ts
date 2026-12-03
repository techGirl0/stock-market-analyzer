"use client";

import { useCallback, useRef, useState } from "react";
import { sendChat, type ChatMessage, type FixtureScenario } from "@/lib/api/ai";

/** Starter questions, so a first-time user sees what the assistant can answer. */
export function starterQuestions(symbol: string): string[] {
  return [
    `How risky is ${symbol} compared to the market?`,
    `Explain the forecast scenarios for ${symbol}.`,
    "What does annualized volatility mean?",
  ];
}

export interface ChatState {
  messages: ChatMessage[];
  /** The question waiting for a reply, or null. */
  pending: string | null;
  input: string;
  setInput: (value: string) => void;
  error: string | null;
  disclaimer: string | null;
  answeredAt: string | null;
  ask: (question: string) => Promise<void>;
  reset: () => void;
}

/**
 * One conversation with the research assistant about one stock. Shared by the
 * full chat page (SCRUM-120) and the floating chat widget (SCRUM-132), so both
 * behave the same way.
 */
export function useChat(symbol: string, scenario: FixtureScenario = "full"): ChatState {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [disclaimer, setDisclaimer] = useState<string | null>(null);
  const [answeredAt, setAnsweredAt] = useState<string | null>(null);

  // Ignore a reply that arrives after the conversation was reset or the stock changed.
  const generation = useRef(0);

  const ask = useCallback(
    async (question: string) => {
      const text = question.trim();
      if (!text || pending !== null) return;

      const thisGeneration = generation.current;
      setError(null);
      setPending(text);
      setInput("");

      const result = await sendChat(symbol, messages, text, scenario);
      if (thisGeneration !== generation.current) return;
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
    },
    [symbol, messages, pending, scenario],
  );

  const reset = useCallback(() => {
    generation.current += 1;
    setMessages([]);
    setPending(null);
    setError(null);
    setDisclaimer(null);
    setAnsweredAt(null);
  }, []);

  return { messages, pending, input, setInput, error, disclaimer, answeredAt, ask, reset };
}
