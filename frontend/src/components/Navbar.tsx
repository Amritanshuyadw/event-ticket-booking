import { LogOut, Menu, Ticket, UserRound, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2 text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white"><Ticket size={19} /></span>
          <span className="hidden font-bold sm:block">Ticketly</span>
        </Link>
        <button className="rounded-lg p-2 text-slate-600 md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle navigation">
          {open ? <X /> : <Menu />}
        </button>
        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/" className={linkClass}>Events</NavLink>
          {isAuthenticated && <NavLink to="/bookings" className={linkClass}>My Bookings</NavLink>}
          {isAdmin && <NavLink to="/admin" className={linkClass}>Admin Dashboard</NavLink>}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {isAuthenticated ? (
            <>
              <span className="flex max-w-44 items-center gap-2 px-2 text-sm font-medium text-slate-600">
                <UserRound size={16} /><span className="truncate">{user?.name}</span>
              </span>
              <button onClick={handleLogout} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                <LogOut size={16} /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">Login</Link>
              <Link to="/register" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Register</Link>
            </>
          )}
        </div>
      </div>
      {open && (
        <nav className="border-t border-slate-100 px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            <NavLink to="/" onClick={() => setOpen(false)} className={linkClass}>Events</NavLink>
            {isAuthenticated && <NavLink to="/bookings" onClick={() => setOpen(false)} className={linkClass}>My Bookings</NavLink>}
            {isAdmin && <NavLink to="/admin" onClick={() => setOpen(false)} className={linkClass}>Admin Dashboard</NavLink>}
            {isAuthenticated ? (
              <button onClick={handleLogout} className="mt-2 flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-600"><LogOut size={16} /> Logout</button>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link to="/login" onClick={() => setOpen(false)} className="rounded-lg border px-3 py-2 text-center text-sm font-semibold">Login</Link>
                <Link to="/register" onClick={() => setOpen(false)} className="rounded-lg bg-indigo-600 px-3 py-2 text-center text-sm font-semibold text-white">Register</Link>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  )
}

