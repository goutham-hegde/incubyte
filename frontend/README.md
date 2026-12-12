# TicketNest frontend

React 19 + Vite + Tailwind CSS 4 single-page app. See the [project README](../README.md) for the full overview,
screenshots and setup instructions.

```bash
npm install
npm run dev        # against the real API (default http://localhost:8000, override with VITE_API_URL)
npm run dev:mock   # against the in-browser mock API (no backend needed)
npm test           # Vitest + Testing Library
npm run lint       # oxlint
npm run build      # production build into dist/
```

The API contract this app follows is in [`../docs/api-contract.md`](../docs/api-contract.md).
