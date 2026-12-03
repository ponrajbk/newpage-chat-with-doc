# Model Context Protocol (MCP)

## Overview
The Model Context Protocol (MCP) is an open standard that defines a uniform JSON-RPC interface between AI applications (hosts/clients) and external data sources, tools, or prompt templates (MCP servers). It acts like a "USB-C port for AI tools," replacing bespoke one-off integrations with a single reusable protocol.

## Core Primitives
1. **Tools**: Executable actions the model can invoke (e.g., `retrieve_documents`, `run_sql_query`, `create_ticket`), each described by a name, description, and JSON Schema input specification.
2. **Resources**: Read-only contextual data exposed via URIs (files, database rows, API snapshots) that clients can inspect or attach to prompts.
3. **Prompts**: Reusable, parameterized prompt templates surfaced by a server.

## Transport Mechanisms
- **stdio**: Local subprocess communication for CLI tools and desktop IDE assistants.
- **Streamable HTTP / SSE**: Remote network transport for cloud services, enterprise gateways, and multi-user web applications.

## MCP in AWS Bedrock AgentCore Gateway
Amazon Bedrock AgentCore Gateway exposes internal AWS targets—such as AWS Lambda functions, OpenAPI endpoints, and Amazon Bedrock Knowledge Base retrievers—as standardized **MCP tools**. An `AWS::BedrockAgentCore::Harness` connects to the Gateway, discovers allowed tool schemas (`AllowedTools`), and executes multi-step retrieval without custom glue code.
