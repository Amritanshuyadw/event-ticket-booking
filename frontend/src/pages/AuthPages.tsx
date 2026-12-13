import { Eye, EyeOff, Ticket } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage } from '../services/api'

export function LoginPage() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (isAuthenticated) return <Navigate to="/" replace />

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(email.trim(), password)
      const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname
      navigate(from || '/', { replace: true })
    } catch (error) {
      setError(getErrorMessage(error, 'Unable to login'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Login to manage bookings and tickets">
      <form onSubmit={submit} className="space-y-4">
        {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        <label className="block text-sm font-semibold text-slate-700">Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>
        <label className="block text-sm font-semibold text-slate-700">Password
          <span className="mt-2 flex rounded-lg border border-slate-300 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100">
            <input type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} className="min-w-0 flex-1 rounded-l-lg px-3 py-2.5 outline-none" />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="px-3 text-slate-400" aria-label="Toggle password"><EyeOff size={18} /></button>
          </span>
        </label>
        <button disabled={busy} className="w-full rounded-lg bg-indigo-600 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60">{busy ? 'Logging in...' : 'Login'}</button>
        <p className="text-center text-sm text-slate-600">New here? <Link to="/register" className="font-bold text-indigo-700">Create an account</Link></p>
      </form>
    </AuthLayout>
  )
}

export function RegisterPage() {
  const { register, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)
  if (isAuthenticated) return <Navigate to="/" replace />

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setSuccess('')
    if (password !== confirmPassword) return setError('Passwords do not match')
    if (password.length < 8) return setError('Password must contain at least 8 characters')
    setBusy(true)
    try {
      await register(name.trim(), email.trim(), password)
      setSuccess('Account created successfully. Redirecting to login...')
      setTimeout(() => navigate('/login'), 700)
    } catch (error) {
      setError(getErrorMessage(error, 'Unable to register'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout title="Create your account" subtitle="Discover events and book tickets in minutes">
      <form onSubmit={submit} className="space-y-4">
        {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {success && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>}
        <label className="block text-sm font-semibold text-slate-700">Full name<input required value={name} onChange={(e) => setName(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>
        <label className="block text-sm font-semibold text-slate-700">Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>
        <label className="block text-sm font-semibold text-slate-700">Password
          <span className="mt-2 flex rounded-lg border border-slate-300 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100">
            <input type={showPassword ? 'text' : 'password'} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="min-w-0 flex-1 rounded-l-lg px-3 py-2.5 outline-none" />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="px-3 text-slate-400" aria-label="Toggle password">{showPassword ? <Eye size={18} /> : <EyeOff size={18} />}</button>
          </span>
        </label>
        <label className="block text-sm font-semibold text-slate-700">Confirm password<input type={showPassword ? 'text' : 'password'} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>
        <button disabled={busy} className="w-full rounded-lg bg-indigo-600 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60">{busy ? 'Creating account...' : 'Create account'}</button>
        <p className="text-center text-sm text-slate-600">Already have an account? <Link to="/login" className="font-bold text-indigo-700">Login</Link></p>
      </form>
    </AuthLayout>
  )
}

function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto grid min-h-[calc(100vh-65px)] max-w-6xl items-center gap-10 px-4 py-10 lg:grid-cols-2">
      <div className="hidden rounded-3xl bg-slate-900 p-10 text-white lg:block">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500"><Ticket /></span>
        <h1 className="mt-8 text-4xl font-bold">Your next great experience starts here.</h1>
        <p className="mt-4 max-w-md leading-7 text-slate-300">{subtitle}</p>
      </div>
      <section className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="mb-6 mt-2 text-sm text-slate-500">{subtitle}</p>
        {children}
      </section>
    </main>
  )
}
