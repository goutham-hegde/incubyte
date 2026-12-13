# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Members of the public choosing and booking concerts, conferences, sports and theatre events, often on a phone.
Secondary: an event organiser (admin) who manages events and seats; those screens stay plain and efficient.

## Product Purpose
TicketNest lets people find an upcoming event, book a number of tickets and cancel before the event starts.
Success: date, price and seats left are obvious at a glance, and booking takes very few steps.

## Operating Context
Log in or register, browse upcoming events (soonest first), search and filter by name, venue, category, date range
and price range, book in a dialog with a live total, review and cancel in "My Bookings". Admins add, edit and delete
events and add seats.

## Capabilities and Constraints
- React 19 and Tailwind CSS 4 (required by the assessment brief). API contract: docs/api-contract.md.
- Book is disabled for sold-out or already-started events. Cancel appears only while cancellation is allowed.
- Server error messages are shown to the user. A mock API mode exists and is badged as such.
- Events have: code, name, venue, category, start date and time, ticket price, seats available. No images,
  descriptions or ratings exist in the data.

## Brand Commitments
- Name: TicketNest.
- Keep the current screen structure and navigation; the visual style is open.

## Evidence on Hand
Sample events only. No testimonials, customer numbers or partners; none may be invented.

## Product Principles
- Date, price and availability are scannable before anything else.
- Familiar controls; nothing slows booking down.
- It must not look like a generic template or dashboard.

## Accessibility & Inclusion
Assumed, not yet confirmed by the owner: WCAG 2.1 AA contrast, keyboard operation, reduced-motion support.
