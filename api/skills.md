# FastAPI Backend Engineering Skill (`api/skills.md`)

This file governs all AI-assisted and human changes inside `api/`. Follow these rules strictly so every endpoint stays predictable, observable, and testable.

## Architecture & Boundaries
- **Thin routers, modular LangChain core**: Routers (`app/routers/`) validate HTTP inputs/outputs with Pydantic v2 models and delegate to `BedrockLangChainAgent` (`app/agent/core.py`). Never put `boto3` or LangChain calls directly inside route handlers.
- **Chat-bot RAG pattern**:
  - `app/rag/retriever.py` (`BedrockKnowledgeBaseService`) wraps `AmazonKnowledgeBasesRetriever`.
  - `app/tools/kb_tools.py` exposes `search_knowledge_base` as a LangChain `@tool` and captures structured `Citation` metadata.
  - `app/memory/bedrock_memory.py` (`BedrockMemoryManager`) manages per-session `BaseChatMessageHistory` scoped by `(session_id, user_sub)`.
  - `app/agent/core.py` wires `ChatBedrockConverse` + tools + memory (`create_agent` / `create_react_agent`).
- **Dependency-injected clients**: All AWS/LangChain integrations accept injected mocks so `pytest` runs deterministically without touching live AWS.
- **Config via `pydantic-settings`**: Read all environment variables in `app/core/config.py`. Never call `os.getenv` scattered across modules.

## Auth & Security Rules
- Validate Cognito JWTs (`Authorization: Bearer <token>`) against the Cognito User Pool JWKS endpoint with JWKS caching (`RS256`, `iss`, `exp`, `aud`/`client_id`).
- Extract `sub` into `AuthenticatedUser` and pass it as `memoryId` to `BedrockMemoryManager`.

## Logging & Observability
- Use `RequestLoggingMiddleware` in `app/core/logging.py` to attach a unique `X-Request-Id` header and emit structured single-line JSON logs with `request_id`, `method`, `path`, `status_code`, `latency_ms`, and `user_sub`.
- Log `invoke_agent_ms` and `citation_count` without logging raw JWTs or full document contents.

## Testing Standards
- Every endpoint or agent behavior must include `pytest` tests in `api/tests/` covering happy path, auth failure (`401`), and mocked LangChain KB retrieval + Bedrock memory lookup.
