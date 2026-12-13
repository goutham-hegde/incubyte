"""Application entry point: builds the FastAPI app and registers routers."""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import models  # noqa: F401  (registers tables on Base.metadata)
from app.core.errors import register_error_handlers
from app.database import Base, engine
from app.routers import auth, bookings, events
from app.schema_upgrade import add_booking_codes


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Create any missing tables on startup, then upgrade older ones (no migration tool yet).
    Base.metadata.create_all(engine)
    add_booking_codes(engine)
    yield


app = FastAPI(title="Event Ticket Booking API", lifespan=lifespan)

# Allow the React dev server (any localhost port) to call the API from the browser.
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_methods=["*"],
    allow_headers=["*"],
)

register_error_handlers(app)
app.include_router(auth.router)
app.include_router(events.router)
app.include_router(bookings.router)


@app.get("/health", tags=["health"])
def health() -> dict[str, str]:
    """Liveness probe: returns ok while the API process is running."""
    return {"status": "ok"}
