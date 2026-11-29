import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { supabase, appUrl } from '@/lib/supabase'
import { emailSchema, firstError } from '@/core/auth/validation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AuthCard, FormMessage } from '@/pages/auth/AuthCard'
import { t } from '@/strings/en'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const parsed = emailSchema.safeParse(email)
    const err = firstError(parsed)
    if (err || !parsed.success) return setError(err)
    setBusy(true)
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, { redirectTo: appUrl('/reset-password') })
    setBusy(false)
    if (error) return setError(error.message)
    setSent(true) // same message whether or not the account exists
  }

  return (
    <AuthCard title={t.auth.forgotTitle} description={t.auth.forgotSub}
      footer={<Link to="/login" className="underline underline-offset-4">{t.auth.backToLogin}</Link>}>
      {sent ? (
        <FormMessage kind="success">{t.auth.resetSent}</FormMessage>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="email">{t.auth.email}</Label>
            <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          {error && <FormMessage kind="error">{error}</FormMessage>}
          <Button type="submit" className="w-full" disabled={busy}>{busy ? t.auth.working : t.auth.resetCta}</Button>
        </form>
      )}
    </AuthCard>
  )
}
