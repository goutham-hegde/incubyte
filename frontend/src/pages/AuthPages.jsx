import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { isMockMode } from '../api'
import { Button, ErrorBanner, Field, Input } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

/** Shared two-column shell: pitch on the left (desktop), form card on the right. */
function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="mx-auto grid min-h-[calc(100vh-4.5rem)] max-w-6xl items-center gap-10 px-4 py-10 lg:grid-cols-2">
      <div className="hidden lg:block">
        <p className="mb-4 inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700">
          Live events, one tap away
        </p>
        <h1 className="text-5xl font-extrabold leading-tight tracking-tight text-slate-900">
          Your next{' '}
          <span className="bg-gradient-to-r from-indigo-600 to-fuchsia-600 bg-clip-text text-transparent">unforgettable night</span>{' '}
          starts here.
        </h1>
        <p className="mt-5 max-w-md text-lg text-slate-600">
          Discover concerts, conferences, sports and theatre. Book in seconds and manage every ticket in one place.
        </p>
        <div className="mt-8 flex gap-3 text-4xl" aria-hidden="true">
          <span>🎵</span>
          <span>🎤</span>
          <span>⚽</span>
          <span>🎭</span>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md rounded-3xl bg-white p-8 shadow-xl ring-1 ring-slate-200">
        <h2 className="text-2xl font-extrabold text-slate-900">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        <div className="mt-6">{children}</div>
        <p className="mt-6 text-center text-sm text-slate-500">{footer}</p>
      </div>
    </div>
  )
}

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login(form.email.trim(), form.password)
      navigate(location.state?.from ?? '/', { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to book tickets and manage your bookings."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-semibold text-indigo-600 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Email" id="email">
          <Input id="email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} placeholder="you@example.com" />
        </Field>
        <Field label="Password" id="password">
          <Input id="password" type="password" autoComplete="current-password" required value={form.password} onChange={set('password')} />
        </Field>
        <ErrorBanner message={error} />
        <Button type="submit" loading={busy} className="w-full">
          Log in
        </Button>
      </form>
      {isMockMode && (
        <p className="mt-5 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
          Demo mode. Admin: <b>admin@example.com</b> / <b>admin12345</b> · User: <b>asha@example.com</b> / <b>password123</b>
        </p>
      )}
    </AuthShell>
  )
}

export function RegisterPage() {
  const { register } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  async function handleSubmit(event) {
    event.preventDefault()
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const user = await register({ name: form.name.trim(), email: form.email.trim(), password: form.password })
      toast.success(`Welcome to TicketNest, ${user.name}!`)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes less than a minute."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Full name" id="name">
          <Input id="name" autoComplete="name" required value={form.name} onChange={set('name')} placeholder="Asha Rao" />
        </Field>
        <Field label="Email" id="email">
          <Input id="email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} placeholder="you@example.com" />
        </Field>
        <Field label="Password" id="password" hint="At least 8 characters.">
          <Input id="password" type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={set('password')} />
        </Field>
        <ErrorBanner message={error} />
        <Button type="submit" loading={busy} className="w-full">
          Create account
        </Button>
      </form>
    </AuthShell>
  )
}
