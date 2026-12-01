import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { supabase, appUrl } from '@/lib/supabase'
import { firstError, MIN_PASSWORD_LENGTH, registerSchema } from '@/core/auth/validation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AuthCard, FormMessage } from '@/pages/auth/AuthCard'
import { t } from '@/strings/en'

export function RegisterPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const parsed = registerSchema.safeParse({ email, password, confirm })
    const err = firstError(parsed)
    if (err || !parsed.success) return setError(err)
    setBusy(true)
    const { error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: { emailRedirectTo: appUrl('/dashboard') },
    })
    setBusy(false)
    if (error) return setError(error.message)
    // Email verification is required (D-15): no session until the link is clicked.
    setSentTo(parsed.data.email)
  }

  if (sentTo) {
    return (
      <AuthCard title={t.auth.checkEmailTitle} description={t.auth.checkEmailBody(sentTo)}
        footer={<Link to="/login" className="underline underline-offset-4">{t.auth.backToLogin}</Link>}>
        <p className="text-sm text-muted-foreground">{t.auth.checkEmailHint}</p>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title={t.auth.registerTitle}
      description={t.auth.registerSub}
      footer={<span>{t.auth.haveAccount} <Link to="/login" className="font-medium text-foreground underline underline-offset-4">{t.auth.loginCta}</Link></span>}
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="email">{t.auth.email}</Label>
          <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">{t.auth.password}</Label>
          <Input id="password" type="password" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">{t.auth.confirmPassword}</Label>
          <Input id="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </div>
        {error && <FormMessage kind="error">{error}</FormMessage>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? t.auth.working : t.auth.registerCta}</Button>
        <p className="text-xs text-muted-foreground">{t.auth.freeNote}</p>
        <p className="text-xs text-muted-foreground">
          {t.legal.agree} <Link to="/terms" className="underline underline-offset-4">{t.legal.terms}</Link> {t.legal.and}{' '}
          <Link to="/privacy" className="underline underline-offset-4">{t.legal.privacy}</Link>.
        </p>
      </form>
    </AuthCard>
  )
}
