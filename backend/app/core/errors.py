"""Domain errors raised by services and how they are turned into HTTP responses.

Services raise these without knowing anything about HTTP; the handler registered in
`register_error_handlers` maps each one to a status code and the contract's
`{"detail": "<message>"}` body.
"""
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse


class AppError(Exception):
    """Base class for every expected, user-facing error."""

    status_code = 400

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class BusinessRuleError(AppError):
    """A business rule was violated (bad ticket count, event already started, ...)."""

    status_code = 400


class UnauthorizedError(AppError):
    """Missing/invalid credentials or token."""

    status_code = 401


class ForbiddenError(AppError):
    """Authenticated, but not allowed to do this."""

    status_code = 403


class NotFoundError(AppError):
    status_code = 404


class ConflictError(AppError):
    """The request conflicts with existing data (duplicate email, duplicate event code, ...)."""

    status_code = 409


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def handle_app_error(_: Request, error: AppError) -> JSONResponse:
        return JSONResponse(status_code=error.status_code, content={"detail": error.message})
