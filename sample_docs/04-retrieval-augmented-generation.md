# Retrieval-Augmented Generation (RAG)

## Overview
Retrieval-Augmented Generation (RAG) pairs an LLM with an external retrieval system so answers are grounded in up-to-date, private, or domain-specific documents rather than relying solely on parametric model weights.

## End-to-End RAG Pipeline

### 1. Ingestion & Parsing
- Extract clean text and structural metadata (filename, page number, section headers, timestamps) from PDFs, Markdown, HTML, or office documents.
- Preserve metadata alongside every chunk to support **citations** and **access-control filtering (ACLs)**.

### 2. Chunking Strategies
- **Fixed-Size Chunking**: Split every `N` tokens (e.g., `400–600` tokens) with `10–20%` overlap so sentences at boundaries retain context.
- **Recursive / Structure-Aware Chunking**: Split along headings, paragraphs, and markdown sections before falling back to character limits.
- **Hierarchical (Parent-Child) Chunking**: Index small child chunks (`~200` tokens) for precise vector matching, then return the larger parent chunk (`~1000` tokens) to the LLM.
- **Semantic Chunking**: Split when embedding similarity between adjacent sentences drops below a threshold.

### 3. Indexing & Retrieval
- **Dense Vector Search**: Captures semantic paraphrases and conceptual similarity.
- **Sparse / Lexical Search (BM25)**: Excels at exact identifiers, error codes, acronyms, and product SKUs.
- **Hybrid Search (Dense + BM25 + RRF)**: Combines both via Reciprocal Rank Fusion and optionally applies a **cross-encoder reranker** for top precision.

### 4. Grounded Generation & Guardrails
- Filter retrieved chunks by a **minimum relevance score** before generation.
- Instruct the LLM to cite `[1]`, `[2]` inline and refuse gracefully when evidence is missing.
- Evaluate continuously on **Context Recall**, **Faithfulness (Groundedness)**, and **Answer Relevance**.
