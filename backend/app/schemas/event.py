from datetime import UTC, date, datetime
from decimal import Decimal
from typing import Annotated, Self

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, PlainSerializer, StringConstraints, model_validator

from app.models.event import EventCategory


def _to_utc(value: datetime) -> datetime:
    """Clients may send any offset; naive values are taken to be UTC."""
    return value.replace(tzinfo=UTC) if value.tzinfo is None else value.astimezone(UTC)


UTCDatetime = Annotated[datetime, AfterValidator(_to_utc)]
# Upper bounds keep absurd numbers out of the database, which cannot store them.
MAX_SEATS = 1_000_000
MAX_PRICE = Decimal("99999999.99")

# Money in, at most 2 decimals; money out, as a plain JSON number (Decimal would serialise as a string).
Price = Annotated[Decimal, Field(ge=0, max_digits=10, decimal_places=2)]
PriceOut = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]
Code = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
# strict=True: only real whole numbers (not 2.5, "2" or true).
Seats = Annotated[int, Field(strict=True, ge=0, le=MAX_SEATS)]


class EventBase(BaseModel):
    event_code: Code
    name: Text
    venue: Text
    category: EventCategory
    starts_at: UTCDatetime
    ticket_price: Price
    seats_available: Seats


class EventCreate(EventBase):
    pass


class EventUpdate(EventBase):
    """PUT replaces every field, so it takes the same body as create."""


class EventRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: EventCategory
    starts_at: datetime
    ticket_price: PriceOut
    seats_available: int


class EventSummary(BaseModel):
    """The few event fields a booking shows."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    starts_at: datetime


class AddSeatsRequest(BaseModel):
    seats: Annotated[int, Field(strict=True, ge=1, le=MAX_SEATS)]


class EventSearchParams(BaseModel):
    """Query string of GET /api/events/search. Every filter is optional; they are combined with AND."""

    name: str | None = None
    venue: str | None = None
    category: EventCategory | None = None
    start_date: date | None = None
    end_date: date | None = None
    min_price: Annotated[Decimal, Field(ge=0, le=MAX_PRICE)] | None = None
    max_price: Annotated[Decimal, Field(ge=0, le=MAX_PRICE)] | None = None

    @model_validator(mode="after")
    def ranges_must_make_sense(self) -> Self:
        if self.start_date and self.end_date and self.start_date > self.end_date:
            raise ValueError("start_date must not be after end_date")
        if self.min_price is not None and self.max_price is not None and self.min_price > self.max_price:
            raise ValueError("min_price must not be greater than max_price")
        return self
