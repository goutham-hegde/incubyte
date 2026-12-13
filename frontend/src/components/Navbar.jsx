import { Link, NavLink } from 'react-router-dom'
import { isMockMode } from '../api'
import { useAuth } from '../context/AuthContext'
import { Button } from './ui'

const linkClass = ({ isActive }) =>
  `inline-flex min-h-11 items-center rounded-full px-4 text-sm font-bold transition-colors ${
    isActive ? 'bg-white text-ink' : 'text-shell-soft hover:bg-white/10 hover:text-white'
  }`

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth()

  return (
    <header className="on-ink sticky top-0 z-40 bg-ink text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex min-h-11 items-center gap-2.5">
          <img src="/favicon.svg" alt="" className="h-8 w-8" />
          <span className="font-display text-3xl uppercase leading-none">TicketNest</span>
          {isMockMode && <span className="rounded-full bg-[#ffd666] px-2 py-0.5 text-xs font-bold text-ink">Mock API</span>}
        </Link>

        {isAuthenticated ? (
          <nav className="-mx-2 flex flex-wrap items-center gap-1 sm:mx-0" aria-label="Main">
            <NavLink to="/" end className={linkClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={linkClass}>
              My Bookings
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={linkClass}>
                Admin
              </NavLink>
            )}
            <span className="ml-3 hidden text-sm text-shell-soft md:inline">
              {user.name}
              {isAdmin && <span className="ml-2 rounded-full border border-white/50 px-2 py-0.5 text-xs font-bold text-white">Admin</span>}
            </span>
            <Button variant="shell" onClick={logout} className="ml-2 !px-4">
              Log out
            </Button>
          </nav>
        ) : (
          <nav className="flex items-center gap-1" aria-label="Main">
            <NavLink to="/login" className={linkClass}>
              Log in
            </NavLink>
            <NavLink to="/register" className={linkClass}>
              Sign up
            </NavLink>
          </nav>
        )}
      </div>
    </header>
  )
}
