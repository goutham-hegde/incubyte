import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button, ErrorBanner, Field, Input } from '../components/ui'
import Wristband from '../components/Wristband'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { DEMO_ACCOUNTS, DEMO_MISSING, SHOW_DEMO_LOGIN } from '../lib/demoAccounts'
import { CATEGORIES, CATEGORY_STYLES } from '../lib/eventStatus'

/** Shared two-column shell: pitch on the left (desktop), form card on the right. */
function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="on-ink min-h-[calc(100vh-4rem)] bg-ink">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-12 px-4 py-10 lg:grid-cols-2">
        <div className="hidden text-white lg:block">
          <h1 className="font-display text-8xl uppercase leading-[0.9]">Your next unforgettable night starts here.</h1>
          <p className="mt-6 max-w-md text-lg text-shell-soft">
            Discover concerts, conferences, sports and theatre. Book in seconds and manage every ticket in one place.
          </p>
          <ul className="mt-8 max-w-sm space-y-2">
            {CATEGORIES.map((category) => (
              <li key={category}>
                <Wristband category={category} className="rounded-md !py-2.5">
                  <span className="font-display text-xl uppercase leading-none">{CATEGORY_STYLES[category].plural}</span>
                </Wristband>
              </li>
            ))}
          </ul>
        </div>

        {/* The card is a light surface again, so it needs the ink focus ring. */}
        <div className="mx-auto w-full max-w-md rounded-2xl bg-white p-6 sm:p-8 [&_:focus-visible]:!outline-ink">
          <h2 className="font-display text-4xl uppercase leading-none">{title}</h2>
          <p className="mt-2 text-muted">{subtitle}</p>
          <div className="mt-6">{children}</div>
          <p className="mt-6 text-center text-sm text-muted">{footer}</p>
        </div>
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

  async function signIn(email, password, isDemo = false) {
    setBusy(true)
    setError('')
    try {
      await login(email, password)
      navigate(location.state?.from ?? '/', { replace: true })
    } catch (err) {
      setError(isDemo && err.status === 401 ? DEMO_MISSING : err.message)
      setBusy(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    signIn(form.email.trim(), form.password)
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to book tickets and manage your bookings."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-extrabold text-ink underline underline-offset-4">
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
      {SHOW_DEMO_LOGIN && (
        <div className="mt-5 border-t-2 border-dashed border-line pt-4" role="group" aria-labelledby="demo-title">
          <p id="demo-title" className="text-center text-sm font-bold">
            Or try a demo account
          </p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {DEMO_ACCOUNTS.map((account) => (
              <Button key={account.email} variant="secondary" disabled={busy} onClick={() => signIn(account.email, account.password, true)}>
                {account.label}
              </Button>
            ))}
          </div>
        </div>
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
          <Link to="/login" className="font-extrabold text-ink underline underline-offset-4">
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
