from fastapi import APIRouter, Depends

from app.auth.cognito import AuthenticatedUser, get_current_user
from app.core.config import Settings, get_settings
from app.models.schemas import ChatRequest, ChatResponse
from app.agent.core import ChatAgentProtocol, get_chat_agent

router = APIRouter(prefix="/chat", tags=["chat"])


def _agent_dep(settings: Settings = Depends(get_settings)) -> ChatAgentProtocol:
    return get_chat_agent(settings)


@router.post("", response_model=ChatResponse)
def chat_with_docs(
    payload: ChatRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    agent: ChatAgentProtocol = Depends(_agent_dep),
) -> ChatResponse:
    return agent.invoke(
        message=payload.message,
        user_sub=user.sub,
        session_id=payload.session_id,
    )
