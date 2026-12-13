import enum
from datetime import datetime
from decimal import Decimal

from sqlalchemy import Enum, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.booking_code import new_booking_code
from app.database import Base
from app.models.event import Event
from app.models.types import Money, UTCDateTime


class BookingStatus(enum.StrEnum):
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"


class Booking(Base):
    __tablename__ = "bookings"

    id: Mapped[int] = mapped_column(primary_key=True)
    booking_code: Mapped[str] = mapped_column(String(12), unique=True, index=True, default=new_booking_code)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    event_id: Mapped[int] = mapped_column(ForeignKey("events.id"), index=True)
    tickets: Mapped[int]
    # Ticket price at the moment of booking x tickets. Later price changes never touch it.
    total_price: Mapped[Decimal] = mapped_column(Money)
    booked_at: Mapped[datetime] = mapped_column(UTCDateTime)
    status: Mapped[BookingStatus] = mapped_column(
        Enum(BookingStatus, values_callable=lambda s: [x.value for x in s]),
        default=BookingStatus.CONFIRMED,
    )

    # Loaded together with the booking so responses can include the event without extra queries.
    event: Mapped[Event] = relationship(lazy="joined")
