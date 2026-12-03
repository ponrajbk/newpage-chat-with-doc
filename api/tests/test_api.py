from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import MagicMock

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient
from langchain_core.documents import Document
from langchain_core.messages import AIMessage

from app.agent.core import BedrockLangChainAgent
from app.auth.cognito import AuthenticatedUser, CognitoJWTVerifier, get_current_user
from app.core.config import Settings
from app.main import create_app
from app.memory.bedrock_memory import BedrockMemoryManager
from app.rag.retriever import BedrockKnowledgeBaseService
from app.routers.chat import _agent_dep


def _test_settings() -> Settings:
    return Settings(
        aws_region="ap-southeast-1",
        cognito_user_pool_id="ap-southeast-1_TestPool",
        cognito_client_id="test-client-id",
        bedrock_model_id="apac.amazon.nova-pro-v1:0",
        bedrock_kb_id="KB12345",
        demo_bypass_auth=False,
        use_mock_aws=False,
    )


def test_health_and_request_id_header():
    app = create_app(_test_settings())
    client = TestClient(app)

    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.headers.get("X-Request-Id")
    body = resp.json()
    assert body["status"] == "ok"
    assert body["agent_configured"] is True
    assert body["kb_configured"] is True


def test_chat_requires_bearer_token():
    app = create_app(_test_settings())
    client = TestClient(app)

    resp = client.post("/chat", json={"message": "What is RAG?"})
    assert resp.status_code == 401


def test_cognito_jwt_verifier_validates_rs256_id_token():
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_key = private_key.public_key()
    settings = _test_settings()

    token = jwt.encode(
        {
            "sub": "user-sub-123",
            "email": "alice@example.com",
            "token_use": "id",
            "aud": settings.cognito_client_id,
            "iss": settings.cognito_issuer,
            "exp": int(datetime.now(timezone.utc).timestamp()) + 300,
        },
        private_key,
        algorithm="RS256",
        headers={"kid": "test-kid"},
    )

    verifier = CognitoJWTVerifier(settings)
    mock_jwk_client = MagicMock()
    mock_jwk_client.get_signing_key_from_jwt.return_value = SimpleNamespace(key=public_key)
    verifier._jwk_client = mock_jwk_client

    user = verifier.verify(token)
    assert user.sub == "user-sub-123"
    assert user.email == "alice@example.com"
    assert user.token_use == "id"


def test_chat_uses_langchain_kb_retriever_and_session_memory():
    settings = _test_settings()
    app = create_app(settings)

    mock_retriever = MagicMock()
    mock_retriever.invoke.return_value = [
        Document(
            page_content="RAG combines an LLM with Knowledge Base retrieval.",
            metadata={
                "location": {
                    "s3Location": {
                        "uri": "s3://test-docs-bucket/documents/04-retrieval-augmented-generation.md"
                    }
                },
                "score": 0.92,
                "x-amz-bedrock-kb-document-page-number": 1,
            },
        )
    ]

    retriever_service = BedrockKnowledgeBaseService(settings, retriever=mock_retriever)
    memory_service = BedrockMemoryManager()
    memory_service.save_context(
        session_id="sess-1",
        human_input="Hi",
        ai_output="Hello! How can I help?",
        memory_id="user-abc",
    )

    agent = BedrockLangChainAgent(
        settings=settings,
        llm=MagicMock(),
        retriever_service=retriever_service,
        memory_service=memory_service,
    )

    def fake_build_graph(citation_sink):
        from app.tools.kb_tools import create_knowledge_base_tool

        kb_tool = create_knowledge_base_tool(retriever_service, citation_sink)

        class _Graph:
            def invoke(self, payload):
                assert any("Hello! How can I help?" in str(m.content) for m in payload["messages"])
                kb_tool.invoke({"query": "Explain RAG"})
                return {
                    "messages": [
                        AIMessage(
                            content="RAG combines an LLM with Amazon Bedrock Knowledge Base retrieval [1]."
                        )
                    ]
                }

        return _Graph()

    agent._build_agent_graph = fake_build_graph

    app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
        sub="user-abc", email="alice@example.com", token_use="id"
    )
    app.dependency_overrides[_agent_dep] = lambda: agent

    client = TestClient(app)
    resp = client.post("/chat", json={"message": "Explain RAG", "session_id": "sess-1"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["session_id"] == "sess-1"
    assert "RAG combines an LLM" in data["answer"]
    assert data["agent_id"] == "apac.amazon.nova-pro-v1:0"
    assert len(data["citations"]) == 1
    assert data["citations"][0]["filename"] == "04-retrieval-augmented-generation.md"
    assert data["citations"][0]["score"] == 0.92

    mock_retriever.invoke.assert_called_once_with("Explain RAG")


def test_kb_service_uses_managed_search_configuration(monkeypatch):
    captured = {}

    class _FakeRetriever:
        def __init__(self, **kwargs):
            captured.update(kwargs)

    monkeypatch.setattr("app.rag.retriever.AmazonKnowledgeBasesRetriever", _FakeRetriever)
    service = BedrockKnowledgeBaseService(_test_settings())
    assert service._retriever is not None
    assert captured["knowledge_base_id"] == "KB12345"
    assert captured["region_name"] == "ap-southeast-1"
    assert captured["retrieval_config"] == {"managedSearchConfiguration": {"numberOfResults": 5}}
