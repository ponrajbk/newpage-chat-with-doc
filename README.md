# Chat With Your Docs — Conversational RAG Assistant

A fullstack conversational AI assistant that lets authenticated users ask questions against a curated company knowledge base stored in **Amazon S3** and indexed by **Amazon Bedrock Knowledge Bases**, with **LangChain (`langchain-aws`)** retrieval, **Amazon Cognito** authentication, **Markdown + GFM rendering**, and an interactive **Citation Inspector**.

> **Note on Evaluation / Authorship:** Technical implementation details, setup commands, and stack mappings below reflect the actual codebase. Personal reflections, trade-offs, and media marked `[AUTHOR TODO]` in this file and `docs/` are reserved for the author's own words.

---

## Technologies Used

| Layer | Technology / Library | Purpose |
| :--- | :--- | :--- |
| **Frontend** | **Next.js 15 (App Router)**, **React 19**, **TypeScript** | Single-page conversational workspace with strict typing |
| **Styling & Theme** | **Tailwind CSS v3** + CSS custom properties | Semantic light/dark design tokens (`surface`, `ink`, `accent`, `border-subtle`) |
| **Markdown Renderer** | Custom **`MarkupRenderer`** (`lucide-react` icons) | Renders GFM tables, syntax-highlighted code blocks with copy, GitHub callouts (`[!NOTE]`, `[!TIP]`, `[!WARNING]`), task lists, and clickable `[n]` citation pills |
| **Authentication** | **Amazon Cognito** (`amazon-cognito-identity-js` + `PyJWT` JWKS) | Email sign-up, verification code, SRP sign-in, and RS256 JWT validation on every API request |
| **Backend API** | **Python**, **FastAPI**, **Uvicorn**, **Pydantic v2 / pydantic-settings** | Typed REST endpoints (`/health`, `/chat`), CORS, and `X-Request-Id` JSON logging middleware |
| **LLM & Orchestration** | **LangChain (`langchain`, `langchain-core`, `langchain-aws`)** | `ChatBedrockConverse` (`apac.amazon.nova-pro-v1:0` / Bedrock Converse models) + `create_agent` / `create_react_agent` tool-calling loop |
| **RAG & Vector Store** | **Amazon Bedrock Knowledge Bases** (`AmazonKnowledgeBasesRetriever`) + **Amazon S3** + **Amazon S3 Vectors** | Reads curated `.md`/`.pdf`/`.txt` files from your existing S3 bucket/prefix, chunks (`512` tokens, `15%` overlap), embeds (`amazon.titan-embed-text-v2:0`), and indexes in `S3_VECTORS` |
| **Session Memory** | **Per-session `BedrockChatMessageHistory`** (`BedrockMemoryManager`) | Maintains multi-turn conversation context keyed by `(session_id, user_sub)` |
| **Infrastructure as Code** | **AWS CloudFormation** (`infra/*.yaml`) + PowerShell (`deploy.ps1`) | Modular stacks for Cognito, Knowledge Base + S3 Vectors, and Bedrock Agent |
| **Testing** | **Pytest**, **FastAPI `TestClient`**, **TypeScript (`tsc --noEmit`)** | Unit & mocked integration tests for auth, JWT verification, KB config, and agent turns |

---

## Repository Structure

