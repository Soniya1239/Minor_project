import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, Mail, Lock, ArrowRight, Check, BookOpen, Zap, Award } from 'lucide-react'
import { getApiErrorMessage } from '../api/axios'
import { useAuth } from '../context/auth'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const roles = ['student', 'instructor']

export default function RegisterPage() {
  const { register, loading } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState('student')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')

  const validate = () => {
    const nextErrors = {}

    if (!name.trim()) {
      nextErrors.name = 'Name is required.'
    }

    if (!email.trim()) {
      nextErrors.email = 'Email is required.'
    } else if (!emailPattern.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.'
    }

    if (!password) {
      nextErrors.password = 'Password is required.'
    } else if (password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.'
    } else {
      const byteLength = new TextEncoder().encode(password).length
      if (byteLength > 72) {
        nextErrors.password = 'Password must be 8 to 72 bytes.'
      }
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password.'
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')

    if (!validate()) return

    try {
      const data = await register(name.trim(), email.trim(), password, role)

      if (data?.token && data?.user) {
        const destination =
          data.user.role === 'student' ? '/my-courses' : '/instructor/dashboard'
        navigate(destination, { replace: true })
      } else {
        navigate('/login', {
          replace: true,
          state: { message: 'Account created successfully. Please log in.' },
        })
      }
    } catch (error) {
      setFormError(getApiErrorMessage(error, 'Unable to create account. Please try again.'))
    }
  }

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-sky-200 via-sky-100 to-teal-100/90 flex-col justify-between p-12 border-r border-sky-300/70">
        <div>
          <svg className="h-10 w-10 text-emerald-600 mb-8" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="2" y="6" width="10" height="20" rx="2" fill="currentColor" fillOpacity="0.2"/>
            <rect x="2" y="6" width="10" height="20" rx="2" stroke="currentColor" strokeWidth="2"/>
            <rect x="11" y="2" width="10" height="24" rx="2" fill="currentColor" fillOpacity="0.3"/>
            <rect x="11" y="2" width="10" height="24" rx="2" stroke="currentColor" strokeWidth="2"/>
            <rect x="20" y="8" width="10" height="18" rx="2" fill="currentColor" fillOpacity="0.15"/>
            <rect x="20" y="8" width="10" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
          </svg>
          <h1 className="text-4xl font-bold font-heading text-stone-900 mb-4">
            Start your learning<br />journey today
          </h1>
          <p className="text-stone-600 text-lg leading-relaxed">
            Create your account and gain instant access to world-class courses designed to help you grow.
          </p>
        </div>

        <div className="space-y-6">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-stone-900">Expert-Led Content</h3>
              <p className="text-sm text-stone-600 mt-1">Learn from industry professionals with real-world experience.</p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-stone-900">Learn at Your Pace</h3>
              <p className="text-sm text-stone-600 mt-1">Flexible scheduling with lifetime access to all course materials.</p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-stone-900">Earn Certificates</h3>
              <p className="text-sm text-stone-600 mt-1">Get recognized for your achievements with verified credentials.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 bg-stone-50 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <svg className="h-10 w-10 text-emerald-600 mb-4" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="6" width="10" height="20" rx="2" fill="currentColor" fillOpacity="0.2"/>
              <rect x="2" y="6" width="10" height="20" rx="2" stroke="currentColor" strokeWidth="2"/>
              <rect x="11" y="2" width="10" height="24" rx="2" fill="currentColor" fillOpacity="0.3"/>
              <rect x="11" y="2" width="10" height="24" rx="2" stroke="currentColor" strokeWidth="2"/>
              <rect x="20" y="8" width="10" height="18" rx="2" fill="currentColor" fillOpacity="0.15"/>
              <rect x="20" y="8" width="10" height="18" rx="2" stroke="currentColor" strokeWidth="2"/>
            </svg>
            <h1 className="text-2xl font-bold font-heading text-slate-900">Create your account</h1>
            <p className="mt-2 text-stone-600">Join LearnHub to start learning</p>
          </div>

          <div className="rounded-2xl border border-stone-200/90 bg-white p-8 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.06)]">
            {formError && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <label htmlFor="name" className="mb-2 block text-sm font-medium text-slate-700">
                  Full name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    autoComplete="name"
                    aria-invalid={Boolean(errors.name)}
                    className="w-full rounded-lg border border-stone-200 py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all duration-200"
                    placeholder="Jane Doe"
                  />
                </div>
                {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">
                  Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    aria-invalid={Boolean(errors.email)}
                    className="w-full rounded-lg border border-stone-200 py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all duration-200"
                    placeholder="you@example.com"
                  />
                </div>
                {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
                    <input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      autoComplete="new-password"
                      aria-invalid={Boolean(errors.password)}
                      className="w-full rounded-lg border border-stone-200 py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all duration-200"
                      placeholder="At least 8 characters"
                    />
                  </div>
                  {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="mb-2 block text-sm font-medium text-slate-700">
                    Confirm password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400" />
                    <input
                      id="confirmPassword"
                      type="password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      autoComplete="new-password"
                      aria-invalid={Boolean(errors.confirmPassword)}
                      className="w-full rounded-lg border border-stone-200 py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all duration-200"
                      placeholder="Repeat password"
                    />
                  </div>
                  {errors.confirmPassword && (
                    <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-3 block text-sm font-medium text-slate-700">
                  I am a
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {roles.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={`relative rounded-lg border p-3 text-center transition-all duration-200 ${
                        role === r
                          ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-600/20'
                          : 'border-stone-200 bg-white hover:border-stone-300'
                      }`}
                    >
                      {role === r && (
                        <Check className="absolute right-2 top-2 h-4 w-4 text-emerald-600" />
                      )}
                      <span className="block text-xs font-medium capitalize text-slate-900">{r}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-slate-900 hover:bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:shadow-md transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? 'Creating account...' : (
                  <>
                    Create account
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-stone-600">
              Already have an account?{' '}
              <Link to="/login" className="font-medium text-emerald-600 hover:text-emerald-700 transition-colors">
                Log in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
