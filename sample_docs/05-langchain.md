# LangChain

## Overview
LangChain is an open-source framework for building LLM-powered applications by composing modular abstractions for prompts, models, document loaders, text splitters, vector stores, and tool-calling chains.

## Core Building Blocks
- **ChatModels & Embeddings**: Uniform interfaces (`ChatOpenAI`, `ChatBedrockConverse`, `BedrockEmbeddings`) allowing teams to swap model providers with minimal code changes.
- **Prompt Templates**: Parameterized system and human message templates with structured variable injection.
- **LCEL (LangChain Expression Language)**: Composes runnable steps using the pipe operator (`prompt | model | parser`), supporting streaming, batching, and async execution out of the box.
- **Document Loaders & Text Splitters**: Utilities such as `PyPDFLoader` and `RecursiveCharacterTextSplitter` for preparing RAG corpora.
- **Retrievers & VectorStores**: Standardized `.invoke(query)` retriever interface over Postgres `pgvector`, Qdrant, OpenSearch, or Amazon Bedrock Knowledge Bases.

## When to Use LangChain vs. Direct SDKs
- **Strengths**: Rapid prototyping, large integration ecosystem (100+ vector stores, loaders, and model providers), native tracing integration with LangSmith.
- **Trade-offs**:
  - Heavy abstraction layers can obscure exact prompts, token counts, and error paths during debugging.
  - Rapid API churn across versions can increase maintenance overhead for simple 100-line RAG pipelines.
  - Many production teams use direct provider SDKs (`boto3`, `openai`, `anthropic`) for core inference while borrowing only small utilities or LangGraph for stateful workflows.