```text
.
├── .env.example                           # Environment template for API & UI
├── .gitignore
├── README.md                              # Project overview, implementation & setup guide
├── api/                                   # FastAPI + LangChain backend
│   ├── skills.md                          # AI coding & engineering conventions for api/
│   ├── Dockerfile
│   ├── pyproject.toml                     # Pytest configuration
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py                        # FastAPI factory, CORS, RequestLoggingMiddleware
│   │   ├── agent/
│   │   │   ├── core.py                    # BedrockLangChainAgent (ChatBedrockConverse + graph + mock mode)
│   │   │   └── prompts.py                 # Grounded system prompt & prompt-injection guardrails
│   │   ├── auth/
│   │   │   └── cognito.py                 # Cognito JWKS RS256 JWT verifier & get_current_user dependency
│   │   ├── core/
│   │   │   ├── config.py                  # Pydantic Settings (typed env config)
│   │   │   └── logging.py                 # Single-line JSON formatter + X-Request-Id middleware
│   │   ├── memory/
│   │   │   └── bedrock_memory.py          # BedrockMemoryManager & per-session message history
│   │   ├── models/
│   │   │   └── schemas.py                 # Pydantic schemas (ChatRequest, ChatResponse, Citation, HealthResponse)
│   │   ├── rag/
│   │   │   └── retriever.py               # BedrockKnowledgeBaseService (AmazonKnowledgeBasesRetriever)
│   │   ├── routers/
│   │   │   ├── chat.py                    # POST /chat (JWT protected)
│   │   │   └── health.py                  # GET /health
│   │   └── tools/
│   │       └── kb_tools.py                # LangChain @tool (search_knowledge_base) + citation capture
│   └── tests/
│       └── test_api.py                    # Pytest suite (health, 401 auth, RS256 JWT, LangChain RAG, KB config)
├── ui/                                    # Next.js + Tailwind frontend
│   ├── skills.md                          # AI coding & design-token conventions for ui/
│   ├── Dockerfile
│   ├── next.config.mjs
│   ├── package.json
│   ├── postcss.config.mjs
│   ├── tailwind.config.ts                 # Semantic theme tokens (surface, ink, accent, status)
│   ├── tsconfig.json
│   └── src/
│       ├── app/
│       │   ├── globals.css                # Light/dark CSS variables
│       │   ├── layout.tsx
│       │   └── page.tsx                   # Auth gate -> ChatWorkspace
│       ├── components/
│       │   ├── AuthScreen.tsx             # Cognito Sign In / Sign Up / Email Verification UI
│       │   ├── ChatWorkspace.tsx          # Focused sidebar-free chat UI + Citation Inspector drawer
│       │   └── MarkupRenderer.tsx         # Markdown/GFM/code/callout renderer with clickable [n] citations
│       └── lib/
│           ├── api.ts                     # Typed FastAPI fetch client
│           └── cognito.ts                 # Cognito UserPool SRP & session helper
├── infra/                                 # Modular AWS CloudFormation templates
│   ├── cognito.yaml                       # Cognito User Pool & SPA App Client
│   ├── knowledge-base.yaml                # Bedrock KB (existing S3 bucket/prefix) + S3 Vectors index
│   ├── bedrock-agent.yaml                 # Reference AWS::Bedrock::Agent + live alias
│   └── deploy.ps1                         # Sequential CloudFormation deploy script
├── sample_docs/                           # Curated knowledge base source files for S3 upload
│   ├── 01-artificial-intelligence.md
│   ├── 02-machine-learning.md
│   ├── 03-large-language-models.md
│   ├── 04-retrieval-augmented-generation.md
│   ├── 05-langchain.md
│   ├── 06-langgraph.md
│   ├── 07-langsmith.md
│   ├── 08-model-context-protocol.md
│   └── 09-aws-bedrock-agentcore.md
└── docs/                                  # Detailed assignment write-up
    ├── architecture.md                    # Architecture & component flows
    ├── rag-and-llm-decisions.md           # Chunking, models, retrieval, guardrails, observability
    ├── productionization.md               # Hyperscaler scaling, multi-tenant ACLs, async pipelines
    └── ai-workflow-and-standards.md       # Key decisions, engineering standards, AI usage & next steps
```

---

## How It Is Implemented

```mermaid
flowchart LR
    Admin["Admin (Manual S3 Upload + Sync)"] -->|"aws s3 cp + start-ingestion-job"| S3["Existing S3 Bucket (DocsPrefix)"]
    S3 -->|"Chunk (512 tok / 15%) + Embed (Titan v2)"| KB["Bedrock Knowledge Base"]
    KB -->|"Index Vectors"| S3V["Amazon S3 Vectors Index"]

    User["User Browser (Next.js + Tailwind)"] -->|"1. Sign In / Sign Up (SRP)"| Cognito["Amazon Cognito User Pool"]
    User -->|"2. Bearer JWT + POST /chat"| API["FastAPI (Auth + JSON Logging)"]
    API -->|"3. Verify RS256 JWT (JWKS)"| Cognito
    API -->|"4. LangChain Agent + Memory"| LLM["ChatBedrockConverse (Bedrock LLM)"]
    API -->|"5. search_knowledge_base (managedSearchConfiguration)"| KB
```

1. **Curated, Read-Only Knowledge Base (`infra/knowledge-base.yaml` + `sample_docs/`):**
   - Documents are managed centrally in an existing S3 bucket (`DocsBucketName` + `DocsPrefix`) and indexed into `AWS::S3Vectors::VectorBucket` / `Index` using `amazon.titan-embed-text-v2:0`.
   - End users cannot upload or mutate documents through the UI or API—everyone who signs in queries the curated company knowledge base safely.

