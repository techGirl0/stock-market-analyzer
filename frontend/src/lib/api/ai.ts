// authApiClient adds the login token and refreshes it when it expires (SCRUM-102).
import { authApiClient } from "./authClient";
import { readableError } from "./errors";
import type { components } from "./generated/schema";
import {
  briefFixture,
  chatFixture,
  forecastFixture,
  riskFixture,
  type FixtureScenario,
} from "./fixtures/ai";

export type AiBriefResponse = components["schemas"]["AiBriefResponse"];
export type RiskProfile = components["schemas"]["RiskProfile"];
export type ForecastResponse = components["schemas"]["ForecastResponse"];
export type ChatMessage = components["schemas"]["ChatMessage"];
export type ChatResponse = components["schemas"]["ChatResponse"];

/** Parses the ?fixture= URL parameter into a fixture scenario (default: full). */
export function parseFixtureScenario(value: string | null): FixtureScenario {
  return value === "partial" || value === "error" ? value : "full";
}

/** The backend accepts at most 20 earlier messages per chat request. */
export const CHAT_HISTORY_LIMIT = 20;
/** The backend accepts questions of at most 4000 characters. */
export const CHAT_MESSAGE_MAX_LENGTH = 4000;
export type { FixtureScenario };

/** Either the data, or a sentence explaining why it is missing. */
export type AiResult<T> = { ok: true; data: T } | { ok: false; message: string };

/**
 * The one place the AI screens get their data from.
 *
 * NEXT_PUBLIC_AI_DATA_SOURCE=fixtures (default) returns the example responses in
 * ./fixtures/ai.ts; NEXT_PUBLIC_AI_DATA_SOURCE=api calls the real backend endpoints.
 * The screens never need to know which one is used.
 */
export const AI_DATA_SOURCE: "fixtures" | "api" =
  process.env.NEXT_PUBLIC_AI_DATA_SOURCE === "api" ? "api" : "fixtures";

/** Pretend network delay for fixtures, so loading states are visible during review. */
const FIXTURE_DELAY_MS = 1200;

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), FIXTURE_DELAY_MS));
}

export async function getBrief(
  symbol: string,
  scenario: FixtureScenario = "full",
): Promise<AiResult<AiBriefResponse>> {
  if (AI_DATA_SOURCE === "fixtures") {
    if (scenario === "error") {
      return delay({ ok: false, message: "The research assistant could not generate a brief." });
    }
    return delay({ ok: true, data: briefFixture(symbol, scenario) });
  }
  return call(
    () => authApiClient.POST("/api/v1/instruments/{symbol}/brief", { params: { path: { symbol } } }),
    "The research assistant could not generate a brief.",
  );
}

export async function getRisk(
  symbol: string,
  scenario: FixtureScenario = "full",
): Promise<AiResult<RiskProfile>> {
  if (AI_DATA_SOURCE === "fixtures") return delay({ ok: true, data: riskFixture(scenario) });
  return call(
    () => authApiClient.GET("/api/v1/instruments/{symbol}/risk", { params: { path: { symbol } } }),
    "Risk indicators could not be loaded.",
  );
}

export async function getForecast(
  symbol: string,
  horizon: string,
  scenario: FixtureScenario = "full",
): Promise<AiResult<ForecastResponse>> {
  if (AI_DATA_SOURCE === "fixtures") {
    return delay({ ok: true, data: forecastFixture(horizon, scenario) });
  }
  return call(
    () =>
      authApiClient.GET("/api/v1/instruments/{symbol}/forecast", {
        params: { path: { symbol }, query: { horizon } },
      }),
    "Forecast scenarios could not be loaded.",
  );
}

export async function downloadBriefPdf(symbol: string): Promise<AiResult<Blob>> {
  return call<Blob>(
    async () => {
      const res = await authApiClient.GET("/api/v1/instruments/{symbol}/brief/pdf", {
        params: { path: { symbol } },
        parseAs: "blob",
      });
      return { data: res.data instanceof Blob ? res.data : undefined, error: res.error };
    },
    "The PDF brief could not be downloaded.",
  );
}

export async function sendChat(
  symbol: string,
  history: ChatMessage[],
  userMessage: string,
  scenario: FixtureScenario = "full",
): Promise<AiResult<ChatResponse>> {
  const messages = history.slice(-CHAT_HISTORY_LIMIT);
  if (AI_DATA_SOURCE === "fixtures") {
    if (scenario === "error") {
      return delay({ ok: false, message: "The research assistant could not answer right now." });
    }
    return delay({ ok: true, data: chatFixture(symbol, messages, userMessage) });
  }
  return call(
    () =>
      authApiClient.POST("/api/v1/instruments/{symbol}/chat", {
        params: { path: { symbol } },
        body: { messages, user_message: userMessage },
      }),
    "The research assistant could not answer right now.",
    chatErrorMessage,
  );
}

/**
 * Readable messages for the chat errors a user can actually run into (SCRUM-132).
 * The backend's own text is fine for most errors, but some describe server
 * configuration ("GROQ_API_KEY is not configured."), which means nothing to a user.
 */
export function chatErrorMessage(error: unknown, fallback: string): string {
  const body = (error ?? {}) as {
    error?: { code?: unknown; details?: { retry_after_seconds?: unknown } };
  };
  switch (body.error?.code) {
    case "rate_limited": {
      const seconds = Number(body.error.details?.retry_after_seconds);
      const wait =
        Number.isFinite(seconds) && seconds > 0
          ? seconds < 90
            ? `about ${Math.ceil(seconds)} seconds`
            : `about ${Math.ceil(seconds / 60)} minutes`
          : "a moment";
      return `You have asked a lot of questions in a short time. Please wait ${wait} and try again.`;
    }
    case "llm_rate_limited":
      return "The AI service is busy right now. Please try again in a moment.";
    case "llm_unavailable":
      return "The AI assistant is not available right now. Please try again later.";
    case "authentication_required":
      return "Please sign in to chat with the assistant.";
    default:
      return readableError(error, fallback);
  }
}

/** Runs a real API call and turns any failure into a readable message. */
async function call<T>(
  request: () => Promise<{ data?: T; error?: unknown }>,
  fallback: string,
  toMessage: (error: unknown, fallback: string) => string = readableError,
): Promise<AiResult<T>> {
  try {
    const { data, error } = await request();
    if (error || data === undefined) return { ok: false, message: toMessage(error, fallback) };
    return { ok: true, data };
  } catch {
    return { ok: false, message: fallback };
  }
}
