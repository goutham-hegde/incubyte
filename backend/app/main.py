"""Application entry point: builds the FastAPI app and registers routers."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Event Ticket Booking API")

# Allow the React dev server (any localhost port) to call the API from the browser.
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["health"])
def health() -> dict[str, str]:
    """Liveness probe: returns ok while the API process is running."""
    return {"status": "ok"}
