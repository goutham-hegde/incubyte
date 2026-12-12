# TicketNest: Event Ticket Booking System

A full-stack event ticket booking app built for the Incubyte TDD kata. Users register, browse and search
upcoming events, book tickets and cancel bookings. Admins manage events and seats.

- **Backend:** Python 3.13, FastAPI, SQLAlchemy 2, SQLite (a real database file), JWT authentication, pytest
- **Frontend:** React 19, Vite, Tailwind CSS 4, React Router, Vitest + Testing Library
- **Tests:** 107 backend tests (93% coverage) and 25 frontend tests, all passing. See [`docs/test-report.md`](docs/test-report.md).

## Screenshots

| Login | Dashboard |
|---|---|
| ![Login page](docs/screenshots/01-login.png) | ![Event dashboard with search and filters](docs/screenshots/02-dashboard.png) |

| Booking dialog | My bookings |
|---|---|
| ![Book tickets dialog with live total](docs/screenshots/03-book-dialog.png) | ![My bookings with cancel button](docs/screenshots/04-my-bookings.png) |

| Admin panel | Mobile |
|---|---|
| ![Admin event management table](docs/screenshots/05-admin.png) | ![Mobile dashboard](docs/screenshots/06-mobile-dashboard.png) ![Mobile filters](docs/screenshots/07-mobile-filters.png) |

## Features

**Everyone (logged in):** register and log in, see upcoming events (soonest first), search and filter by name, venue,
category, date range and price range, book a chosen number of tickets (live total price), view "My Bookings" and cancel
a booking before its event starts. The **Book** button is disabled for sold-out or already-started events.

**Admins:** add, edit and delete events, and add seats to an event.

## Getting started

### Prerequisites
- Python 3.12+ (developed on 3.13)
- Node.js 20.19+ or 22.12+ (developed on 24) and npm

### 1. Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # Windows PowerShell.  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt

# Optional: copy .env.example to .env and change values (see "Configuration" below)

# Admins cannot be created through the public API, so create one with the seed command:
python -m app.seed --name Admin --email admin@example.com --password admin12345

uvicorn app.main:app --reload     # API on http://localhost:8000, interactive docs at /docs
```

The SQLite database file (`ticket_booking.db`) and all tables are created automatically on first start.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                       # prints the local URL, usually http://localhost:5173
```

The frontend calls `http://localhost:8000` by default. To point it elsewhere, create `frontend/.env` containing
`VITE_API_URL=https://your-api-host` (see `frontend/.env.example`). The backend allows browser requests from any
`localhost` port.

**No backend handy?** `npm run dev:mock` runs the UI against an in-browser mock of the API
(demo logins `admin@example.com` / `admin12345` and `asha@example.com` / `password123`). The mock follows
[`docs/api-contract.md`](docs/api-contract.md) and is shown with a "Mock API" badge in the navbar.

### 3. Run the tests

```bash
cd backend  && pytest -v --cov=app --cov-report=term-missing
cd frontend && npm test
```

Backend tests use a real SQLite file (`test_ticket_booking.db`) that is created and removed automatically.

### Configuration (backend environment variables)

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./ticket_booking.db` | Database connection string |
| `JWT_SECRET` | a long dev-only value | **Set a long random secret in any real deployment** |
| `JWT_ALGORITHM` | `HS256` | Token signing algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | Token lifetime |

## API overview

Full request/response shapes, status codes and error format: [`docs/api-contract.md`](docs/api-contract.md).
Errors are `{"detail": "..."}` with a message; validation errors (422) use FastAPI's list form of `detail`.

| Method | Endpoint | Who | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | public | Create a regular user |
| POST | `/api/auth/login` | public | Returns a JWT and the user |
| GET | `/api/events` | logged in | Upcoming events |
| GET | `/api/events/search` | logged in | Filter by `name`, `venue`, `category`, `start_date`, `end_date`, `min_price`, `max_price` |
| POST | `/api/events` | admin | Add an event |
| PUT | `/api/events/{id}` | admin | Update an event |
| DELETE | `/api/events/{id}` | admin | Delete an event (blocked if it has bookings) |
| POST | `/api/events/{id}/add-seats` | admin | `{ "seats": 50 }` |
| POST | `/api/events/{id}/book` | logged in | `{ "tickets": 2 }` |
| GET | `/api/bookings/me` | logged in | My bookings, newest first |
| POST | `/api/bookings/{id}/cancel` | booking owner | Cancel a booking |

## Business rules and how they are enforced

| Rule | Where it lives | Tested in |
|---|---|---|
| Event codes are unique (ignoring letter case); duplicates rejected on create and update with a clear error | `EventService` + unique DB index | `tests/test_events_crud.py` |
| Ticket count must be a whole number of at least 1 (422) and at most the seats available (400); seats never change on a rejected request | `BookRequest` schema + `BookingService` | `tests/test_booking.py` |
| Past events cannot be booked | `BookingService`, plus the seat `UPDATE` itself checks the start time | `tests/test_booking.py` |
| A booking stores user, event, tickets, total price (price at booking time x tickets), booking time and status | `Booking` model | `tests/test_booking.py` |
| Only the booking owner can cancel, only before the event starts, never twice; cancelling returns the seats | `BookingService.cancel` | `tests/test_my_bookings.py` |
| No overselling when requests race | One conditional `UPDATE ... WHERE seats_available >= n` inside a single transaction (`EventRepository.reserve_seats`, `UnitOfWork`), plus a `CHECK (seats_available >= 0)` constraint | `tests/test_booking.py` |

## Design notes

**Backend layers** (SOLID, each layer has one job and is wired with FastAPI dependency injection):
`routers` (HTTP only) -> `services` (business rules) -> `repositories` (SQL only) -> `models`.
Services raise domain errors (`core/errors.py`) that one handler converts to HTTP responses, so business code never
imports HTTP types. `UnitOfWork` commits "take the seats **and** save the booking" as one transaction.

**Choices worth knowing about**
- Money is stored as whole cents (`Money` column type) so totals are exact; timestamps are stored and returned in UTC.
- Admins are created only by `python -m app.seed`; the public register endpoint always creates a `user`, and ignores
  any `role` sent by the client.
- Login returns the same message for "unknown email" and "wrong password" so accounts cannot be enumerated.
- An event that has **any** bookings (even cancelled ones) cannot be deleted, so no booking ever points at a missing event.
- The frontend derives "sold out", "started" and "can cancel" from the data; the server still enforces every rule.

**Known limitations**
- Tables are created at startup with `create_all`; there is no migration tool (Alembic) yet. A database file created
  before the letter-case fix keeps its old event code index; delete the file to rebuild it.
- Developed and tested on SQLite. A PostgreSQL `DATABASE_URL` should work with SQLAlchemy but needs a driver
  (for example `psycopg`) and has **not** been tested here.
- The JWT is kept in `localStorage` (simple, but exposed to XSS); there are no refresh tokens and no pagination.
- Not deployed; there is no live link.

## Project structure

```
backend/
  app/
    routers/        HTTP endpoints          services/       business rules
    repositories/   database access         models/         SQLAlchemy tables
    schemas/        request/response models core/           security, errors, dependencies, clock, unit of work
    seed.py         create an admin         main.py         app setup
  tests/            pytest suite (real SQLite file)
