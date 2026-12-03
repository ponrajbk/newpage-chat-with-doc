# Productionization & Scaling on a Hyperscaler (AWS)

Because the core AI stack already runs on managed AWS services (`Cognito`, `S3`, `Bedrock Knowledge Bases`, `AgentCore Memory`, and `AgentCore Harness`), scaling to production focuses on **multi-tenancy, asynchronous ingestion, runtime hosting, and automated evaluation**:

1. **Compute & Edge Hosting**
   - **UI (`ui/`)**: Deploy on **AWS Amplify Hosting** or **CloudFront + ECS Fargate / S3**, with WAF rate limiting.
   - **API (`api/`)**: Containerize via `api/Dockerfile` behind **ALB + ECS Fargate** (or AWS App Runner) with autoscaling on CPU/request count and IAM task roles (no static AWS keys).

2. **Multi-Tenant Document Isolation (Critical Gap in MVP)**
   - Currently, uploaded files live under a shared `DocsPrefix` (`documents/`).
   - For production multi-tenancy, store files under `documents/<tenant_id>/`, write Bedrock KB `.metadata.json` sidecar files containing `tenant_id`, and enforce metadata filtering (`equals: {"key": "tenant_id", "value": user.tenant_id}`) inside the Gateway retriever Lambda using the verified Cognito JWT claim—never trusting client-supplied tenant IDs.

3. **Asynchronous Ingestion & Resilience**
   - Move large uploads to **S3 Presigned URLs** so files never transit FastAPI memory.
   - Trigger Bedrock KB sync via **S3 EventBridge → SQS → Lambda/Step Functions** with debouncing/batching (since `StartIngestionJob` has concurrency limits per data source) and Dead-Letter Queues (DLQ) for failed/corrupted PDFs.
   - Enable Bedrock Data Automation / Textract OCR fallback for scanned PDFs.

4. **Security, Guardrails & Compliance**
   - Attach **Amazon Bedrock Guardrails** (PII redaction, topic denial, contextual grounding checks) to the model invocation path.
   - Move OpenSearch/S3/Gateway endpoints inside a private VPC with VPC endpoints and KMS CMK encryption.
   - Store Cognito/API secrets in AWS Secrets Manager / Parameter Store.

5. **Quality & Continuous Evaluation**
   - Build an offline golden dataset (Q&A pairs + expected source chunks) and run automated RAG metrics (context recall, faithfulness, answer relevance) in CI/CD before promoting prompt or chunking changes.
   - Export OpenTelemetry traces (`X-Request-Id` → AgentCore trace → Lambda span) to CloudWatch X-Ray / Langfuse.
