import { isMockMode } from '../api'

// Same accounts as the mock API and `python -m app.seed --demo` on the real backend.
export const DEMO_ACCOUNTS = [
  { label: 'Demo user', email: 'asha@example.com', password: 'password123' },
  { label: 'Demo admin', email: 'admin@example.com', password: 'admin12345' },
]

export const DEMO_MISSING = "The demo accounts aren't set up on this server. In the backend folder, run python -m app.seed --demo"

// The passwords are public, so a production build hides the buttons unless VITE_DEMO_LOGIN=true.
export const SHOW_DEMO_LOGIN = import.meta.env.DEV || isMockMode || import.meta.env.VITE_DEMO_LOGIN === 'true'
