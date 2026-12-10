import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth, isSupabaseConfigured } from '../../contexts/AuthContext'
import { ErrorMessage, FormField, PrimaryButton } from '../../components/common/Common'

export default function LoginPage() {
  const { session, signIn, loading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const location = useLocation()

  if (loading) return null
  if (session) {
    const state = location.state as { from?: { pathname?: string } } | null
    return <Navigate to={state?.from?.pathname ?? '/dashboard'} replace />
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    const result = await signIn(email, password)
    setSubmitting(false)
    if (result.error) setError(result.error.message)
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-4">
      <section className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 shadow-xl">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold tracking-[0.18em] text-slate-900">AXIONIX</h1>
          <p className="mt-1 text-[10px] font-semibold tracking-[0.16em] text-slate-500">CARGO SURVEYS &amp; RECOVERIES</p>
        </div>
        <h2 className="text-lg font-semibold text-slate-900">Sign in</h2>
        <p className="mt-1 text-sm text-slate-500">Use your Axionix account to continue.</p>
        {!isSupabaseConfigured && (
          <div className="mt-5">
            <ErrorMessage message="Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local." />
          </div>
        )}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <FormField label="Email">
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600"
            />
          </FormField>
          <FormField label="Password">
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-teal-600"
            />
          </FormField>
          {error && <ErrorMessage message={error} />}
          <PrimaryButton type="submit" disabled={submitting || !isSupabaseConfigured} className="w-full">
            {submitting ? 'Signing in…' : 'Sign in'}
          </PrimaryButton>
        </form>
        <p className="mt-5 text-center text-xs text-slate-400">Internal use only</p>
      </section>
    </main>
  )
}
