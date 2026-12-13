from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from app.models.booking import BookingStatus
from app.schemas.event import EventSummary, PriceOut


class BookRequest(BaseModel):
    # A whole number of at least 1. The "not more than the seats available" rule needs the event,
    # so the service checks that one.
    tickets: Annotated[int, Field(strict=True, ge=1)]


class BookingRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    booking_code: str
    event_id: int
    event: EventSummary
    tickets: int
    total_price: PriceOut
    booked_at: datetime
    status: BookingStatus
