import { Link, NavLink } from 'react-router-dom'
import { isMockMode } from '../api'
import { useAuth } from '../context/AuthContext'
import { Button } from './ui'

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-semibold transition ${
    isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth()

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <img src="/favicon.svg" alt="" className="h-9 w-9" />
          <span className="bg-gradient-to-r from-indigo-600 to-fuchsia-600 bg-clip-text text-xl font-extrabold tracking-tight text-transparent">
            TicketNest
          </span>
          {isMockMode && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-700">
              Mock API
            </span>
          )}
        </Link>

        {isAuthenticated ? (
          <nav className="flex flex-wrap items-center gap-1" aria-label="Main">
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
            <span className="mx-2 hidden h-6 w-px bg-slate-200 sm:block" aria-hidden="true" />
            <span className="hidden text-sm text-slate-500 sm:inline">
              {user.name}
              {isAdmin && (
                <span className="ml-1.5 rounded-full bg-fuchsia-100 px-2 py-0.5 text-[10px] font-bold uppercase text-fuchsia-700">
                  Admin
                </span>
              )}
            </span>
            <Button variant="secondary" onClick={logout} className="ml-1 !px-3 !py-1.5">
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
