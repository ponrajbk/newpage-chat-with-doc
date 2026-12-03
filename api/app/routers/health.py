from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.models.schemas import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    return HealthResponse(
        status="ok",
        mode="mock" if settings.use_mock_aws else "aws",
        region=settings.aws_region,
        agent_configured=bool(settings.bedrock_model_id),
        kb_configured=bool(settings.bedrock_kb_id),
    )
