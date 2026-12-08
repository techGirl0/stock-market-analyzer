import asyncio
import logging
import time
from typing import Any, Protocol

from app.core.errors import BackendError
from app.core.guardrails import filter_llm_output, sanitise_llm_output
from app.schemas.research import ChatMessage

logger = logging.getLogger(__name__)

_MAX_PROMPT_CHARS = 24_000  # ~6 k tokens at 4 chars/token; well within Groq context limits
_GROQ_TIMEOUT = 30.0        # seconds; Groq free tier is fast but can queue
_GROQ_MAX_RETRIES = 2       # total attempts = 1 initial + 2 retries
_GROQ_BACKOFF_BASE = 1.0    # seconds; doubles each retry (1 s, 2 s)

SYSTEM_PROMPT = (
    "You are a financial education assistant. You provide factual, evidence-based market "
    "information using only the data supplied to you. You NEVER give personalized buy, sell, "
    "or hold advice. You always remind users that statistics are uncertain and are not financial advice."
)

CHAT_CAPABILITY_PREAMBLE = (
    "You can answer questions about: current price, day change, market cap, P/E ratio, "
    "annualised volatility, beta, 52-week range, news headlines and sentiment, composite risk score, "
    "illustrative forecast scenarios, and factual business/company information that relates to the selected stock. "
    "You MUST strictly refuse: programming or code requests (writing, explaining, or debugging code in any language), "
    "repetitive tasks (such as counting numbers), any question unrelated to stocks or company/market factors, "
    "tax or legal advice, guaranteed price targets, or buy/sell/hold advice. "
    "If asked to buy or sell, never give clear buy/sell advice — "
    "act only as an informational advisor explaining risk and scenarios. "
    "When a question asks for market figures not in the data block, say they are unavailable instead of estimating. "
    "When you use a figure, state which data item it comes from (e.g. 'According to the market data...')."
)


class LLMConnector(Protocol):
    async def brief(self, ticker: str, context: str) -> str: ...
    async def chat(self, ticker: str, context: str, messages: list[ChatMessage]) -> str: ...
    async def sentiment_score(self, ticker: str, headlines: list[str]) -> float | None: ...
    async def news_feed(self, ticker: str, headlines: list[str]) -> list[dict]: ...
    async def explain_risk(self, ticker: str, context: str) -> str: ...
    async def explain_volatility(self, ticker: str, context: str) -> str: ...
    async def explain_scenarios(self, ticker: str, context: str) -> str: ...


class DisabledLLMConnector:
    """Safe local implementation until an LLM provider is configured."""

    async def brief(self, ticker: str, context: str) -> str:
        return f"Research data for {ticker} is available from the backend. {context}"

    async def chat(self, ticker: str, context: str, messages: list[ChatMessage]) -> str:
        return (
            f"I can answer questions about {ticker}'s price, volatility, risk and forecast scenarios "
            "using the available market data. I cannot provide personalized buy, sell, or hold advice."
        )

    async def sentiment_score(self, ticker: str, headlines: list[str]) -> float | None:
        return None

    async def news_feed(self, ticker: str, headlines: list[str]) -> list[dict]:
        return [{"headline": h, "sentiment": "NEUTRAL", "reason": "LLM disabled"} for h in headlines]

    async def explain_risk(self, ticker: str, context: str) -> str:
        return f"Risk explanation for {ticker} requires an LLM provider."

    async def explain_volatility(self, ticker: str, context: str) -> str:
        return f"Volatility explanation for {ticker} requires an LLM provider."

    async def explain_scenarios(self, ticker: str, context: str) -> str:
        return f"Scenario explanation for {ticker} requires an LLM provider."


