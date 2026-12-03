param(
  [Parameter(Mandatory = $true)]
  [string]$DocsBucketName,

  [string]$DocsPrefix = "documents/",
  [string]$ProjectName = "chat-with-docs",
  [string]$Environment = "dev",
  [string]$Region = "us-east-1",
  [string]$FoundationModel = "amazon.nova-lite-v1:0"
)

$ErrorActionPreference = "Stop"

Write-Host "1/3 Deploying Cognito stack ..." -ForegroundColor Cyan
aws cloudformation deploy `
  --template-file "$PSScriptRoot\cognito.yaml" `
  --stack-name "$ProjectName-$Environment-cognito" `
  --region $Region `
  --parameter-overrides ProjectName=$ProjectName Environment=$Environment

Write-Host "2/3 Deploying Knowledge Base stack (existing bucket: $DocsBucketName, prefix: $DocsPrefix) ..." -ForegroundColor Cyan
aws cloudformation deploy `
  --template-file "$PSScriptRoot\knowledge-base.yaml" `
  --stack-name "$ProjectName-$Environment-kb" `
  --region $Region `
  --capabilities CAPABILITY_NAMED_IAM `
  --parameter-overrides `
    ProjectName=$ProjectName `
    Environment=$Environment `
    DocsBucketName=$DocsBucketName `
    DocsPrefix=$DocsPrefix `
    EmbeddingModelArn="arn:aws:bedrock:${Region}::foundation-model/amazon.titan-embed-text-v2:0"

$KbId = aws cloudformation describe-stacks --stack-name "$ProjectName-$Environment-kb" --region $Region --query "Stacks[0].Outputs[?OutputKey=='KnowledgeBaseId'].OutputValue" --output text

Write-Host "3/3 Deploying Amazon Bedrock Agent + Memory stack ..." -ForegroundColor Cyan
aws cloudformation deploy `
  --template-file "$PSScriptRoot\bedrock-agent.yaml" `
  --stack-name "$ProjectName-$Environment-agent" `
  --region $Region `
  --capabilities CAPABILITY_NAMED_IAM `
  --parameter-overrides `
    ProjectName=$ProjectName `
    Environment=$Environment `
    KnowledgeBaseId=$KbId `
    FoundationModel=$FoundationModel `
    MemoryStorageDays=3

Write-Host "`nDeployment complete. Stack outputs:" -ForegroundColor Green
foreach ($suffix in @("cognito", "kb", "agent")) {
  Write-Host "--- $ProjectName-$Environment-$suffix ---"
  aws cloudformation describe-stacks --stack-name "$ProjectName-$Environment-$suffix" --region $Region --query "Stacks[0].Outputs[*].[OutputKey,OutputValue]" --output table
}
