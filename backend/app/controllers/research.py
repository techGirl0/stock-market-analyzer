from uuid import UUID

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse

from app.core.rate_limit import research_limiter
from app.dependencies import get_current_user, get_research_service
from app.schemas.ai import AiBriefResponse
from app.schemas.research import ChatRequest, ChatResponse, ExplainResponse
from app.services.research import ResearchService
from app.utils.pdf import build_brief_pdf

router = APIRouter(prefix="/instruments", tags=["research"])


@router.post("/{symbol}/brief", response_model=AiBriefResponse)
async def brief(
    symbol: str,
    user_id: UUID = Depends(get_current_user),
    service: ResearchService = Depends(get_research_service),
):
    research_limiter.check(f"brief:{user_id}")
    return await service.brief(symbol)


@router.post("/{symbol}/chat", response_model=ChatResponse)
async def chat(
    symbol: str,
    payload: ChatRequest,
    user_id: UUID = Depends(get_current_user),
    service: ResearchService = Depends(get_research_service),
):
    research_limiter.check(f"chat:{user_id}")
    return await service.chat(symbol, payload.messages, payload.user_message)


@router.get("/{symbol}/brief/pdf")
async def brief_pdf(
    symbol: str,
    user_id: UUID = Depends(get_current_user),
    service: ResearchService = Depends(get_research_service),
):
    research_limiter.check(f"brief_pdf:{user_id}")
    result, snap, scenarios = await service.brief_with_snapshot(symbol)
    pdf_bytes = build_brief_pdf(
        ticker=result.ticker,
        company_name=result.company_name,
        brief_text=result.brief_text,
        fetched_at=result.as_of.isoformat(),
        sources=[s.model_dump() for s in result.sources],
        snapshot=snap,
        scenarios=scenarios,
    )
    filename = f"{result.ticker}_research_brief.pdf"
    return StreamingResponse(
        iter([pdf_bytes]),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/{symbol}/explain/risk", response_model=ExplainResponse)
async def explain_risk(
    symbol: str,
    user_id: UUID = Depends(get_current_user),
    service: ResearchService = Depends(get_research_service),
):
    research_limiter.check(f"explain_risk:{user_id}")
    return await service.explain_risk(symbol)


@router.post("/{symbol}/explain/volatility", response_model=ExplainResponse)
async def explain_volatility(
    symbol: str,
    user_id: UUID = Depends(get_current_user),
    service: ResearchService = Depends(get_research_service),
):
    research_limiter.check(f"explain_volatility:{user_id}")
    return await service.explain_volatility(symbol)


@router.post("/{symbol}/explain/scenarios", response_model=ExplainResponse)
async def explain_scenarios(
    symbol: str,
    user_id: UUID = Depends(get_current_user),
    service: ResearchService = Depends(get_research_service),
):
    research_limiter.check(f"explain_scenarios:{user_id}")
    return await service.explain_scenarios(symbol)
