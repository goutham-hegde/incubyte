"""Create an admin account:  python -m app.seed --name Admin --email admin@example.com --password '...'

Admins can't be created through the public API, so this is the only way to get one.
"""
import argparse
import sys

from app import models  # noqa: F401  (registers tables on Base.metadata)
from app.core.errors import AppError
from app.database import Base, SessionLocal, engine
from app.repositories.user_repository import UserRepository
from app.services.auth_service import AuthService


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Create an admin user.")
    parser.add_argument("--name", default="Admin")
    parser.add_argument("--email", required=True)
    parser.add_argument("--password", required=True, help="at least 8 characters")
    args = parser.parse_args(argv)

    if len(args.password) < 8:
        print("error: password must be at least 8 characters", file=sys.stderr)
        return 1

    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        try:
            admin = AuthService(UserRepository(db)).create_admin(args.name, args.email, args.password)
        except AppError as error:
            print(f"error: {error.message}", file=sys.stderr)
            return 1
    print(f"Created admin {admin.email} (id {admin.id})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
