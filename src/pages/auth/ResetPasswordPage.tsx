import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/core/auth/AuthProvider'
import { firstError, passwordSchema } from '@/core/auth/validation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AuthCard, FormMessage } from '@/pages/auth/AuthCard'
import { t } from '@/strings/en'

/** Landing page of the password-recovery email. The link signs the user in (PKCE code exchange). */
export function ResetPasswordPage() {
  const navigate = useNavigate()
  const { session, loading } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const err = firstError(passwordSchema.safeParse(password))
    if (err) return setError(err)
    if (password !== confirm) return setError(t.auth.mismatch)
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) return setError(error.message)
    navigate('/dashboard', { replace: true })
  }

  if (loading) return <AuthCard title={t.auth.newPasswordTitle}><p className="text-sm text-muted-foreground">Loading…</p></AuthCard>

  if (!session) {
    return (
      <AuthCard title={t.auth.newPasswordTitle} footer={<Link to="/forgot-password" className="underline underline-offset-4">{t.auth.resetCta}</Link>}>
        <FormMessage kind="error">{t.auth.resetLinkInvalid}</FormMessage>
      </AuthCard>
    )
  }

  return (
    <AuthCard title={t.auth.newPasswordTitle} description={t.auth.newPasswordSub}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="password">{t.auth.newPassword}</Label>
          <Input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">{t.auth.confirmPassword}</Label>
          <Input id="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </div>
        {error && <FormMessage kind="error">{error}</FormMessage>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? t.auth.working : t.auth.savePassword}</Button>
      </form>
    </AuthCard>
  )
}
