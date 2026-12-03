# Large Language Models (LLMs)

## Overview
Large Language Models (LLMs) are Transformer-based neural networks trained on vast text and code corpora to predict the next token given prior context. At scale, they exhibit strong capabilities in reasoning, summarization, translation, code generation, and tool calling.

## Core Architecture Concepts
- **Tokenization**: Text is split into subword tokens (BPE / SentencePiece). Cost, latency, and context limits are measured in tokens (~4 English characters per token on average).
- **Self-Attention**: Allows each token in the context window to attend to relevant earlier tokens, capturing long-range dependencies.
- **Context Window**: The maximum number of input + output tokens a model can process in a single request (ranging from 8K to 1M+ tokens).
- **Temperature & Top-P**:
  - Low temperature (`0.0–0.2`) produces deterministic, factual answers ideal for RAG and tool use.
  - Higher temperature (`0.7–1.0`) increases creativity and lexical diversity.

## Post-Training & Alignment
1. **Pre-training**: Self-supervised next-token prediction on web, books, and code data.
2. **Supervised Fine-Tuning (SFT)**: Instruction-following datasets teach conversational helpfulness.
3. **Preference Alignment (RLHF / DPO)**: Reduces harmful, toxic, or unhelpful responses.

## Common Failure Modes
- **Knowledge Cutoff & Hallucination**: Pre-trained weights freeze at training time and have no access to private company documents without retrieval.
- **Context Rot ("Lost in the Middle")**: Accuracy can degrade when critical facts are buried inside overly long, noisy prompts.
- **Prompt Injection**: Untrusted user or retrieved document text can attempt to override system instructions.

## Mitigation Strategies
- Ground responses with **RAG** and explicit source citations.
- Use **structured outputs** (JSON schemas / tool schemas) for deterministic downstream integration.
- Enforce **guardrails** for PII redaction, topic constraints, and relevance thresholds.
