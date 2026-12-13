# TicketNest: Event Ticket Booking System

A full-stack event ticket booking app built for the Incubyte TDD kata. Users register, browse and search
upcoming events, book tickets and cancel bookings. Admins manage events and seats.

- **Backend:** Python 3.13, FastAPI, SQLAlchemy 2, SQLite (a real database file), JWT authentication, pytest
- **Frontend:** React 19, Vite, Tailwind CSS 4, React Router, Vitest + Testing Library
- **Tests:** 112 backend tests (93% coverage) and 35 frontend tests, all passing. See [`docs/test-report.md`](docs/test-report.md).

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

**Everyone (logged in):** register and log in, see upcoming events (soonest first), switch between category tabs
(concerts, conferences, sports, theatre), search and filter by name, venue, date range and price range, book a chosen number of tickets (live total price), view "My Bookings" and cancel
a booking before its event starts. The **Book** button is disabled for sold-out or already-started events.

Every booking gets a unique code (such as `TN-7K3F-9QXM`), shown on **My Bookings** with a QR code that holds it.
There is no check-in screen that verifies a scanned code.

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

# Or, to try the app quickly, create the demo admin and demo user behind the login page's one-click buttons.
# Their passwords are public: don't do this on a server with real data.
python -m app.seed --demo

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

The login page offers **Demo user** and **Demo admin** buttons while developing (run `python -m app.seed --demo`
first). A production build hides them unless `VITE_DEMO_LOGIN=true`.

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
- Tables are created at startup with `create_all`; there is no migration tool (Alembic) yet. The one later column,
  the booking code, is added to an older database by a small startup step (`schema_upgrade.py`). A database file created
  before the letter-case fix keeps its old event code index; delete the file to rebuild it.
- Developed and tested on SQLite. A PostgreSQL `DATABASE_URL` should work with SQLAlchemy but needs a driver
  (for example `psycopg`) and has **not** been tested here.
- The JWT is kept in `localStorage` (simple, but exposed to XSS); there are no refresh tokens and no pagination.
- The demo accounts have public passwords and the demo admin can edit and delete events, so seed them only where
  the data does not matter.
- Not deployed; there is no live link.

## Project structure

```
backend/
  app/
    routers/        HTTP endpoints          services/       business rules
    repositories/   database access         models/         SQLAlchemy tables
    schemas/        request/response models core/           security, errors, dependencies, clock, unit of work
    seed.py         admin and demo accounts main.py         app setup, schema_upgrade.py for older databases
  tests/            pytest suite (real SQLite file)
frontend/
  src/
    api/            API client, session storage, in-browser mock
    components/     UI pieces (EventCard, BookModal, SearchFilters, ...)
    pages/          Login/Register, Dashboard, MyBookings, Admin
    context/        Auth and toast providers          lib/   pure helpers
docs/               api-contract.md, test-report.md, screenshots/
prompts/            AI chat history as Claude Code saved it (see below)
```

## Development process and TDD

Backend features were written test-first, with the tests run and failing before the implementation. For the main
features, though, tests and implementation were committed together, so the history does not show those red steps.
Some registration tests passed immediately because the layered implementation already covered those rules, and so did
the parallel-booking test, which was added after the booking code. Most frontend tests were written alongside the
components rather than strictly first.

**Where to see Red -> Green -> Refactor in the history:**
- the health check: `test(backend): health endpoint should return status ok`, then `feat(backend): add health endpoint`;
- five bugs found by checking the finished backend against the brief, each as a failing `test(backend): ...` commit
  followed by its `fix(backend): ...` commit: two races on duplicate event codes, oversized numbers, oversized ids,
  and searching up to the last possible date;
- one `refactor(backend): ...` commit after those fixes;
- later work, each as a `test...: ...` commit followed by its `feat...: ...` commit: the category tabs, the one-click
  demo logins and the booking codes. The tests were written and seen failing before the code. Two mistakes in the
  demo-login screen test were fixed while writing that code, and its test commit holds the corrected version. The new
  date-format tests are in the same commit as the redesign.

As a sanity check that the tests are meaningful, the assistant temporarily broke three rules (the oversell guard, the
owner check, the total price calculation) and confirmed the tests failed each time.

## My AI Usage

### Tools used
- **Claude Code** (Anthropic's command-line coding assistant), model **Claude Sonnet 5.5**, for every part of this project.
- **Impeccable** (a third-party design skill run inside Claude Code), for the frontend redesign.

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
- **Redesign:** the assistant rebuilt the frontend's visual design with the Impeccable skill. It proposed looks as
  sketches, built the one I chose, and checked every user flow in headless Chrome. The design rules are in
  [`DESIGN.md`](DESIGN.md).
- **Later features:** the assistant built the category tabs, the one-click demo logins and the booking codes with QR
  tickets, writing their tests first. It decoded the QR codes from screenshots to confirm they scan, and booked from two
  accounts, with a server restart in between, to confirm both see the same seat count.
- **Documentation:** the assistant drafted this README and generated the test report.
- **Checking the result:** I asked the assistant to check the finished backend against the brief. That check, and the fixes that
  followed, turned up five bugs the passing tests had missed. They were fixed test-first.

### What I did myself
- Chose the backend stack. I was drawn to trying Rails, but went with FastAPI because I know Python well.
- Set up the GitHub repository and the local backend environment with its dependencies.
- Directed the work task by task, and decided when and how it was committed, including which commits carry the
  AI co-author line.
- Chose the new look ("wristbands") from the sketches, had the multicoloured stripe removed, and asked for the
  category tabs, the demo logins and the booking codes with QR tickets.
- Questioned the gaps: whether every backend requirement was met, and why the TDD history did not show. The second
  question led to the visible red, green and refactor commits.

The code, tests and documentation were written by the assistant.

### Commit attribution
The brief asks for a co-author trailer on every AI-assisted commit. The commits made from 13 December 2026 onwards
carry `Co-Authored-By: Claude Sonnet 5.5`. **The earlier commits, up to `b72b15e`, do not**, although the assistant
wrote most or all of the code in them. Most of them had the trailer at first; I rewrote the history to remove it, so
that GitHub listed only my account as a contributor. That rewrite changed commit messages and hashes, not the code or
the order of commits. I chose not to rewrite the history again.

### Chat history
The Claude Code sessions used for this project are in [`prompts/`](prompts/), in the files the tool saved them as.
They were not edited or summarised. Only personal details were replaced with placeholders: email addresses, my
Windows and local Git user names, account identifiers and the names of my unrelated projects.

### Reflection
AI changed my role from writing code to deciding and checking. A full-stack app with tests was working far sooner than
I could have typed it, so my time went into choosing the stack, directing the order of work and asking whether it was
really done.

That last part mattered most. All tests were passing when I asked for a check against the brief, and there were still
five bugs, including a duplicate event code under simultaneous requests returning a server error. Passing tests only
show that what was tested works.

I also learned that process needs attention from the start. I paused commits for a while and then committed finished
features in large pieces, so most of the test-first work never showed in the history. Next time I would commit every
red and green step as it happens, settle how AI use is credited before the first commit, and write more of the code
myself so that I know each layer as well as I would if I had built it.
