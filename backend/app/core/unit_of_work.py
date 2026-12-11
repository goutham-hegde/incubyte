from sqlalchemy.orm import Session


class UnitOfWork:
    """Commits or rolls back everything a service did as ONE transaction.

    Repositories only stage changes; the service decides when the whole operation (for example
    "take the seats AND record the booking") is committed, so it either all happens or none of it does.
    """

    def __init__(self, db: Session) -> None:
        self._db = db

    def commit(self) -> None:
        try:
            self._db.commit()
        except Exception:
            self._db.rollback()
            raise

    def rollback(self) -> None:
        self._db.rollback()
