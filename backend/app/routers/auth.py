from fastapi import APIRouter, Depends, status

from app.core.deps import get_auth_service
from app.schemas.user import LoginRequest, TokenResponse, UserCreate, UserRead
from app.services.auth_service import AuthService

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def register(data: UserCreate, service: AuthService = Depends(get_auth_service)):
    """Create a regular user account."""
    return service.register(data)


@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, service: AuthService = Depends(get_auth_service)):
    """Exchange e-mail and password for a JWT access token."""
    token, user = service.login(data.email, data.password)
    return TokenResponse(access_token=token, user=user)