2. **Authentication & API Gateway (`ui/src/lib/cognito.ts` + `api/app/auth/cognito.py`):**
   - Users register, verify via email code, and sign in through `AuthScreen.tsx` using Amazon Cognito SRP flows.
   - Next.js sends the Cognito `idToken` in `Authorization: Bearer <token>`. FastAPI verifies the `RS256` signature against Cognito's cached JWKS endpoint, validates `iss` and `aud`/`client_id`, and binds `user.sub` into structured request logs (`X-Request-Id`).

3. **LangChain Agent & Knowledge Base Retrieval (`api/app/agent/core.py` + `api/app/rag/retriever.py`):**
   - `BedrockKnowledgeBaseService` wraps `AmazonKnowledgeBasesRetriever` using `managedSearchConfiguration` (`numberOfResults: BEDROCK_KB_TOP_K`).
   - `create_knowledge_base_tool` exposes `search_knowledge_base` to `BedrockLangChainAgent` (`ChatBedrockConverse` + `create_agent` / `create_react_agent`), formatting chunks as `[1]`, `[2]` and capturing structured `Citation` objects (`filename`, `source_uri`, `page`, `score`, `excerpt`).
   - `BedrockMemoryManager` maintains multi-turn history per `(session_id, user_sub)`.

4. **Chat UI & Markdown Renderer (`ui/src/components/ChatWorkspace.tsx` + `MarkupRenderer.tsx`):**
   - Clean, sidebar-free chat layout with proper `min-h-0` flex scrolling, auto-scroll, copy button, and light/dark theme switching.
   - `MarkupRenderer` parses headings, GFM tables, syntax-highlighted code blocks, GitHub callouts, lists, and inline `[n]` citation buttons that open the right-hand **Citation Inspector** drawer with the exact retrieved passage and score.

---

## a. Quick Setup Instructions

### Option 1: Deploy to AWS + Run Locally

1. **Deploy CloudFormation stacks** (requires AWS CLI v2 and an existing S3 bucket):
   ```powershell
   .\infra\deploy.ps1 -DocsBucketName <your-existing-bucket> -DocsPrefix "documents/" -Region ap-southeast-1
   ```
   This deploys:
   1. `infra/cognito.yaml` — Cognito User Pool & SPA App Client
   2. `infra/knowledge-base.yaml` — Bedrock Knowledge Base reading `DocsBucketName/DocsPrefix` + S3 Vectors index
   3. `infra/bedrock-agent.yaml` — Reference Bedrock Agent stack

2. **Upload curated Knowledge Base documents & sync Bedrock KB**:
   ```powershell
   aws s3 cp .\sample_docs\ s3://<your-existing-bucket>/documents/ --recursive --region ap-southeast-1
   aws bedrock-agent start-ingestion-job --knowledge-base-id <KB_ID> --data-source-id <DS_ID> --region ap-southeast-1
   ```

3. **Configure environment variables**:
   - Create `api/.env` from `.env.example` with `AWS_REGION`, `BEDROCK_MODEL_ID`, `BEDROCK_KB_ID`, `COGNITO_USER_POOL_ID`, and `COGNITO_CLIENT_ID`.
   - Create `ui/.env.local` with `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_AWS_REGION`, `NEXT_PUBLIC_COGNITO_USER_POOL_ID`, and `NEXT_PUBLIC_COGNITO_CLIENT_ID`.

4. **Start the FastAPI backend**:
   ```powershell
   cd api
   python -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
   ```

5. **Start the Next.js UI**:
   ```powershell
   cd ui
   npm install
   npm run dev
   ```
   Open `http://localhost:3000`.

### Option 2: Offline Mock Mode (No AWS Credentials Required)
- In `api/.env`: set `USE_MOCK_AWS=true` and `DEMO_BYPASS_AUTH=true`.
- In `ui/.env.local`: set `NEXT_PUBLIC_DEMO_MODE=true`.

### Verification & Checks
```powershell
# Backend tests (from api/)
.\.venv\Scripts\python.exe -m pytest -v

# Frontend typecheck & production build (from ui/)
npm run typecheck
npm run build
```

---

## b–h. Detailed Assignment Documentation
- **b. Architecture Overview:** [docs/architecture.md](docs/architecture.md)
- **c. Hyperscaler Productionization & Scaling:** [docs/productionization.md](docs/productionization.md)
- **d. RAG / LLM Approach, Guardrails & Observability:** [docs/rag-and-llm-decisions.md](docs/rag-and-llm-decisions.md)
- **e–h. Key Decisions, Engineering Standards, AI Usage & Next Steps:** [docs/ai-workflow-and-standards.md](docs/ai-workflow-and-standards.md)

---

## Screenshots & Demo Video
`[AUTHOR TODO: Add screenshots of Cognito Sign-In, Chat with MarkupRenderer + Citation Inspector, and link to demo video]`
