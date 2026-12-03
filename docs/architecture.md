# Architecture Overview

## High-Level System Diagram

```mermaid
flowchart LR
    Admin["Admin (Manual S3 Upload + Sync)"] -->|"aws s3 cp + StartIngestionJob"| S3["Existing S3 Bucket"]
    User["User Browser (Next.js + Tailwind)"] -->|"1. Sign Up / Sign In (SRP)"| Cognito["Amazon Cognito User Pool"]
    User -->|"2. Bearer JWT + POST /chat"| FastAPI["FastAPI Backend (Auth + Logging Middleware)"]
    FastAPI -->|"3. Verify RS256 JWT (JWKS)"| Cognito
    FastAPI -->|"4. LangChain Agent (ChatBedrockConverse)"| BedrockLLM["Amazon Bedrock Converse LLM"]
    FastAPI -->|"5. search_knowledge_base (managedSearchConfiguration)"| BedrockKB["Amazon Bedrock Knowledge Base"]
    FastAPI <-->|"6. Per-Session History"| Memory["BedrockMemoryManager"]
    S3 -->|"Chunk + Embed (Titan v2)"| BedrockKB
    BedrockKB -->|"Index Vectors"| S3Vectors["Amazon S3 Vectors Index"]
```

## Component Responsibilities

1. **UI (`ui/`)**: Next.js App Router + Tailwind CSS configured with semantic CSS-variable theme tokens (`tailwind.config.ts` + `globals.css`) supporting light/dark modes, Cognito authentication (`signUp`, `confirmRegistration`, `signIn`), a focused sidebar-free chat workspace, and `MarkupRenderer` with clickable `[n]` citation pills opening a collapsible Citation Inspector.
2. **API (`api/`)**: FastAPI + LangChain service modeled on `propucca/chat-bot`:
   - `app/auth/cognito.py`: Cognito JWKS JWT verification (`RS256`).
   - `app/core/logging.py`: `RequestLoggingMiddleware` emitting structured JSON logs with `X-Request-Id`.
   - `app/rag/retriever.py`: `BedrockKnowledgeBaseService` using `langchain_aws.retrievers.AmazonKnowledgeBasesRetriever` (`managedSearchConfiguration`).
   - `app/memory/bedrock_memory.py`: `BedrockMemoryManager` managing per-session `BaseChatMessageHistory` scoped by `(session_id, user_sub)`.
   - `app/agent/core.py`: `BedrockLangChainAgent` orchestrating `ChatBedrockConverse` + `search_knowledge_base` tool + memory.
3. **Infra (`infra/`)**: Three CloudFormation stacks (`cognito.yaml`, `knowledge-base.yaml`, `bedrock-agent.yaml`) provisioning Cognito auth, the S3 + S3 Vectors Knowledge Base, and a reference Bedrock Agent stack.
