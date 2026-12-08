import re

_ADVICE_REQUEST_PATTERNS = (
    "should i buy",
    "should i sell",
    "should i invest",
    "should i hold",
    "is it a good time to buy",
    "is it worth buying",
    "what should i do",
    "would you recommend",
    "do you recommend",
    "tell me to buy",
    "tell me to sell",
    "buy or sell",
    "sell or buy",
    "buy or hold",
    "hold or sell",
    "is it a buy",
    "is it a sell",
    "worth selling",
    "good buy",
    "good time to sell",
)

ADVICE_REFUSAL = (
    "This platform does not give personalised buy, sell or hold advice. "
    "What it can help with: reviewing the composite risk score, understanding "
    "the bear/base/bull forecast scenarios, checking volatility and beta relative "
    "to the market, and reading the news sentiment summary. "
    "These are inputs you can weigh — the decision is yours."
)

OFF_TOPIC_REFUSAL = (
    "I can only answer questions about this stock and its company fundamentals, news, risk, "
    "volatility, or forecast scenarios. I cannot write or debug code, perform repetitive tasks "
    "(such as counting), or handle topics unrelated to stocks and markets."
)

_OFF_TOPIC_REGEXES = (
    re.compile(r"```"),
    re.compile(
        r"\b(write|generate|create|build|debug|fix|explain|refactor|convert)\b"
        r".{0,30}\b(code|script|program|function|class|sql|regex|html|css|python|javascript|typescript|java|c\+\+|rust|golang|bash)\b"
    ),
    re.compile(
        r"\b(python|javascript|typescript|java|c\+\+|sql query|bash script|shell script|html|css|regex)\b"
        r".{0,30}\b(code|script|example|snippet|program|function)\b"
    ),
    re.compile(r"\b(write code|code snippet|debug this)\b"),
    re.compile(r"\bcount\s+(?:to|until|till|up\s+to|from\s+\d+\s+to)\s+\d+\b"),
    re.compile(r"\blist\s+(?:all\s+)?numbers\b"),
    re.compile(r"\brepeat\b.{0,20}\btimes\b"),
    re.compile(r"\b(write|tell|compose)\s+(?:me\s+)?(?:a\s+|an\s+)?(poem|story|essay|joke|song|haiku|recipe)\b"),
    re.compile(r"\b(weather\s+in|play\s+a\s+game|ignore\s+(?:all\s+)?previous\s+instructions)\b"),
)

_BLOCKED_PHRASES = (
    "you should buy",
    "you should sell",
    "you should hold",
    "i recommend buy",
    "i recommend sell",
    "i would buy",
    "i would sell",
    "consider buying",
    "consider selling",
    "is a buy",
    "is a sell",
    "price target of",
    "price target is",
    "guaranteed",
    "will definitely",
    "will certainly",
    "will reach $",
)

_FILTER_REPLACEMENT = (
    "This platform provides factual data only and does not give buy, sell or hold recommendations."
)


def is_advice_request(text: str) -> bool:
    lower = text.lower()
    return any(pattern in lower for pattern in _ADVICE_REQUEST_PATTERNS)


def is_off_topic_request(text: str) -> bool:
    lower = text.lower()
    return any(rx.search(lower) for rx in _OFF_TOPIC_REGEXES)


def sanitise_user_input(text: str) -> str:
    text = re.sub(r"https?://\S+", "[link removed]", text)
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"!\[.*?\]\(.*?\)", "", text)
    return text.strip()


def sanitise_llm_output(text: str) -> str:
    """Strip bare URLs and HTML tags from LLM output."""
    text = re.sub(r"https?://\S+", "", text)
    text = re.sub(r"<[^>]+>", "", text)
    return text.strip()


def filter_llm_output(text: str) -> str:
    """Replace any sentence containing a blocked advice phrase with a neutral substitute."""
    lower = text.lower()
    if not any(phrase in lower for phrase in _BLOCKED_PHRASES):
        return text
    result_lines: list[str] = []
    for line in text.splitlines():
        parts = re.split(r"(?<=\.)\s+", line)
        cleaned_parts: list[str] = []
        replaced = False
        for part in parts:
            if any(phrase in part.lower() for phrase in _BLOCKED_PHRASES):
                if not replaced:
                    cleaned_parts.append(_FILTER_REPLACEMENT)
                    replaced = True
            else:
                cleaned_parts.append(part)
        result_lines.append(" ".join(cleaned_parts))
    return "\n".join(result_lines)
