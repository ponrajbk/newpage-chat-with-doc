# Key Decisions, Engineering Standards, AI Workflow & Next Steps

## e. Key Technical Decisions & Trade-offs
1. **Managed `AWS::Bedrock::Agent` over custom orchestration or Harness**: Declaring `Instruction`, `KnowledgeBases`, and `MemoryConfiguration` (`StorageDays: 3`) directly in `infra/bedrock-agent.yaml` (modeled on `propucca/chat-bot`) eliminates custom orchestration loops and extra gateway Lambdas while preserving full citation attribution via `invoke_agent`.
2. **Existing S3 bucket + prefix as CloudFormation parameters**: Using `DocsBucketName` and `DocsPrefix` avoids duplicating raw document storage, while `S3_VECTORS` provides the required Knowledge Base vector index cleanly in CloudFormation.
3. **Read-only, sidebar-free chat UX**: Keeping the UI focused solely on authentication and chat reduces clutter and prevents unauthorized modifications to the curated company knowledge base.
4. **Offline mock adapter (`USE_MOCK_AWS=true`)**: Keeps `pytest` deterministic and lets reviewers inspect the UI/API flow locally without live AWS credentials.

> `[AUTHOR NOTE: Replace or expand with the personal trade-offs you debated most during your 1-day build.]`

---

## f. Engineering Standards Followed (and Deliberately Skipped)

**Followed:**
- Modular CloudFormation stacks (`cognito`, `knowledge-base`, `bedrock-agent`) with explicit IAM least-privilege boundaries.
- Clean FastAPI separation: routers (`app/routers/`) vs. services (`app/services/`) vs. auth (`app/auth/`) vs. typed settings (`app/core/config.py`).
- Structured single-line JSON logging with `X-Request-Id` correlation.
- Theme-tokenized Tailwind config (`ui/tailwind.config.ts` + CSS variables) rather than ad-hoc colors.
- Unit & mocked integration tests (`api/tests/test_api.py`) for auth, JWT validation, and `invoke_agent` citation/memory extraction.

**Skipped / Deferred as Future Enhancements (acknowledged):**
- Admin document upload UI, S3 presigned uploads, and async Bedrock KB ingestion status polling (kept manual/read-only in MVP).
- Full streaming SSE token-by-token forwarding from `invoke_agent` to the Next.js UI (currently aggregated per turn).
- Automated UI E2E tests (Playwright) and live AWS integration tests in CI.
- Per-tenant S3 prefix isolation + `.metadata.json` KB filtering.

---

## g. How AI Coding Tools Were Used (`skills.md` Workflow)
To keep AI-generated code consistent, repeatable, and aligned with engineering preferences:
- **Scoped `skills.md` files per subsystem**: `ui/skills.md` enforces Tailwind theme tokens and isolated Cognito SDK boundaries; `api/skills.md` enforces thin routers, Pydantic schemas, dependency-injected AWS clients, and structured JSON logging.
- **Reference-driven IaC**: Modeled `infra/bedrock-agent.yaml` on an existing working AWS Bedrock Agent template (`propucca/chat-bot`) rather than inventing unverified resource schemas.
- **Do's & Don'ts**:
  - **Do:** Define folder structure, interfaces, and constraints first; require tests alongside endpoints.
  - **Don't:** Let AI dump monolithic single-file apps, invent undocumented CloudFormation properties, or write generic filler in `README.md` / `docs/`.

> `[AUTHOR NOTE: Add your own concrete examples of prompts you corrected, bugs you caught in AI output, and your personal Do's and Don'ts.]`

---

## h. What I'd Do Differently With More Time
1. Stream `invoke_agent` completion chunks end-to-end via FastAPI `StreamingResponse` (SSE) to Next.js.
2. Add an Admin-only document management portal with S3 presigned uploads and KB ingestion status tracking.
3. Add **per-tenant metadata filtering** (`tenant_id`) and a **RAG evaluation suite** (15–20 golden Q&A pairs) measuring retrieval recall@k and faithfulness.
4. Package `api/` + `ui/` with `docker-compose.yml` + GitHub Actions CI (`pytest`, `tsc --noEmit`, `cfn-lint`).

> `[AUTHOR NOTE: Customize this list with what you'd prioritize next based on your experience running the app.]`
