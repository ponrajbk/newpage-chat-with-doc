# Amazon Bedrock Knowledge Bases & AgentCore Harness

## Overview
Amazon Bedrock provides managed building blocks for enterprise Retrieval-Augmented Generation (RAG) and declarative AI agents:
- **Amazon Bedrock Knowledge Bases** handles document ingestion from Amazon S3, text parsing, chunking, embedding generation, and vector indexing.
- **Amazon Bedrock AgentCore Harness** (`AWS::BedrockAgentCore::Harness`) provides a configuration-only managed agent execution loop with declarative system prompts, skills (`SKILL.md`), session memory, and MCP gateway tools.

## Ingestion & Vector Storage Flow
1. Raw documents (`.pdf`, `.txt`, `.md`) are uploaded to an existing S3 bucket under a configured prefix (for example, `documents/`).
2. A Bedrock Data Source sync job (`StartIngestionJob`) parses files, splits them into overlapping chunks (e.g., `512` tokens with `15%` overlap), embeds them with `amazon.titan-embed-text-v2:0`, and indexes vectors in **Amazon S3 Vectors** (`S3_VECTORS`).

## AgentCore Memory & Skills
- **AgentCore Memory (`AWS::BedrockAgentCore::Memory`)**: Retains short-term conversational events for a configurable TTL (`EventExpiryDuration`, such as `3` days), keyed by `runtimeSessionId` and `runtimeUserId`.
- **AgentCore Skills (`SKILL.md`)**: Uses progressive disclosure—injecting concise skill metadata upfront and loading full operational instructions from S3 only when relevant, saving context tokens.

## Security & Authentication Pattern
In a fullstack deployment, **Amazon Cognito** issues RS256 JWTs to the Next.js frontend. The **FastAPI** backend validates each token against Cognito's JWKS endpoint before uploading documents to S3 or calling `bedrock-agentcore:invoke_harness`.
