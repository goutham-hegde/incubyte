from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, status

from app.core.deps import get_current_user, get_event_service, require_admin
from app.models.user import User
from app.routers.params import RecordId
from app.schemas.event import AddSeatsRequest, EventCreate, EventRead, EventSearchParams, EventUpdate
from app.services.event_service import EventService

router = APIRouter(prefix="/api/events", tags=["events"])


@router.get("", response_model=list[EventRead])
def list_events(_: User = Depends(get_current_user), service: EventService = Depends(get_event_service)):
    """Upcoming events, soonest first."""
    return service.list_upcoming()


# Declared before "/{event_id}" routes so "search" is never mistaken for an id.
@router.get("/search", response_model=list[EventRead])
def search_events(
    filters: Annotated[EventSearchParams, Query()],
    _: User = Depends(get_current_user),
    service: EventService = Depends(get_event_service),
):
    """Upcoming events matching name, venue, category, date range and/or price range."""
    return service.list_upcoming(filters)


@router.post("", response_model=EventRead, status_code=status.HTTP_201_CREATED)
def create_event(data: EventCreate, _: User = Depends(require_admin), service: EventService = Depends(get_event_service)):
    return service.create(data)


@router.put("/{event_id}", response_model=EventRead)
def update_event(
    event_id: RecordId, data: EventUpdate, _: User = Depends(require_admin), service: EventService = Depends(get_event_service)
):
    return service.update(event_id, data)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(event_id: RecordId, _: User = Depends(require_admin), service: EventService = Depends(get_event_service)):
    service.delete(event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{event_id}/add-seats", response_model=EventRead)
def add_seats(
    event_id: RecordId,
    data: AddSeatsRequest,
    _: User = Depends(require_admin),
    service: EventService = Depends(get_event_service),
):
    return service.add_seats(event_id, data.seats)
