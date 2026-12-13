---
name: TicketNest wristbands
colors:
  ink: "#1b1024"
  ink-hover: "#3a2650"
  ink-soft: "#4a4057"
  muted: "#5f566d"
  ground: "#f3f2f6"
  line: "#ddd8e5"
  edge: "#8d839b"
  shell-soft: "#d9d0e4"
  concert: "#d4146f"
  conference: "#1d4ed8"
  sports: "#0b7a43"
  theatre: "#bb4807"
  spent: "#6b6278"
  warn: "#a63d00"
  danger: "#b4232c"
typography:
  display: "Big Shoulders Display 900, uppercase"
  body: "Figtree 400-800"
---

# TicketNest design system

Every event wears a festival wristband in its category colour. Tokens live in `frontend/src/index.css`.

## Rules
- The four band colours mean category. They appear on bands, category tabs and category chips, nowhere else.
- A grey band means spent (sold out or started). A grey, snipped band means cancelled.
- Booking bands are ink, because a booking's event summary carries no category.
- A band shows the day large, then time and category or status, so the date is always in the same place.
- One ticket is one band in the booking dialog (up to four, then "and N more").
- The ink shell holds navigation and page greetings; work happens on the pale ground on white surfaces.

## Components
- `Wristband`: stitched solid band with a snap.
- `CategoryTabs`: toggle buttons; the pressed one fills with its band colour.
- A booking shows its code and a QR code that holds it. A cancelled booking keeps the code and loses the QR.
- Buttons are pills at least 44px high. Delete actions are outlined in danger red and set apart from the others.
- Icons are drawn SVG in one stroke weight. No emoji.

## Motion
One authored moment: bands slide in as tickets are added. Reduced-motion settings switch it off.
