from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or api/.env."""

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Chat With Your Docs API"
    log_level: str = "INFO"

    aws_region: str = "us-east-1"

    cognito_user_pool_id: str = ""
    cognito_client_id: str = ""

    # Amazon Bedrock LLM + Knowledge Base (LangChain RAG)
    bedrock_model_id: str = "apac.amazon.nova-pro-v1:0"
    bedrock_temperature: float = 0.1
    bedrock_max_tokens: int = 2048
    bedrock_kb_id: str = ""
    bedrock_kb_top_k: int = 5

    cors_origins: str = "http://localhost:3000"

    # Local evaluation / test modes (disabled by default)
    demo_bypass_auth: bool = False
    use_mock_aws: bool = False

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def cognito_issuer(self) -> str:
        return f"https://cognito-idp.{self.aws_region}.amazonaws.com/{self.cognito_user_pool_id}"

    @property
    def cognito_jwks_url(self) -> str:
        return f"{self.cognito_issuer}/.well-known/jwks.json"


@lru_cache
def get_settings() -> Settings:
    return Settings()
