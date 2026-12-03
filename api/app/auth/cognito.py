from dataclasses import dataclass
from typing import Optional

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWKClient

from app.core.config import Settings, get_settings
from app.core.logging import user_sub_ctx

bearer_scheme = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class AuthenticatedUser:
    sub: str
    email: str
    token_use: str


class CognitoJWTVerifier:
    """Validates Amazon Cognito ID or Access JWTs against the User Pool JWKS."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self._jwk_client: Optional[PyJWKClient] = None

    @property
    def jwk_client(self) -> PyJWKClient:
        if self._jwk_client is None:
            self._jwk_client = PyJWKClient(
                self.settings.cognito_jwks_url,
                cache_jwk_set=True,
                lifespan=3600,
            )
        return self._jwk_client

    def verify(self, token: str) -> AuthenticatedUser:
        if not self.settings.cognito_user_pool_id or not self.settings.cognito_client_id:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Cognito User Pool configuration is missing on the API.",
            )

        try:
            signing_key = self.jwk_client.get_signing_key_from_jwt(token)
            claims = jwt.decode(
                token,
                signing_key.key,
                algorithms=["RS256"],
                issuer=self.settings.cognito_issuer,
                options={"verify_aud": False},
            )
        except jwt.PyJWTError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Invalid or expired Cognito token: {exc}",
            ) from exc

        token_use = claims.get("token_use", "")
        if token_use == "id":
            if claims.get("aud") != self.settings.cognito_client_id:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Token audience does not match Cognito App Client.",
                )
        elif token_use == "access":
            if claims.get("client_id") != self.settings.cognito_client_id:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Access token client_id does not match Cognito App Client.",
                )
        else:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Unsupported Cognito token_use claim.",
            )

        sub = claims.get("sub")
        if not sub:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token missing subject claim.",
            )

        email = claims.get("email") or claims.get("username") or sub
        return AuthenticatedUser(sub=sub, email=email, token_use=token_use)


_verifier_cache: dict[tuple[str, str, str], CognitoJWTVerifier] = {}


def get_jwt_verifier(settings: Settings = Depends(get_settings)) -> CognitoJWTVerifier:
    key = (settings.aws_region, settings.cognito_user_pool_id, settings.cognito_client_id)
    if key not in _verifier_cache:
        _verifier_cache[key] = CognitoJWTVerifier(settings)
    return _verifier_cache[key]


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
    verifier: CognitoJWTVerifier = Depends(get_jwt_verifier),
) -> AuthenticatedUser:
    if settings.demo_bypass_auth and credentials is None:
        user = AuthenticatedUser(sub="demo-user-001", email="demo@example.com", token_use="demo")
        user_sub_ctx.set(user.sub)
        return user

    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization Bearer token is required.",
        )

    user = verifier.verify(credentials.credentials)
    user_sub_ctx.set(user.sub)
    return user
