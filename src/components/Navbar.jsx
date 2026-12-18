import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, LogOut, ChevronDown } from 'lucide-react'
import { useAuth } from '../context/auth'

const linkClass = ({ isActive }) =>
  `relative px-4 py-2 text-sm font-medium transition-all duration-200 ${
    isActive
      ? 'text-emerald-600 after:absolute after:bottom-0 after:left-4 after:right-4 after:h-0.5 after:bg-emerald-600'
      : 'text-stone-600 hover:text-stone-900'
  }`

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [isOpen, setIsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const signingOut = useRef(false)

  useEffect(() => {
    if (signingOut.current && location.pathname === '/courses') {
      signingOut.current = false
      logout()
    }
  }, [location.pathname, logout])

  const links = [{ to: '/courses', label: 'Courses', end: true }]

  if (user?.role === 'student') {
    links.push({ to: '/my-courses', label: 'My Courses' })
  }

  if (user && ['instructor', 'admin'].includes(user.role)) {
    links.push({ to: '/instructor/dashboard', label: 'Instructor Dashboard' })
  }

  const handleLogout = () => {
    if (location.pathname === '/courses') {
      logout()
    } else {
      signingOut.current = true
      navigate('/courses')
    }
    setIsOpen(false)
    setProfileOpen(false)
  }

  const getInitials = (name) => {
    return name
      ?.split(/\s+/)
      .map((word) => word[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'U'
  }

  return (
    <header className="sticky top-0 z-40 bg-sky-200/80 backdrop-blur-md border-b border-sky-300/80 text-slate-900">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <NavLink to="/courses" className="flex items-center gap-2.5">
          <svg className="h-8 w-8 text-emerald-600" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="2" y="6" width="10" height="20" rx="2" fill="currentColor" fillOpacity="0.2"/>
            <rect x="2" y="6" width="10" height="20" rx="2" stroke="currentColor" strokeWidth="2"/>
            <rect x="11" y="2" width="10" height="24" rx="2" fill="currentColor" fillOpacity="0.3"/>
            <rect x="11" y="2" width="10" height="24" rx="2" stroke="currentColor" strokeWidth="2"/>
            <rect x="20" y="8" width="10" height="18" rx="2" fill="currentColor" fillOpacity="0.15"/>
            <rect x="20" y="8" width="10" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
          </svg>
          <span className="text-lg font-bold font-heading text-stone-900">LearnHub</span>
        </NavLink>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={linkClass}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((open) => !open)}
                className="flex items-center gap-2 rounded-full px-3 py-1.5 bg-white border border-stone-200 hover:bg-stone-100 transition-colors"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-xs font-semibold text-white">
                  {getInitials(user.name)}
                </div>
                <div className="text-left">
                  <p className="text-sm font-medium text-stone-900">{user.name}</p>
                  <p className="text-xs capitalize text-stone-500">{user.role}</p>
                </div>
                <ChevronDown className="h-4 w-4 text-stone-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-xl bg-white border border-stone-200 shadow-xl py-1">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-stone-700 hover:bg-stone-100 transition-colors"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <NavLink
                to="/login"
                className="px-4 py-2 text-sm font-medium text-stone-600 hover:text-stone-900 transition-colors"
              >
                Login
              </NavLink>
              <NavLink
                to="/register"
                className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-all duration-200"
              >
                Register
              </NavLink>
            </>
          )}
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-stone-600 hover:bg-stone-200 transition-colors md:hidden"
          aria-expanded={isOpen}
          aria-controls="mobile-nav"
          aria-label="Toggle navigation"
          onClick={() => setIsOpen((open) => !open)}
        >
          {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {isOpen && (
        <div id="mobile-nav" className="border-t border-sky-300/80 bg-sky-200/80 backdrop-blur-md px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className="px-4 py-2.5 text-sm font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors"
                onClick={() => setIsOpen(false)}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-4 border-t border-stone-200 pt-4">
            {user ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-xs font-semibold text-white">
                    {getInitials(user.name)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-stone-900">{user.name}</p>
                    <p className="text-xs capitalize text-stone-500">{user.role}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg p-2 text-stone-600 hover:bg-stone-200 transition-colors"
                  aria-label="Logout"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            ) : (
              <div className="flex gap-3">
                <NavLink
                  to="/login"
                  className="flex-1 px-4 py-2.5 text-center text-sm font-medium text-stone-600 border border-stone-200 rounded-lg hover:bg-stone-100 transition-colors"
                  onClick={() => setIsOpen(false)}
                >
                  Login
                </NavLink>
                <NavLink
                  to="/register"
                  className="flex-1 px-4 py-2.5 text-center text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 transition-all duration-200"
                  onClick={() => setIsOpen(false)}
                >
                  Register
                </NavLink>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