frontend/
  src/
    api/            API client, session storage, in-browser mock
    components/     UI pieces (EventCard, BookModal, SearchFilters, ...)
    pages/          Login/Register, Dashboard, MyBookings, Admin
    context/        Auth and toast providers          lib/   pure helpers
docs/               api-contract.md, test-report.md, screenshots/
prompts/            exported AI chat history (see below)
```

## Development process and TDD

Backend features were written test-first, with the tests run and failing before the implementation. For the main
features, though, tests and implementation were committed together, so the history does not show those red steps.
Some registration tests passed immediately because the layered implementation already covered those rules, and so did
the parallel-booking test, which was added after the booking code. The frontend tests were written alongside the
components rather than strictly first.

**Where to see Red -> Green -> Refactor in the history:**
- the health check: `test(backend): health endpoint should return status ok`, then `feat(backend): add health endpoint`;
- five bugs found by checking the finished backend against the brief, each as a failing `test(backend): ...` commit
  followed by its `fix(backend): ...` commit: two races on duplicate event codes, oversized numbers, oversized ids,
  and searching up to the last possible date;
- one `refactor(backend): ...` commit after those fixes.

As a sanity check that the tests are meaningful, the assistant temporarily broke three rules (the oversell guard, the
owner check, the total price calculation) and confirmed the tests failed each time.

## My AI Usage

> **Author: please review this section and edit it in your own words before submitting.** The facts below describe
> how the AI assistant was used; the bracketed parts are things only you can fill in.

### Tools used
- **Claude Code** (Anthropic's command-line coding assistant), model **Claude Sonnet 5.5**, for every part of this project.
- [Add any other AI tool you used, or delete this line.]

### How I used them
- **Understanding and planning:** asked the assistant to read the assessment PDF and explain every requirement,
  then compared FastAPI, Node/NestJS and Rails. I chose **FastAPI** because I know Python well and TypeScript less well.
- **API contract:** the assistant drafted [`docs/api-contract.md`](docs/api-contract.md) (endpoints, JSON shapes,
  status codes, error format) so the frontend and backend could be built against one agreed document.
- **Frontend:** the assistant wrote the whole React/Tailwind frontend, including the in-browser mock API and the
  frontend tests. It then drove the running app in a real Chrome browser with an automated script
  (not included in the repository) to check every user flow against the real backend, which found a mobile layout
  problem (the filter panel pushed events off screen) that was then fixed.
- **Backend:** the assistant wrote the backend code and tests: project scaffold, registration, login/JWT and the
  admin guard, events CRUD, search, booking, add-seats, and cancellation. It also ran end-to-end checks against a
  live server and used temporary "break the rule" experiments to confirm the tests catch bugs.
- **Documentation:** the assistant drafted this README and generated the test report.
- **What I did myself:** [Describe your own contribution, for example: ran the test suites on my machine, reviewed the
  generated code, set up the GitHub repository, chose the framework and design decisions, made the commits.]

### Commit attribution
The brief asks for a co-author trailer on every AI-assisted commit. **The commits in this repository do not carry
one.** Most of them had a `Co-Authored-By: Claude Sonnet 5.5` trailer at first; I rewrote the history to remove it, so
that GitHub lists only my account as a contributor. The rewrite changed commit messages and hashes, not the code or the
order of commits. The assistant wrote most or all of the code in these commits, including the ones whose messages do
not mention it.

### Chat history
Every Claude Code session used for this project is saved unedited in [`prompts/`](prompts/), exactly as the tool
stored it (`.jsonl` transcripts). Only local file paths and personal details were redacted.

### Reflection
[Write your own reflection here. Things you might cover: how AI changed your workflow and speed; what you had to check
or correct yourself; where it helped most (boilerplate, tests, finding bugs) and where you did not trust it; what you
learned about FastAPI/React from reading the generated code; and what you would do differently next time.]
