# LangGraph

## Overview
LangGraph is an orchestration framework (from the LangChain ecosystem) for building **stateful, cyclic, multi-step AI agent workflows** modeled as directed graphs. Unlike linear DAG pipelines, LangGraph natively supports loops, conditional branching, human-in-the-loop checkpoints, and durable state persistence.

## Core Concepts
1. **State (`TypedDict` / Pydantic)**: A shared schema passed between nodes. Each node reads state and returns partial updates merged via reducer functions (e.g., appending messages).
2. **Nodes**: Python or TypeScript functions (or LLM/tool invocations) that perform a unit of work—such as `retrieve`, `grade_documents`, `generate`, or `web_search`.
3. **Edges & Conditional Edges**:
   - **Normal Edges**: Always transition from node A to node B.
   - **Conditional Edges**: Route dynamically based on state (e.g., if retrieved docs are irrelevant, loop back to `rewrite_query`; otherwise proceed to `generate`).
4. **Checkpointers & Persistence**: Save graph state at every super-step to SQLite, Postgres, or DynamoDB, enabling thread memory, crash recovery, and time-travel debugging.
5. **Human-in-the-Loop (Interrupts)**: Pause execution before sensitive tool calls (e.g., sending an email or executing a refund) for user approval.

## Common Agentic RAG Pattern in LangGraph (Corrective RAG)
```text
START -> retrieve -> grade_relevance
                        ├── relevant -> generate_with_citations -> END
                        └── low_score -> rewrite_query -> retrieve (max 2 retries)
```

## Key Trade-offs
- Ideal when workflows require deterministic state transitions, retries, or multi-agent handoffs.
- Overkill for straightforward single-turn Q&A where a managed harness or simple retrieve-then-generate call suffices.
