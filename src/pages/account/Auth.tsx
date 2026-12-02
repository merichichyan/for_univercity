import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button, TextField } from '../../components/ui'
import { Figure, THEMES } from '../../components/art/papercraft'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { backend } from '../../services/backend'
import { DEMO_ACCOUNTS } from '../../services/demoBackend'
import { useSeo } from '../../lib/seo'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function Shell({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-5xl items-center gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1fr_1fr] md:py-20">
      <div className="hidden md:block">
        <div className="die-cut grid aspect-square place-items-center rounded-[var(--radius-panel)] bg-mist">
          <svg viewBox="-10 -6 180 172" className="w-3/5" aria-hidden>
            <Figure kind="crane" theme={THEMES.crane} />
          </svg>
        </div>
      </div>
      <div>
        <h1 className="text-5xl">{title}</h1>
        <p className="mt-3 text-ink-soft">{intro}</p>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  )
}

export function Login() {
  useSeo({ title: 'Sign in', noindex: true })
  const { signIn } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const loc = useLocation()
  const from = (loc.state as { from?: string } | null)?.from ?? '/account'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent, creds?: { email: string; password: string }) => {
    e.preventDefault()
    const em = creds?.email ?? email
    const pw = creds?.password ?? password
    const errs: Record<string, string> = {}
    if (!EMAIL_RE.test(em)) errs.email = 'Enter a valid email address.'
    if (!pw) errs.password = 'Enter your password.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      const u = await signIn(em, pw)
      toast(`Welcome back, ${u.fullName.split(' ')[0]}`)
      nav(u.role === 'admin' && from === '/account' ? '/admin' : from, { replace: true })
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Sign-in failed.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell title="Sign in" intro="Your saved people, dates, favourites and orders are waiting.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <TextField label="Email" type="email" autoComplete="email" value={email} error={errors.email} onChange={(e) => setEmail(e.target.value)} />
        <TextField label="Password" type="password" autoComplete="current-password" value={password} error={errors.password} onChange={(e) => setPassword(e.target.value)} />
        {errors.form && <p role="alert" className="rounded-xl bg-[#F4DEDA] px-4 py-3 text-sm text-danger">{errors.form}</p>}
        <Button type="submit" size="lg" className="w-full" loading={busy}>Sign in</Button>
      </form>
      <p className="mt-6 text-sm text-ink-soft">
        New here?{' '}
        <Link to="/signup" state={loc.state} className="font-medium text-ink underline underline-offset-4">Create an account</Link>
      </p>
      {backend.mode === 'demo' && (
        <div className="mt-8 rounded-2xl border border-dashed border-sand p-4 text-sm">
          <p className="font-medium">Demo accounts</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="ghost" onClick={(e) => submit(e as unknown as FormEvent, DEMO_ACCOUNTS.customer)}>Sign in as sample customer</Button>
            <Button size="sm" variant="ghost" onClick={(e) => submit(e as unknown as FormEvent, DEMO_ACCOUNTS.admin)}>Sign in as admin</Button>
          </div>
        </div>
      )}
    </Shell>
  )
}

export function Signup() {
  useSeo({ title: 'Create an account', noindex: true })
  const { signUp } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const loc = useLocation()
  const from = (loc.state as { from?: string } | null)?.from ?? '/account'
  const [f, setF] = useState({ fullName: '', email: '', password: '', agree: false })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (f.fullName.trim().length < 2) errs.fullName = 'Enter your name.'
    if (!EMAIL_RE.test(f.email)) errs.email = 'Enter a valid email address.'
    if (f.password.length < 8) errs.password = 'Use at least 8 characters.'
    if (!f.agree) errs.agree = 'Please accept the terms to continue.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setBusy(true)
    try {
      await signUp(f.fullName, f.email, f.password)
      toast('Account created')
      nav(from, { replace: true })
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Sign-up failed.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell title="Create an account" intro="Save the people you buy for, get reminders before their dates, and keep track of your orders.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <TextField label="Your name" autoComplete="name" value={f.fullName} error={errors.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} />
        <TextField label="Email" type="email" autoComplete="email" value={f.email} error={errors.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <TextField label="Password" type="password" autoComplete="new-password" hint="At least 8 characters." value={f.password} error={errors.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <div>
          <label className="flex items-start gap-3 text-sm text-ink-soft">
            <input type="checkbox" checked={f.agree} onChange={(e) => setF({ ...f, agree: e.target.checked })} className="mt-1 size-4 accent-[#6F6396]" aria-invalid={!!errors.agree || undefined} />
            <span>I agree to the <Link to="/terms" className="underline underline-offset-2">terms</Link> and have read the <Link to="/privacy" className="underline underline-offset-2">privacy policy</Link>.</span>
          </label>
          {errors.agree && <p className="mt-1 text-sm text-danger">{errors.agree}</p>}
        </div>
        {errors.form && <p role="alert" className="rounded-xl bg-[#F4DEDA] px-4 py-3 text-sm text-danger">{errors.form}</p>}
        <Button type="submit" size="lg" className="w-full" loading={busy}>Create account</Button>
      </form>
      <p className="mt-6 text-sm text-ink-soft">
        Already have an account?{' '}
        <Link to="/login" state={loc.state} className="font-medium text-ink underline underline-offset-4">Sign in</Link>
      </p>
    </Shell>
  )
}
