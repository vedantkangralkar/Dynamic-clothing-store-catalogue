import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { loginSchema, type LoginValues } from '@/schemas/auth'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Input'

const MAX_FAILURES = 5
const COOLDOWN_MS = 60_000

function readLock(): number {
  try { return Number(sessionStorage.getItem('login-lock') ?? 0) } catch { return 0 }
}
function writeLock(v: number) {
  try { sessionStorage.setItem('login-lock', String(v)) } catch { /* storage unavailable */ }
}

export default function Login() {
  const { signIn, session, isAdmin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [failures, setFailures] = useState(0)
  const [lockedUntil, setLockedUntil] = useState(readLock)
  const [now, setNow] = useState(Date.now())
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) })

  useEffect(() => {
    if (lockedUntil <= Date.now()) return
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [lockedUntil])

  const secondsLeft = Math.max(0, Math.ceil((lockedUntil - now) / 1000))
  const locked = secondsLeft > 0

  if (session && isAdmin) return <Navigate to="/admin" replace />

  async function onSubmit(v: LoginValues) {
    if (locked) return
    setError(null)
    try {
      await signIn(v.email, v.password)
      const from = (location.state as { from?: string } | null)?.from
      navigate(from && from.startsWith('/admin') ? from : '/admin', { replace: true })
    } catch (e) {
      const next = failures + 1
      setFailures(next)
      setError(e instanceof Error && e.message === 'Access denied.' ? 'Access denied.' : 'Incorrect email or password.')
      if (next >= MAX_FAILURES) {
        const until = Date.now() + COOLDOWN_MS
        setLockedUntil(until); writeLock(until); setNow(Date.now()); setFailures(0)
      }
    }
  }

  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="w-full max-w-sm space-y-5 rounded-2xl border border-stone-200 bg-white p-7 shadow-sm">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Admin sign in</h1>
          <p className="mt-1 text-sm text-stone-600">Manage categories, features and items.</p>
        </div>
        <Field label="Email" error={errors.email?.message}>
          {(id) => <Input id={id} type="email" autoComplete="username" {...register('email')} />}
        </Field>
        <Field label="Password" error={errors.password?.message}>
          {(id) => <Input id={id} type="password" autoComplete="current-password" {...register('password')} />}
        </Field>
        {error && !locked && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {locked && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Too many attempts. Try again in {secondsLeft}s.</p>}
        <Button type="submit" className="w-full" loading={isSubmitting} disabled={locked}>Sign in</Button>
      </form>
    </div>
  )
}
