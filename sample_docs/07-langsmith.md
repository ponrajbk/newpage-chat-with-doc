# LangSmith

## Overview
LangSmith is an observability, tracing, prompt-engineering, and evaluation platform for LLM applications. While tightly integrated with LangChain and LangGraph, its SDK and OpenTelemetry collectors can instrument any Python or TypeScript LLM pipeline.

## Key Capabilities
1. **End-to-End Tracing**:
   - Captures nested spans for every chain, retriever lookup, tool call, and LLM generation.
   - Records exact prompt inputs, retrieved documents, token usage, latency (TTFT and total), and errors.
2. **Datasets & Automated Evaluations**:
   - Curate golden input/expected-output datasets from production edge cases.
   - Run LLM-as-a-judge or deterministic evaluators (exact match, JSON validity, groundedness, retrieval recall@k) in CI/CD before deploying prompt or chunking changes.
3. **Prompt Hub & Playground**:
   - Version system prompts independently from application code and compare model outputs side-by-side.
4. **Online Monitoring & Feedback**:
   - Attach user thumbs-up/thumbs-down feedback directly to trace IDs and alert on latency spikes or hallucination rates.

## Observability Best Practices in RAG
Always log at minimum: `request_id`, `session_id`, `user_id` (pseudonymized), retrieved `chunk_id`s + similarity scores, model ID, token counts, and end-to-end latency.
