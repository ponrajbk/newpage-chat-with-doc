import logging
import time
import uuid
from typing import Any, Optional, Protocol

from fastapi import HTTPException, status
from langchain_aws import ChatBedrockConverse
from langchain_core.messages import HumanMessage

from app.agent.prompts import BASE_SYSTEM_PROMPT
from app.core.config import Settings, get_settings
from app.memory.bedrock_memory import BedrockMemoryManager
from app.models.schemas import ChatResponse, Citation
from app.rag.retriever import BedrockKnowledgeBaseService
from app.tools.kb_tools import create_knowledge_base_tool

try:
    from langchain.agents import create_agent

    HAS_CREATE_AGENT = True
except ImportError:
    HAS_CREATE_AGENT = False

try:
    from langgraph.prebuilt import create_react_agent

    HAS_LANGGRAPH_AGENT = True
except ImportError:
    HAS_LANGGRAPH_AGENT = False

logger = logging.getLogger("chat_docs_api.agent")


class ChatAgentProtocol(Protocol):
    def invoke(self, message: str, user_sub: str, session_id: str | None = None) -> ChatResponse:
        ...


def _normalize_session_id(session_id: str | None) -> str:
    if session_id and session_id.strip():
        return session_id.strip()
    return str(uuid.uuid4())


class BedrockLangChainAgent:
    """
    LangChain Bedrock Agent modeled on propucca/chat-bot/core/agent.py:
    - ChatBedrockConverse LLM
    - AmazonKnowledgeBasesRetriever (Knowledge Base RAG tool)
    - BedrockMemoryManager (session conversation history)
    """

    def __init__(
        self,
        settings: Settings,
        llm: Optional[Any] = None,
        retriever_service: Optional[BedrockKnowledgeBaseService] = None,
        memory_service: Optional[BedrockMemoryManager] = None,
    ) -> None:
        self.settings = settings
        self.retriever_service = retriever_service or BedrockKnowledgeBaseService(settings)
        self.memory_service = memory_service or BedrockMemoryManager()
        self._llm = llm

        if self._llm is None:
            try:
                self._llm = ChatBedrockConverse(
                    model_id=settings.bedrock_model_id,
                    region_name=settings.aws_region,
                    temperature=settings.bedrock_temperature,
                    max_tokens=settings.bedrock_max_tokens,
                )
                logger.info(
                    "Initialized ChatBedrockConverse",
                    extra={"extra_fields": {"model_id": settings.bedrock_model_id}},
                )
            except Exception as exc:
                logger.warning("ChatBedrockConverse initialization failed: %s", exc)
                self._llm = None

    def _build_agent_graph(self, citation_sink: list[Citation]) -> Any:
        if not self._llm:
            return None
        kb_tool = create_knowledge_base_tool(self.retriever_service, citation_sink)
        tools = [kb_tool]

        if HAS_CREATE_AGENT:
            return create_agent(
                model=self._llm,
                tools=tools,
                system_prompt=BASE_SYSTEM_PROMPT,
            )
        if HAS_LANGGRAPH_AGENT:
            return create_react_agent(
                model=self._llm,
                tools=tools,
                prompt=BASE_SYSTEM_PROMPT,
            )
        return None

    def invoke(self, message: str, user_sub: str, session_id: str | None = None) -> ChatResponse:
        resolved_session = _normalize_session_id(session_id)
        start = time.perf_counter()
        citations: list[Citation] = []

        history_store = self.memory_service.get_session_history(
            session_id=resolved_session,
            memory_id=user_sub,
        )
        agent_graph = self._build_agent_graph(citations)

        if agent_graph is None:
            formatted_ctx, direct_citations = self.retriever_service.retrieve_with_citations(message)
            if not direct_citations:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="Bedrock LLM and Knowledge Base retrieval are unavailable.",
                )
            answer = f"Retrieved Knowledge Base context for `{message}`:\n\n{formatted_ctx}"
            citations.extend(direct_citations)
        else:
            try:
                messages_payload = list(history_store.messages) + [HumanMessage(content=message)]
                invoked_state = agent_graph.invoke({"messages": messages_payload})
                res_messages = (
                    invoked_state.get("messages", [])
                    if isinstance(invoked_state, dict)
                    else []
                )
                if res_messages:
                    last_msg = res_messages[-1]
                    if isinstance(last_msg.content, list):
                        answer = "\n".join(
                            block.get("text", "") if isinstance(block, dict) else str(block)
                            for block in last_msg.content
                        ).strip()
                    else:
                        answer = str(last_msg.content).strip()
                else:
                    answer = str(invoked_state).strip()
            except Exception as exc:
                logger.error(
                    "LangChain Bedrock agent invocation failed: %s",
                    exc,
                    extra={"extra_fields": {"session_id": resolved_session}},
                )
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="Failed to invoke LangChain Bedrock Agent.",
                ) from exc

        self.memory_service.save_context(
            session_id=resolved_session,
            human_input=message,
            ai_output=answer,
            memory_id=user_sub,
        )

        latency_ms = round((time.perf_counter() - start) * 1000, 2)
        logger.info(
            "LangChain Bedrock agent turn completed",
            extra={
                "extra_fields": {
                    "session_id": resolved_session,
                    "invoke_agent_ms": latency_ms,
                    "citation_count": len(citations),
                }
            },
        )

        return ChatResponse(
            session_id=resolved_session,
            answer=answer,
            citations=citations,
            latency_ms=latency_ms,
            agent_id=self.settings.bedrock_model_id,
        )


class MockBedrockLangChainAgent:
    """Deterministic local mock for offline demos and testing."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def invoke(self, message: str, user_sub: str, session_id: str | None = None) -> ChatResponse:
        resolved_session = _normalize_session_id(session_id)
        return ChatResponse(
            session_id=resolved_session,
            answer=(
                f"[Mock LangChain Bedrock Agent] Received question for user `{user_sub}`: "
                f"\"{message}\".\n\n"
                "The agent retrieves relevant chunks from the Amazon Bedrock Knowledge Base "
                "using `AmazonKnowledgeBasesRetriever` [1] and synthesizes responses via "
                "`ChatBedrockConverse` [2].\n\n"
                "Sources:\n"
                "[1] 04-retrieval-augmented-generation.md\n"
                "[2] 09-aws-bedrock-agentcore.md"
            ),
            citations=[
                Citation(
                    citation_id=1,
                    filename="04-retrieval-augmented-generation.md",
                    source_uri="s3://demo-bucket/documents/04-retrieval-augmented-generation.md",
                    page="1",
                    excerpt="Retrieval-Augmented Generation (RAG) pairs an LLM with an external retrieval system so answers are grounded in curated documents.",
                ),
                Citation(
                    citation_id=2,
                    filename="09-aws-bedrock-agentcore.md",
                    source_uri="s3://demo-bucket/documents/09-aws-bedrock-agentcore.md",
                    page="1",
                    excerpt="Amazon Bedrock Knowledge Bases handles document chunking, embeddings, and vector indexing from S3.",
                ),
            ],
            latency_ms=36.0,
            agent_id=self.settings.bedrock_model_id,
        )


def get_chat_agent(settings: Settings | None = None) -> ChatAgentProtocol:
    cfg = settings or get_settings()
    if cfg.use_mock_aws:
        return MockBedrockLangChainAgent(cfg)
    return BedrockLangChainAgent(cfg)
