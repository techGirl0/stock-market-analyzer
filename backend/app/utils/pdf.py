from __future__ import annotations

import re
from pathlib import Path
from typing import TYPE_CHECKING

from app.core.constants import DISCLAIMER
from app.services.finance import (
    POSITION_HIGH_MIN,
    POSITION_LOW_MAX,
    VOLATILITY_LOW_MAX,
    VOLATILITY_MODERATE_MAX,
    risk_model_summary,
)
from app.services.snapshot import currency_prefix

if TYPE_CHECKING:
    from app.schemas.analysis import Scenario
    from app.services.snapshot import MarketSnapshot

_LOGO_PATH = Path(__file__).resolve().parent.parent / "assets" / "logo-icon.png"

# WolfStreet Signal palette (aligned with frontend/src/app/globals.css)
_NAVY = (13, 21, 34)        # #0d1522 (--surface-1)
_CANVAS = (6, 12, 24)       # #060c18 (--canvas)
_GOLD = (201, 164, 58)      # #c9a43a (--primary)
_GOLD_TINT = (249, 244, 228)
_GAIN = (46, 148, 98)       # accessible on light card background
_GAIN_BRIGHT = (76, 183, 130)  # #4cb782 (--gain) on dark navy
_LOSS = (205, 62, 62)       # accessible on light card background
_LOSS_BRIGHT = (224, 88, 88)   # #e05858 (--loss) on dark navy
_SLATE = (92, 120, 153)     # #5c7899 (--ink-tertiary)
_MUTED_LIGHT = (184, 200, 220)  # #b8c8dc (--ink-muted on navy)
_INK = (20, 30, 48)
_INK_MUTED = (72, 90, 114)
_CARD_BG = (246, 248, 252)
_SECTION_BG = (240, 244, 250)
_ALT_ROW = (244, 247, 252)
_BORDER = (215, 224, 236)

_MARGIN = 16.0
_USABLE_W = 210.0 - 2 * _MARGIN


def _safe(text: str) -> str:
    """Normalise Unicode punctuation and currency signs for Latin-1 core PDF fonts."""
    replacements = {
        "’": "'",
        "‘": "'",
        "“": '"',
        "”": '"',
        "—": "-",
        "–": "-",
        "•": "-",
        "·": "-",
        "±": "+/-",
        "é": "e",
        "è": "e",
        "à": "a",
        "ü": "u",
        "ö": "o",
        "ä": "a",
        "ß": "ss",
        "€": "EUR ",
        "£": "GBP ",
        "¥": "JPY ",
        "…": "...",
        "\xa0": " ",
        "′": "'",
    }
    for src, dst in replacements.items():
        text = text.replace(src, dst)
    return text.encode("latin-1", errors="replace").decode("latin-1")


def _clean(line: str) -> str:
    line = re.sub(r"^#{1,6}\s*", "", line)
    line = re.sub(r"\*\*(.*?)\*\*", r"\1", line)
    line = re.sub(r"\*(.*?)\*", r"\1", line)
    line = re.sub(r"`(.*?)`", r"\1", line)
    return line.strip()


def _fmt_price(value: float | None, sym: str) -> str:
    if value is None:
        return "N/A"
    return _safe(f"{sym}{value:,.2f}")


def _fmt_short(value: float, sym: str) -> str:
    if abs(value) >= 100:
        return _safe(f"{sym}{value:,.0f}")
    return _safe(f"{sym}{value:,.1f}")


def _fmt_cap(cap: int | None, sym: str) -> str:
    if cap is None:
        return "N/A"
    if cap >= 1_000_000_000_000:
        return _safe(f"{sym}{cap / 1_000_000_000_000:.2f}T")
    if cap >= 1_000_000_000:
        return _safe(f"{sym}{cap / 1_000_000_000:.2f}B")
    return _safe(f"{sym}{cap / 1_000_000:.0f}M")


