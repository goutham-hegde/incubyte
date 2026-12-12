import enum
from datetime import datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, Enum, Index, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base
from app.models.types import Money, UTCDateTime


class EventCategory(enum.StrEnum):
    CONCERT = "concert"
    CONFERENCE = "conference"
    SPORTS = "sports"
    THEATRE = "theatre"


class Event(Base):
    __tablename__ = "events"
    # Safety nets that hold even if the service has a bug or two requests race:
    # the seat count never goes below zero, and no two codes are equal ignoring letter case.
    __table_args__ = (
        CheckConstraint("seats_available >= 0", name="ck_events_seats_not_negative"),
        Index("uq_events_event_code_lower", text("lower(event_code)"), unique=True),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    event_code: Mapped[str] = mapped_column(String(50))
    name: Mapped[str] = mapped_column(String(200), index=True)
    venue: Mapped[str] = mapped_column(String(200))
    category: Mapped[EventCategory] = mapped_column(
        Enum(EventCategory, values_callable=lambda cats: [c.value for c in cats])
    )
    starts_at: Mapped[datetime] = mapped_column(UTCDateTime, index=True)
    ticket_price: Mapped[Decimal] = mapped_column(Money)
    seats_available: Mapped[int]
