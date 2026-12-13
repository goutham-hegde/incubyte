# API Contract (v1)

The single source of truth shared by the FastAPI backend (written by the user) and the React frontend. If either side needs to change a shape, change it **here first**.

- Base URL: `http://localhost:8000` (frontend reads `VITE_API_URL`)
- All bodies are JSON. All timestamps are ISO-8601 in UTC, e.g. `2026-12-31T18:30:00Z`.
- Money is a JSON number with 2 decimal places, e.g. `49.99`.
- Protected endpoints need `Authorization: Bearer <access_token>`.
- Errors always use FastAPI's shape: `{ "detail": "<human readable message>" }`.
  Pydantic validation failures (422) use FastAPI's default `{ "detail": [ { "loc": [...], "msg": "..." } ] }`; the frontend handles both.

## Status code conventions

| Code | Meaning |
|---|---|
| 200 / 201 / 204 | Success / created / deleted (no body) |
| 400 | Business rule violated (not enough seats, event already started, cancel after start) |
| 401 | Missing, invalid or expired token; wrong login credentials |
| 403 | Authenticated but not allowed (not admin, not the booking owner) |
| 404 | Event or booking not found |
| 409 | Conflict (duplicate email, duplicate event code, booking already cancelled) |
| 422 | Request fails schema validation (missing field, wrong type, ticket count below 1 or not a whole number, ...) |

## Shapes

```jsonc
// User
{ "id": 1, "name": "Asha", "email": "asha@example.com", "role": "user" }   // role: "user" | "admin"

// Event
{
  "id": 7,
  "event_code": "CONC-2026-001",
  "name": "Sunset Live",
  "venue": "Beach Arena",
  "category": "concert",              // concert | conference | sports | theatre
  "starts_at": "2026-12-31T18:30:00Z",
  "ticket_price": 49.99,
  "seats_available": 120
}

// Booking
{
  "id": 21,
  "booking_code": "TN-7K3F-9QXM",     // unique per booking; what its QR code contains
  "event_id": 7,
  "event": { "id": 7, "event_code": "CONC-2026-001", "name": "Sunset Live",
             "venue": "Beach Arena", "starts_at": "2026-12-31T18:30:00Z" },
  "tickets": 2,
  "total_price": 99.98,               // ticket price at booking time * tickets
  "booked_at": "2026-12-11T09:15:00Z",
  "status": "confirmed"               // "confirmed" | "cancelled"
}
```

## Auth

| Endpoint | Body | Success | Errors |
|---|---|---|---|
| `POST /api/auth/register` | `{ name, email, password }` (password min 8 chars) | `201` User (always role `user`) | 409 email taken, 422 |
| `POST /api/auth/login` | `{ email, password }` | `200` `{ "access_token": "...", "token_type": "bearer", "user": User }` | 401 bad credentials |

## Events (all require a token)

| Endpoint | Who | Body / query | Success | Errors |
|---|---|---|---|---|
| `GET /api/events` | any user | none | `200` Event[] (upcoming only, soonest first) | 401 |
| `GET /api/events/search` | any user | optional query params below | `200` Event[] (upcoming only) | 401, 422 |
| `POST /api/events` | admin | `{ event_code, name, venue, category, starts_at, ticket_price, seats_available }` | `201` Event | 403, 409 duplicate `event_code`, 422 |
| `PUT /api/events/{id}` | admin | same fields as create (full replace) | `200` Event | 403, 404, 409 duplicate `event_code`, 422 |
| `DELETE /api/events/{id}` | admin | none | `204` | 403, 404, 409 if the event has any bookings |
| `POST /api/events/{id}/add-seats` | admin | `{ "seats": 50 }` (whole number from 1 to 1,000,000) | `200` Event | 422 not a whole number from 1 to 1,000,000, 403, 404 |

Search query params (all optional, combined with AND):
`name` (case-insensitive contains), `venue` (contains), `category` (exact), `start_date` / `end_date` (`YYYY-MM-DD`, inclusive, on `starts_at`), `min_price`, `max_price`. An event holds at most 1,000,000 seats per create, update or add-seats request, and prices go up to 99,999,999.99; larger values are a 422.

## Bookings (all require a token)

| Endpoint | Who | Body | Success | Errors |
|---|---|---|---|---|
| `POST /api/events/{id}/book` | any user | `{ "tickets": 2 }` | `201` Booking | 422 tickets not a whole number >= 1, 400 more than seats available (or sold out), 400 event already started, 404 |
| `GET /api/bookings/me` | any user | none | `200` Booking[] (newest first) | 401 |
| `POST /api/bookings/{id}/cancel` | booking owner | none | `200` Booking (status `cancelled`) | 403 not owner, 404, 400 event already started, 409 already cancelled |

On a rejected booking, `seats_available` must not change. On a successful cancel, the booking's tickets are returned to the event's `seats_available`.

## What the frontend derives (no extra API fields needed)

- **Sold out:** `seats_available === 0`.
- **Started:** `new Date(starts_at) <= now`.
- **Book button disabled:** sold out OR started.
- **Cancel button shown:** `status === "confirmed"` AND event not started.
