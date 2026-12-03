from typing import Optional
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str
    mode: str
    region: str
    agent_configured: bool
    kb_configured: bool


class Citation(BaseModel):
    citation_id: int
    filename: str
    source_uri: Optional[str] = None
    page: Optional[str] = None
    score: Optional[float] = None
    excerpt: Optional[str] = None


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)
    session_id: Optional[str] = Field(
        default=None,
        description="Session ID passed to Amazon Bedrock Agent for multi-turn context and 3-day SESSION_SUMMARY memory.",
    )


class ChatResponse(BaseModel):
    session_id: str
    answer: str
    citations: list[Citation] = Field(default_factory=list)
    latency_ms: float
    agent_id: str
