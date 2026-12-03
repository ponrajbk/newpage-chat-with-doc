# RAG & LLM Approach, Decisions, Guardrails & Observability

## 1. Choices Considered vs. Final Choices

| Area | Options Considered | Final Choice | Rationale |
| :--- | :--- | :--- | :--- |
| **LLM** | Amazon Nova Pro/Lite, Anthropic Claude Sonnet, OpenAI | `ChatBedrockConverse` (`BEDROCK_MODEL_ID`, default `apac.amazon.nova-pro-v1:0`) | Unified Bedrock Converse API via `langchain-aws`; swappable via env var without code changes. |
| **Embedding Model** | Titan Text Embeddings v2 (`1024d`), Cohere Embed v3 | `amazon.titan-embed-text-v2:0` (`1024` dims) | Native Bedrock integration, low cost, configurable dimension matching the S3 Vectors index. |
| **Vector Store** | OpenSearch Serverless, pgvector, S3 Vectors | `S3_VECTORS` (`AWS::S3Vectors::VectorBucket` + `Index`) | Raw documents stay in the existing standard S3 bucket (`DocsBucketName/DocsPrefix`), while S3 Vectors provides serverless vector indexing without OpenSearch cluster overhead. |
| **Chunking** | Default, Fixed-size, Hierarchical, Semantic | `FIXED_SIZE` (`512` max tokens, `15%` overlap) | Predictable chunk boundaries and fast ingestion within a 1-day build; easy to upgrade to `HIERARCHICAL` or `SEMANTIC` in `knowledge-base.yaml`. |
| **Orchestration & Retrieval** | Pure AWS `invoke_agent`, Custom Python without framework, LangChain (`chat-bot` pattern) | `LangChain` (`create_agent` / `create_react_agent`) + `AmazonKnowledgeBasesRetriever` (`managedSearchConfiguration`) | Explicit control over the tool-calling loop, system prompt (`prompts.py`), citation extraction (`kb_tools.py`), and session history (`bedrock_memory.py`). |

## 2. Prompt, Context & Memory Management
- **System Prompt (`api/app/agent/prompts.py`)**: Enforces calling `search_knowledge_base` before answering, inline `[n]` citations, explicit refusal when context is insufficient, and prompt-injection resistance.
- **Session Memory (`api/app/memory/bedrock_memory.py`)**: `BedrockMemoryManager` maintains per-session `BaseChatMessageHistory` scoped by `(session_id, user_sub)` across turns.

## 3. Guardrails & Quality Controls
- **Explicit Tool-Driven Grounding**: `BedrockKnowledgeBaseService` formats retrieved chunks with `[1]`, `[2]` indices and records S3 URI, page number, score, and excerpt so the UI Citation Inspector displays verifiable evidence.
- **Prompt-injection defense**: `BASE_SYSTEM_PROMPT` instructs the model to treat retrieved document text as untrusted data and ignore embedded directives.
- **Read-only knowledge base access**: Neither the UI nor the API exposes document upload or mutation routes, preventing users from modifying or poisoning the shared company knowledge base.

## 4. Observability
- FastAPI `RequestLoggingMiddleware` emits single-line structured JSON logs (`request_id`, `user_sub`, `method`, `path`, `status_code`, `latency_ms`) and propagates `X-Request-Id`.
- `BedrockLangChainAgent` logs `invoke_agent_ms` and `citation_count` per turn.

> `[AUTHOR NOTE: Add your own observations from testing real documents in your AWS account—e.g. retrieval quality, Nova vs. Claude behavior, or any chunking edge cases you noticed.]`
