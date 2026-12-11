"""Application settings, loaded from environment variables (or a local .env file)."""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # A real database file (SQLite for development); switch to PostgreSQL via DATABASE_URL.
    database_url: str = "sqlite:///./ticket_booking.db"
    jwt_secret: str = "dev-only-secret-change-me-in-production-0123456789"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
