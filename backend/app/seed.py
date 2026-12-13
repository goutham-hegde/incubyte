"""Create accounts from the command line.

    python -m app.seed --name Admin --email admin@example.com --password '...'   one admin
    python -m app.seed --demo                                                    the demo accounts

Admins can't be created through the public API, so this is the only way to get one.
The demo passwords are public: never seed them on a server that holds real data.
"""
import argparse
import sys

from app import models  # noqa: F401  (registers tables on Base.metadata)
from app.core.errors import AppError, ConflictError
from app.database import Base, SessionLocal, engine
from app.repositories.user_repository import UserRepository
from app.schemas.user import UserCreate
from app.services.auth_service import AuthService

# The frontend's one-click demo buttons sign in with exactly these (frontend/src/lib/demoAccounts.js).
DEMO_ADMIN = {"name": "Admin", "email": "admin@example.com", "password": "admin12345"}
DEMO_USER = {"name": "Asha", "email": "asha@example.com", "password": "password123"}


def seed_demo_accounts(service: AuthService) -> list[str]:
    """Create whichever demo accounts are missing and return their e-mails. Safe to run again."""
    creators = [
        (DEMO_ADMIN, lambda: service.create_admin(**DEMO_ADMIN)),
        (DEMO_USER, lambda: service.register(UserCreate(**DEMO_USER))),
    ]
    created = []
    for account, create in creators:
        try:
            create()
        except ConflictError:  # that e-mail is already registered; leave it as it is
            continue
        created.append(account["email"])
    return created


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Create an admin user, or the demo accounts.")
    parser.add_argument("--name", default="Admin")
    parser.add_argument("--email")
    parser.add_argument("--password", help="at least 8 characters")
    parser.add_argument("--demo", action="store_true", help="create the demo admin and demo user")
    args = parser.parse_args(argv)

    if args.demo:
        Base.metadata.create_all(engine)
        with SessionLocal() as db:
            created = seed_demo_accounts(AuthService(UserRepository(db)))
        print(f"Created: {', '.join(created)}" if created else "The demo accounts already exist.")
        return 0

    if not args.email or not args.password:
        parser.error("--email and --password are required (or use --demo)")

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
