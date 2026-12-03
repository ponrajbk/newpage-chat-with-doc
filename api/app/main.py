from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import Settings, get_settings
from app.core.logging import RequestLoggingMiddleware, configure_logging
from app.routers import chat, health


def create_app(settings: Settings | None = None) -> FastAPI:
    cfg = settings or get_settings()
    logger = configure_logging(cfg.log_level)

    app = FastAPI(
        title=cfg.app_name,
        version="1.0.0",
        description="FastAPI gateway with Cognito JWT validation, structured logging, and Amazon Bedrock Agent invocation.",
    )
    app.dependency_overrides[get_settings] = lambda: cfg

    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Request-Id"],
    )
    app.add_middleware(RequestLoggingMiddleware, logger=logger)

    app.include_router(health.router)
    app.include_router(chat.router)
    return app


app = create_app()