def _risk_color(score: int | None) -> tuple[int, int, int]:
    if score is None:
        return _SLATE
    if score <= 3:
        return _GAIN
    if score <= 6:
        return (176, 134, 24)
    return _LOSS


def _risk_label(score: int | None) -> str:
    if score is None:
        return "Unavailable"
    if score <= 3:
        return "Low"
    if score <= 6:
        return "Moderate"
    return "High"


def _downsample(values: list[float], max_points: int = 80) -> list[float]:
    if len(values) <= max_points:
        return values
    step = (len(values) - 1) / (max_points - 1)
    return [values[round(i * step)] for i in range(max_points)]


def build_brief_pdf(
    ticker: str,
    company_name: str,
    brief_text: str,
    fetched_at: str,
    sources: list[dict] | None = None,
    snapshot: MarketSnapshot | None = None,
    scenarios: list[Scenario] | None = None,
) -> bytes:
    """Render a WolfStreet Signal branded research brief PDF and return raw bytes."""
    try:
        from fpdf import FPDF
        from fpdf.enums import XPos, YPos
    except ImportError as exc:
        raise RuntimeError("fpdf2 is required: pip install fpdf2") from exc

    sym = currency_prefix(snapshot.currency if snapshot else "USD")
    currency_code = (snapshot.currency if snapshot else "USD") or "USD"

    class BriefPDF(FPDF):
        data_source = "market data"

        def footer(self) -> None:
            self.set_y(-13)
            self.set_draw_color(*_BORDER)
            self.set_line_width(0.2)
            self.line(_MARGIN, self.get_y() - 1.5, 210.0 - _MARGIN, self.get_y() - 1.5)
            self.set_font("Helvetica", "I", 7.5)
            self.set_text_color(*_SLATE)
            footer_text = _safe(f"{DISCLAIMER} Source: {self.data_source}.")
            self.cell(150, 5, footer_text, align="L")
            self.set_font("Helvetica", "", 7.5)
            self.cell(0, 5, f"Page {self.page_no()}/{{nb}}", align="R")

    def _ensure_space(height: float) -> None:
        if pdf.get_y() + height > pdf.h - pdf.b_margin:
            pdf.add_page()

    def _draw_hero_banner() -> None:
        pdf.set_fill_color(*_NAVY)
        pdf.rect(0, 0, 210, 38, style="F")
        pdf.set_fill_color(*_GOLD)
        pdf.rect(0, 38, 210, 1.3, style="F")

        text_x = _MARGIN
        if _LOGO_PATH.exists():
            pdf.set_fill_color(*_CANVAS)
            pdf.rect(_MARGIN, 6.5, 25, 25, style="F")
            pdf.image(str(_LOGO_PATH), x=_MARGIN + 0.5, y=7.0, w=24, h=24)
            text_x = _MARGIN + 30

        # Eyebrow
        pdf.set_xy(text_x, 7.5)
        pdf.set_font("Helvetica", "B", 8)
        pdf.set_text_color(*_GOLD)
        pdf.cell(100, 4, "WOLFSTREET SIGNAL  |  EQUITY RESEARCH BRIEF")

        # Main title
        title_w = 96.0 if snapshot is not None else _USABLE_W - (text_x - _MARGIN)
        pdf.set_xy(text_x, 13.5)
        pdf.set_font("Helvetica", "B", 16)
        pdf.set_text_color(255, 255, 255)
        title_str = _safe(f"{ticker}  -  {company_name}")
        if pdf.get_string_width(title_str) > title_w:
            while len(title_str) > 12 and pdf.get_string_width(title_str + "...") > title_w:
                title_str = title_str[:-1]
            title_str = title_str.rstrip() + "..."
        pdf.cell(title_w, 8, title_str)

        # Subtitle
        date_display = fetched_at[:16].replace("T", " ")
        subtitle = (
            f"Currency: {currency_code}   |   Data as of {date_display} UTC"
            if snapshot is not None
            else f"Data fetched: {date_display}"
        )
        pdf.set_xy(text_x, 23.5)
        pdf.set_font("Helvetica", "", 8.5)
        pdf.set_text_color(*_MUTED_LIGHT)
        pdf.cell(title_w, 5, _safe(subtitle))

        # Right-aligned live price summary when snapshot is available
        if snapshot is not None:
            pdf.set_xy(144, 10.5)
            pdf.set_font("Helvetica", "B", 17)
            pdf.set_text_color(255, 255, 255)
            pdf.cell(50, 8, _fmt_price(snapshot.current_price, sym), align="R")

            if snapshot.day_change_pct is not None:
                pct = snapshot.day_change_pct
                sign = "+" if pct > 0 else ""
                color = _GAIN_BRIGHT if pct > 0 else _LOSS_BRIGHT if pct < 0 else _MUTED_LIGHT
                pdf.set_xy(144, 20.5)
                pdf.set_font("Helvetica", "B", 9.5)
                pdf.set_text_color(*color)
                pdf.cell(50, 6, f"{sign}{pct:.2f}% today", align="R")

        pdf.set_xy(_MARGIN, 44.0)
        pdf.set_text_color(*_INK)

    def _draw_kpi_strip(snap: MarketSnapshot) -> None:
        score, _ = snap.risk()
        y0 = pdf.get_y()
        gap = 3.0
        card_w = (_USABLE_W - 3 * gap) / 4.0
        card_h = 15.5
        pe_str = f"{snap.pe_ratio:.1f}" if snap.pe_ratio is not None else "N/A"
        risk_str = f"{score}/10 ({_risk_label(score)})" if score is not None else "N/A"
        kpis: list[tuple[str, str, tuple[int, int, int]]] = [
            ("CURRENT PRICE", _fmt_price(snap.current_price, sym), _INK),
            ("MARKET CAP", _fmt_cap(snap.market_cap, sym), _INK),
            ("P/E RATIO", pe_str, _INK),
            ("RISK SCORE", risk_str, _risk_color(score)),
        ]
        for idx, (label, value, val_color) in enumerate(kpis):
            cx = _MARGIN + idx * (card_w + gap)
            pdf.set_fill_color(*_CARD_BG)
            pdf.set_draw_color(*_BORDER)
            pdf.set_line_width(0.25)
            pdf.rect(cx, y0, card_w, card_h, style="FD")
            pdf.set_fill_color(*_GOLD)
            pdf.rect(cx, y0, card_w, 0.9, style="F")

            pdf.set_xy(cx + 2.5, y0 + 2.6)
            pdf.set_font("Helvetica", "B", 6.8)
            pdf.set_text_color(*_SLATE)
            pdf.cell(card_w - 5, 3.5, label)

            pdf.set_xy(cx + 2.5, y0 + 7.4)
            pdf.set_font("Helvetica", "B", 10.5)
            pdf.set_text_color(*val_color)
            pdf.cell(card_w - 5, 5.5, value)

        pdf.set_xy(_MARGIN, y0 + card_h + 4.0)

    def _draw_price_chart(snap: MarketSnapshot, x: float, y: float, w: float, h: float) -> None:
        pdf.set_fill_color(*_CARD_BG)
        pdf.set_draw_color(*_BORDER)
        pdf.set_line_width(0.25)
        pdf.rect(x, y, w, h, style="FD")

        pdf.set_xy(x + 3.5, y + 2.8)
        pdf.set_font("Helvetica", "B", 8)
        pdf.set_text_color(*_NAVY)
        pdf.cell(w - 7, 4.5, f"1-YEAR PRICE HISTORY ({_safe(currency_code)})")

        closes = _downsample(snap.closes)
        if len(closes) < 2:
            pdf.set_xy(x + 3.5, y + h / 2 - 2)
            pdf.set_font("Helvetica", "I", 8.5)
            pdf.set_text_color(*_SLATE)
            pdf.cell(w - 7, 5, "Insufficient price history for chart.", align="C")
            return

        lo, hi = min(closes), max(closes)
        span = hi - lo if hi > lo else max(hi * 0.1, 1.0)
        mid = (lo + hi) / 2.0

        px = x + 15.0
        py = y + 9.5
        pw = w - 19.0
        ph = h - 20.5

        # Horizontal grid lines + Y-axis labels
        pdf.set_font("Helvetica", "", 6.5)
        pdf.set_text_color(*_SLATE)
        pdf.set_draw_color(*_BORDER)
        pdf.set_line_width(0.2)
        for frac, val in ((0.0, hi), (0.5, mid), (1.0, lo)):
            gy = py + frac * ph
            pdf.line(px, gy, px + pw, gy)
            pdf.set_xy(x + 1.5, gy - 2.0)
            pdf.cell(12.5, 4, _fmt_short(val, sym), align="R")

        points: list[tuple[float, float]] = []
        n = len(closes)
        for i, val in enumerate(closes):
            tx = px + (i / (n - 1)) * pw
            ty = py + (1.0 - (val - lo) / span) * ph
            points.append((tx, ty))

        # Soft area fill under curve
        poly_pts = [(px, py + ph), *points, (px + pw, py + ph)]
        is_up = closes[-1] >= closes[0]
        pdf.set_fill_color(*(234, 245, 240) if is_up else (250, 236, 236))
        pdf.polygon(poly_pts, style="F")

        # Line curve
        line_color = _GAIN if is_up else _LOSS
        pdf.set_draw_color(*line_color)
        pdf.set_line_width(0.55)
        for i in range(len(points) - 1):
            pdf.line(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1])

        # Highlight final price point
        last_x, last_y = points[-1]
        pdf.set_fill_color(*_NAVY)
        pdf.ellipse(last_x - 1.1, last_y - 1.1, 2.2, 2.2, style="F")

        # Caption
        low_52 = snap.low_52w if snap.low_52w is not None else lo
        high_52 = snap.high_52w if snap.high_52w is not None else hi
        pos_str = f"{snap.pos_52w * 100:.0f}%" if snap.pos_52w is not None else "N/A"
        pdf.set_xy(x + 3.5, y + h - 7.0)
        pdf.set_font("Helvetica", "", 7)
        pdf.set_text_color(*_INK_MUTED)
        caption = _safe(f"52W Low: {sym}{low_52:.2f}  |  High: {sym}{high_52:.2f}  |  Pos: {pos_str}")
        pdf.cell(w - 7, 4.5, caption)

    def _draw_risk_and_scenarios(
        snap: MarketSnapshot,
        scen_list: list[Scenario],
        x: float,
        y: float,
        w: float,
        h: float,
    ) -> None:
        pdf.set_fill_color(*_CARD_BG)
        pdf.set_draw_color(*_BORDER)
        pdf.set_line_width(0.25)
        pdf.rect(x, y, w, h, style="FD")

        # --- Composite Risk Gauge ---
        score, _ = snap.risk()
        pdf.set_xy(x + 3.5, y + 2.8)
        pdf.set_font("Helvetica", "B", 8)
        pdf.set_text_color(*_NAVY)
        pdf.cell(45, 4.5, "COMPOSITE RISK GAUGE")

        pdf.set_xy(x + w - 40, y + 2.8)
        pdf.set_font("Helvetica", "B", 8)
        pdf.set_text_color(*_risk_color(score))
        score_text = f"{score}/10 ({_risk_label(score)})" if score is not None else "Unavailable"
        pdf.cell(36.5, 4.5, score_text, align="R")

        gx = x + 3.5
        gy = y + 9.0
        gw = w - 7.0
        gh = 3.2
        seg_colors = [
            (0.0, 0.3, (76, 183, 130)),
            (0.3, 0.6, (201, 164, 58)),
            (0.6, 1.0, (224, 88, 88)),
        ]
        for s_start, s_end, col in seg_colors:
            pdf.set_fill_color(*col)
            pdf.rect(gx + s_start * gw, gy, (s_end - s_start) * gw - 0.6, gh, style="F")

        if score is not None:
            marker_x = gx + ((max(1, min(10, score)) - 0.5) / 10.0) * gw
            pdf.set_fill_color(*_NAVY)
            pdf.ellipse(marker_x - 1.6, gy - 0.8, 3.2, gh + 1.6, style="F")
            pdf.set_fill_color(255, 255, 255)
            pdf.ellipse(marker_x - 0.65, gy + gh / 2 - 0.65, 1.3, 1.3, style="F")

        vol_str = f"{snap.annual_vol * 100:.1f}%" if snap.annual_vol is not None else "N/A"
        pdf.set_xy(gx, y + 14.2)
        pdf.set_font("Helvetica", "", 7)
        pdf.set_text_color(*_INK_MUTED)
        pdf.cell(gw, 4, f"Annualized Volatility: {vol_str}   |   Beta: {snap.beta:.2f}")

        # Divider
        div_y = y + 20.5
        pdf.set_draw_color(*_BORDER)
        pdf.set_line_width(0.2)
        pdf.line(gx, div_y, gx + gw, div_y)

        # --- Forecast Scenario Range Bars ---
        pdf.set_xy(gx, div_y + 2.2)
        pdf.set_font("Helvetica", "B", 8)
        pdf.set_text_color(*_NAVY)
        pdf.cell(gw, 4.5, "FORECAST SCENARIOS (7% DRIFT)")

        if not scen_list:
            pdf.set_xy(gx, div_y + 13)
            pdf.set_font("Helvetica", "I", 8)
            pdf.set_text_color(*_SLATE)
            pdf.cell(gw, 5, "Scenarios require >= 21 days of history.")
            return

        lo_all = min(s.bear for s in scen_list)
        hi_all = max(s.bull for s in scen_list)
        span = hi_all - lo_all if hi_all > lo_all else 1.0

        row_y = div_y + 8.5
        bar_x = gx + 8.5
        bar_w = 29.0
        val_x = bar_x + bar_w + 3.0
        val_w = gx + gw - val_x

        for sc in scen_list[:3]:
            short_lbl = sc.label.replace(" Year", "Y").replace(" year", "Y")
            pdf.set_xy(gx, row_y)
            pdf.set_font("Helvetica", "B", 7.2)
            pdf.set_text_color(*_NAVY)
            pdf.cell(8.0, 5, short_lbl)

            # Track background
            track_y = row_y + 1.6
            pdf.set_fill_color(*_BORDER)
            pdf.rect(bar_x, track_y, bar_w, 1.8, style="F")

            # Bear-to-Bull span
            x_bear = bar_x + ((sc.bear - lo_all) / span) * bar_w
            x_bull = bar_x + ((sc.bull - lo_all) / span) * bar_w
            x_base = bar_x + ((sc.base - lo_all) / span) * bar_w
            pdf.set_fill_color(*_SLATE)
            pdf.rect(x_bear, track_y, max(1.2, x_bull - x_bear), 1.8, style="F")

            # Gold Base marker
            pdf.set_fill_color(*_GOLD)
            pdf.ellipse(x_base - 1.3, track_y - 0.5, 2.6, 2.8, style="F")

            # Bear / Base / Bull compact labels
            pdf.set_xy(val_x, row_y)
            pdf.set_font("Helvetica", "", 6.8)
            pdf.set_text_color(*_INK_MUTED)
            vals_text = f"{_fmt_short(sc.bear, sym)} / {_fmt_short(sc.base, sym)} / {_fmt_short(sc.bull, sym)}"
            pdf.cell(val_w, 5, vals_text, align="R")

            row_y += 7.0

        pdf.set_xy(gx, y + h - 6.0)
        pdf.set_font("Helvetica", "I", 6.5)
        pdf.set_text_color(*_SLATE)
        pdf.cell(gw, 4, "Bear (5th) / Base (50th) / Bull (95th) - illustrative ranges, not advice.")

    def _draw_charts_row(snap: MarketSnapshot, scen_list: list[Scenario]) -> None:
        gap = 4.0
        col_w = (_USABLE_W - gap) / 2.0
        row_h = 54.0
        y0 = pdf.get_y()
        _draw_price_chart(snap, _MARGIN, y0, col_w, row_h)
        _draw_risk_and_scenarios(snap, scen_list, _MARGIN + col_w + gap, y0, col_w, row_h)
        pdf.set_xy(_MARGIN, y0 + row_h + 5.0)

    def _draw_section_heading(title: str) -> None:
        _ensure_space(24)
        pdf.ln(2.5)
        y = pdf.get_y()
        pdf.set_fill_color(*_SECTION_BG)
        pdf.rect(_MARGIN, y, _USABLE_W, 7.5, style="F")
        pdf.set_fill_color(*_GOLD)
        pdf.rect(_MARGIN, y, 2.2, 7.5, style="F")
        pdf.set_xy(_MARGIN + 4.5, y + 0.5)
        pdf.set_font("Helvetica", "B", 10.5)
        pdf.set_text_color(*_NAVY)
        pdf.cell(_USABLE_W - 6, 6.5, _safe(title), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_text_color(*_INK)
        pdf.ln(1.8)

    def _render_table(rows: list[list[str]]) -> None:
        if not rows:
            return
        col_count = max(len(r) for r in rows)
        if col_count == 0:
            return
        col_w = _USABLE_W / col_count
        line_h = 4.8
        pad_y = 1.6

        for i, row in enumerate(rows):
            while len(row) < col_count:
                row.append("")
            is_header = i == 0
            pdf.set_font("Helvetica", "B" if is_header else "", 8.5)
            max_lines = 1
            cleaned_cells = [_safe(_clean(cell)) for cell in row]
            for text in cleaned_cells:
                wrapped = pdf.multi_cell(
                    col_w - 3.0, line_h, text or " ", dry_run=True, output="LINES"
                )
                if isinstance(wrapped, list):
                    max_lines = max(max_lines, len(wrapped))
            cell_h = max_lines * line_h + 2 * pad_y

            _ensure_space(cell_h + 2)
            y_before = pdf.get_y()

            if is_header:
                pdf.set_fill_color(*_NAVY)
                pdf.set_text_color(255, 255, 255)
            elif i % 2 == 0:
                pdf.set_fill_color(*_ALT_ROW)
                pdf.set_text_color(*_INK)
            else:
                pdf.set_fill_color(255, 255, 255)
                pdf.set_text_color(*_INK)

            pdf.set_draw_color(*_BORDER)
            pdf.set_line_width(0.22)
            for j, text in enumerate(cleaned_cells):
                cx = _MARGIN + j * col_w
                pdf.rect(cx, y_before, col_w, cell_h, style="FD")
                pdf.set_xy(cx + 1.5, y_before + pad_y)
                pdf.multi_cell(col_w - 3.0, line_h, text, border=0, fill=False)

            pdf.set_xy(_MARGIN, y_before + cell_h)
        pdf.set_text_color(*_INK)
        pdf.ln(3)

    pdf = BriefPDF()
    pdf.alias_nb_pages()
    if sources:
        pdf.data_source = sources[0].get("publisher") or pdf.data_source
    pdf.set_margins(_MARGIN, _MARGIN, _MARGIN)
    pdf.set_auto_page_break(auto=True, margin=19)
    pdf.add_page()

    _draw_hero_banner()
    if snapshot is not None:
        _draw_kpi_strip(snapshot)
        _draw_charts_row(snapshot, scenarios or [])

    # Narrative markdown sections
    lines = brief_text.splitlines()
    i = 0
    while i < len(lines):
        raw = lines[i]
        stripped = raw.strip()
        cleaned = _clean(raw)

        if raw.lstrip().startswith("|"):
            table_lines = []
            while i < len(lines) and lines[i].lstrip().startswith("|"):
                table_lines.append(lines[i])
                i += 1
            rows = [
                [c.strip() for c in tl.strip().strip("|").split("|")]
                for tl in table_lines
                if not re.match(r"^\s*\|[\s:|-]+\|\s*$", tl)
            ]
            pdf.ln(1.5)
            _render_table(rows)
            continue

        if not cleaned:
            pdf.ln(1.5)
        elif re.match(r"^#{1,6}\s", raw):
            _draw_section_heading(cleaned)
        elif re.match(r"^[-*]\s|^\d+\.\s", stripped):
            text = _clean(re.sub(r"^[-*]\s|^\d+\.\s", "", stripped))
            _ensure_space(8)
            tag_match = re.match(r"^\[(GOOD|BAD|NEUTRAL)\]\s*(.*)$", text)
            pdf.set_x(_MARGIN + 3.5)
            if tag_match:
                tag, rest = tag_match.group(1), tag_match.group(2)
                tag_col = _GAIN if tag == "GOOD" else _LOSS if tag == "BAD" else _SLATE
                pdf.set_font("Helvetica", "B", 8.5)
                pdf.set_text_color(*tag_col)
                pdf.write(5.0, f"- [{tag}] ")
                pdf.set_font("Helvetica", "", 9.5)
                pdf.set_text_color(*_INK)
                pdf.multi_cell(
                    _USABLE_W - 6, 5.0, _safe(rest), new_x=XPos.LMARGIN, new_y=YPos.NEXT
                )
            else:
                pdf.set_font("Helvetica", "", 9.5)
                pdf.set_text_color(*_INK)
                pdf.multi_cell(
                    _USABLE_W - 6, 5.0, _safe("- " + text), new_x=XPos.LMARGIN, new_y=YPos.NEXT
                )
        elif re.match(r"^\*\*.*\*\*", stripped):
            rest = _clean(re.sub(r"^\*\*.*?\*\*:?\s*", "", stripped))
            label = re.search(r"\*\*(.*?)\*\*", stripped)
            _ensure_space(8)
            pdf.set_x(_MARGIN)
            if label:
                pdf.set_font("Helvetica", "B", 9.5)
                pdf.set_text_color(*_NAVY)
                pdf.write(5.2, _safe(label.group(1) + ": "))
                pdf.set_font("Helvetica", "", 9.5)
                pdf.set_text_color(*_INK)
                pdf.write(5.2, _safe(rest))
                pdf.ln(5.5)
            else:
                pdf.set_font("Helvetica", "", 9.5)
                pdf.multi_cell(0, 5.2, _safe(_clean(stripped)), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        else:
            _ensure_space(8)
            pdf.set_font("Helvetica", "", 9.5)
            pdf.set_text_color(*_INK)
            pdf.set_x(_MARGIN)
            pdf.multi_cell(0, 5.2, _safe(cleaned), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            pdf.ln(0.8)

        i += 1

    # Sources section
    if sources:
        _draw_section_heading("Sources & Data Provenance")
        for src in sources:
            index = src.get("index", "")
            headline = _safe(src.get("headline", ""))
            publisher = _safe(src.get("publisher") or "")
            published_at = src.get("published_at", "")
            if hasattr(published_at, "isoformat"):
                published_at = published_at.isoformat()
            source_url = src.get("source_url") or ""
            date_str = str(published_at)[:10] if published_at else ""
            meta = " - ".join(filter(None, [publisher, date_str]))
            src_label = f"[{index}] {headline}"
            if meta:
                src_label += f" ({meta})"
            _ensure_space(10)
            pdf.set_font("Helvetica", "", 8.5)
            pdf.set_text_color(*_INK)
            pdf.set_x(_MARGIN)
            pdf.multi_cell(
                _USABLE_W, 4.6, _safe(src_label), new_x=XPos.LMARGIN, new_y=YPos.NEXT
            )
            if source_url:
                pdf.set_font("Helvetica", "I", 7.8)
                pdf.set_text_color(*_SLATE)
                pdf.set_x(_MARGIN + 4)
                pdf.multi_cell(
                    _USABLE_W - 4, 4.2, _safe(source_url), new_x=XPos.LMARGIN, new_y=YPos.NEXT
                )
            pdf.ln(0.8)

    # Glossary page
    pdf.add_page()
    pdf.set_fill_color(*_NAVY)
    pdf.rect(0, 0, 210, 22, style="F")
    pdf.set_fill_color(*_GOLD)
    pdf.rect(0, 22, 210, 1.0, style="F")
    pdf.set_font("Helvetica", "B", 13.5)
    pdf.set_text_color(255, 255, 255)
    pdf.set_xy(_MARGIN, 6.5)
    pdf.cell(0, 9, "Glossary of Financial Metrics & Methodology", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_xy(_MARGIN, 28)

    GLOSSARY: list[tuple[str, str]] = [
        (
            "Current Price",
            "The last traded price of the stock as reported by the data provider. "
            "May be delayed by 15-20 minutes for most exchanges.",
        ),
        (
            "Day Change (%)",
            "The percentage difference between today's current price and the previous "
            "trading session's closing price. A positive value means the stock is up today.",
        ),
        (
            "Market Capitalisation",
            "Total market value of all outstanding shares (share price x total shares). "
            "Often grouped as small-cap (<2B), mid-cap (2B-10B), large-cap (10B-200B), and mega-cap (>200B).",
        ),
        (
            "P/E Ratio (Price-to-Earnings)",
            "Stock price divided by earnings per share (EPS). Indicates how much investors "
            "pay per unit of annual profit. High P/E suggests growth expectations; low P/E "
            "may indicate value or earnings pressure.",
        ),
        (
            "Annualised Volatility",
            "Measure of how much the stock fluctuates over a year, computed from daily return "
            "standard deviation scaled by sqrt(252) trading days. "
            f"Under {VOLATILITY_LOW_MAX:.0f}% = low, "
            f"{VOLATILITY_LOW_MAX:.0f}-{VOLATILITY_MODERATE_MAX:.0f}% = moderate, "
            f"over {VOLATILITY_MODERATE_MAX:.0f}% = high.",
        ),
        (
            "Beta",
            "Sensitivity relative to the broad market benchmark. Beta = 1.0 moves with the market; "
            "Beta > 1.0 amplifies market swings; Beta < 1.0 is less volatile than the market.",
        ),
        (
            "52-Week Position",
            "Where the current price sits inside its trailing 52-week low-to-high range "
            "(0% = 52-week low, 100% = 52-week high). "
            f"Above {POSITION_HIGH_MIN * 100:.0f}% = near highs; "
            f"below {POSITION_LOW_MAX * 100:.0f}% = near lows.",
        ),
        (
            "News Sentiment Score",
            "Aggregate score from -1.0 (very negative) to +1.0 (very positive) based on "
            "recent headlines only. Scores near 0 are neutral and do not predict future prices.",
        ),
        (
            "Composite Risk Score (1-10)",
            f"{risk_model_summary()} "
            "Scores 1-3 = Low, 4-6 = Moderate, 7-10 = High risk. Historical statistical estimate only.",
        ),
        (
            "Forecast Scenarios (Bear / Base / Bull)",
            "Illustrative price quantiles from a lognormal model (7% annual drift, constant trailing volatility): "
            "Bear = 5th percentile, Base = 50th percentile, Bull = 95th percentile. Not predictions.",
        ),
    ]

    for term, definition in GLOSSARY:
        _ensure_space(16)
        pdf.set_x(_MARGIN)
        pdf.set_font("Helvetica", "B", 9.5)
        pdf.set_text_color(*_NAVY)
        pdf.cell(0, 5.2, _safe(term), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_x(_MARGIN + 3)
        pdf.set_font("Helvetica", "", 8.8)
        pdf.set_text_color(*_INK_MUTED)
        pdf.multi_cell(
            _USABLE_W - 3, 4.6, _safe(definition), new_x=XPos.LMARGIN, new_y=YPos.NEXT
        )
        pdf.ln(1.8)

    return bytes(pdf.output())