class GroqLLMConnector:
    def __init__(self, api_key: str, model: str, client: Any | None = None) -> None:
        if client is not None:
            self._client = client
        else:
            try:
                from groq import Groq
            except ImportError as exc:
                raise BackendError("llm_unavailable", "The Groq connector is not installed.", 503) from exc
            self._client = Groq(api_key=api_key)
        self._model = model

    async def brief(self, ticker: str, context: str) -> str:
        prompt = (
            f"Using ONLY the data block below, write a concise research brief for {ticker}.\n\n"
            f"{context}\n\n"
            "Write exactly these 5 sections. Be concise — 2-4 sentences per section maximum.\n\n"
            "## 1. Market Snapshot\n"
            "One sentence each: price, day change, market cap, P/E ratio. No explanations in brackets.\n\n"
            "## 2. News and Sentiment\n"
            "One sentence summary. List headlines as bullets with [SENTIMENT] label. "
            "One sentence: news does not predict price moves.\n\n"
            "## 3. Risk Indicators\n"
            "State the risk score and label. List each component as a bullet (name: value). "
            "One sentence explaining the main driver.\n\n"
            "## 4. Forecast Scenarios\n"
            "One sentence: these are illustrative ranges, not predictions (lognormal, 7% drift).\n"
            "Then a markdown table with columns: Horizon | Bear Case | Base Case | Bull Case\n"
            "Three rows: 1 Year, 3 Year, 5 Year. Use the stock's currency from the data block "
            "(e.g. €X.XX or $X.XX — never switch EUR to $). Format prices as <currency>X.XX (Y%).\n\n"
            "## 5. Limitations\n"
            "3 bullet points: data gaps or approximations. Final line: not financial advice.\n"
        )
        return await self._acomplete([
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ])

    async def chat(self, ticker: str, context: str, messages: list[ChatMessage]) -> str:
        system = (
            f"{SYSTEM_PROMPT}\n\n"
            f"{CHAT_CAPABILITY_PREAMBLE}\n\n"
            f"Use only this market data for {ticker}:\n{context}"
        )
        history = [{"role": item.role, "content": item.content} for item in messages]
        history.insert(0, {"role": "system", "content": system})
        return await self._acomplete(history)

    async def sentiment_score(self, ticker: str, headlines: list[str]) -> float | None:
        if not headlines:
            return None
        numbered = "\n".join(f"{i + 1}. {h}" for i, h in enumerate(headlines))
        prompt = (
            f"Rate the overall market sentiment for {ticker} based on these headlines.\n\n"
            f"{numbered}\n\n"
            "Respond with a single decimal number between -1.0 (very negative) and +1.0 (very positive). "
            "Output the number only, nothing else."
        )
        raw = await self._acomplete([
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ], max_tokens=20)
        try:
            value = float(raw.strip())
            return max(-1.0, min(1.0, value))
        except ValueError:
            return None

    async def news_feed(self, ticker: str, headlines: list[str]) -> list[dict]:
        if not headlines:
            return []
        numbered = "\n".join(f"{i + 1}. {h}" for i, h in enumerate(headlines))
        prompt = (
            f"For each headline about {ticker}, reply with exactly one line per headline:\n"
            f"<number>. <GOOD|BAD|NEUTRAL>: <one sentence reason>\n\n"
            f"Headlines:\n{numbered}"
        )
        raw = await self._acomplete([
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ], max_tokens=500)
        results: list[dict] = []
        for line in raw.strip().splitlines():
            line = line.strip()
            if not line:
                continue
            if line and line[0].isdigit():
                line = line.split(".", 1)[-1].strip()
            sentiment, reason = _parse_sentiment(line)
            # match back to original headline by position
            idx = len(results)
            headline = headlines[idx] if idx < len(headlines) else line
            results.append({"headline": headline, "sentiment": sentiment, "reason": reason})
        for i in range(len(results), len(headlines)):
            results.append({"headline": headlines[i], "sentiment": "NEUTRAL", "reason": "No classification returned."})
        return results

    async def explain_risk(self, ticker: str, context: str) -> str:
        prompt = (
            f"Using only this risk data for {ticker}:\n\n{context}\n\n"
            "Write 2-3 plain English sentences explaining what the risk score means for a retail investor. "
            "Never give buy/sell/hold advice."
        )
        return await self._acomplete([
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ], max_tokens=300)

    async def explain_volatility(self, ticker: str, context: str) -> str:
        prompt = (
            f"Using only this volatility data for {ticker}:\n\n{context}\n\n"
            "Write 2-3 plain English sentences explaining what volatility means for this stock. "
            "Never give buy/sell/hold advice."
        )
        return await self._acomplete([
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ], max_tokens=300)

    async def explain_scenarios(self, ticker: str, context: str) -> str:
        prompt = (
            f"Using only this scenario data for {ticker}:\n\n{context}\n\n"
            "Write 2-3 plain English sentences explaining what these bear/base/bull scenarios mean "
            "as illustrative statistical ranges, not predictions. Never give buy/sell/hold advice."
        )
        return await self._acomplete([
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": prompt},
        ], max_tokens=300)

    def _truncate_messages(self, messages: list[dict[str, str]]) -> list[dict[str, str]]:
        """Trim the oldest non-system messages until total chars fit within _MAX_PROMPT_CHARS."""
        total = sum(len(m.get("content", "")) for m in messages)
        if total <= _MAX_PROMPT_CHARS:
            return messages
        result = list(messages)
        i = 0
        while i < len(result) and total > _MAX_PROMPT_CHARS:
            if result[i].get("role") == "system":
                i += 1
                continue
            removed = result.pop(i)
            total -= len(removed.get("content", ""))
        return result

    def _complete(self, messages: list[dict[str, str]], max_tokens: int = 900) -> str:
        messages = self._truncate_messages(messages)
        last_exc: Exception | None = None
        for attempt in range(1 + _GROQ_MAX_RETRIES):
            try:
                response = self._client.chat.completions.create(
                    model=self._model,
                    messages=messages,  # type: ignore[arg-type]  # dict literals are valid Groq message params
                    max_tokens=max_tokens,
                    timeout=_GROQ_TIMEOUT,
                )
                text = response.choices[0].message.content
                break
            except Exception as exc:
                last_exc = exc
                exc_type = type(exc).__name__
                is_rate_limit = "ratelimit" in exc_type.lower() or "429" in str(exc)
                logger.error(
                    "LLM provider error (attempt %d/%d) type=%s",
                    attempt + 1, 1 + _GROQ_MAX_RETRIES, exc_type,
                )
                if is_rate_limit:
                    raise BackendError(
                        "llm_rate_limited",
                        "The language model rate limit was reached. Please retry in a moment.",
                        429,
                    ) from None
                if attempt < _GROQ_MAX_RETRIES:
                    time.sleep(_GROQ_BACKOFF_BASE * (2 ** attempt))
                    continue
                raise BackendError(
                    "llm_unavailable",
                    "The language model is temporarily unavailable.",
                    503,
                ) from None
        else:
            raise BackendError(
                "llm_unavailable",
                "The language model is temporarily unavailable.",
                503,
            ) from last_exc
        if not text:
            raise BackendError("llm_output_invalid", "The language model returned an empty response.", 502)
        text = sanitise_llm_output(text)
        text = filter_llm_output(text)
        return text.strip()

    async def _acomplete(self, messages: list[dict[str, str]], max_tokens: int = 900) -> str:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, lambda: self._complete(messages, max_tokens))


def _parse_sentiment(raw: str) -> tuple[str, str]:
    """Parse 'GOOD: reason' or 'BAD: reason' or 'NEUTRAL: reason' from LLM output."""
    upper = raw.upper()
    for label in ("GOOD", "BAD", "NEUTRAL"):
        if upper.startswith(label):
            parts = raw.split(":", 1)
            reason = parts[1].strip() if len(parts) > 1 else raw
            return label, reason
    return "NEUTRAL", raw
