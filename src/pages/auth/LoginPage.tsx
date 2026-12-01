import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { supabase, appUrl } from '@/lib/supabase'
import { emailSchema, firstError, safeRedirectPath } from '@/core/auth/validation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AuthCard, FormMessage } from '@/pages/auth/AuthCard'
import { t } from '@/strings/en'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = safeRedirectPath((location.state as { from?: unknown } | null)?.from)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function onPassword(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const parsed = emailSchema.safeParse(email)
    const err = firstError(parsed)
    if (err || !parsed.success) return setError(err)
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email: parsed.data, password })
    setBusy(false)
    if (error) return setError(error.code === 'email_not_confirmed' ? t.auth.emailNotConfirmed : error.message)
    navigate(from, { replace: true })
  }

  async function onMagicLink(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    const parsed = emailSchema.safeParse(email)
    const err = firstError(parsed)
    if (err || !parsed.success) return setError(err)
    setBusy(true)
    // shouldCreateUser: magic link also works as passwordless sign-up (D-14 funnel).
    const { error } = await supabase.auth.signInWithOtp({
      email: parsed.data,
      options: { emailRedirectTo: appUrl(from), shouldCreateUser: true },
    })
    setBusy(false)
    if (error) return setError(error.message)
    setNotice(t.auth.magicLinkSent)
  }

  return (
    <AuthCard
      title={t.auth.loginTitle}
      description={t.auth.loginSub}
      footer={
        <>
          <Link to="/forgot-password" className="underline underline-offset-4">{t.auth.forgot}</Link>
          <span>
            {t.auth.noAccount} <Link to="/register" className="font-medium text-foreground underline underline-offset-4">{t.auth.registerCta}</Link>
          </span>
        </>
      }
    >
      <Tabs defaultValue="password" onValueChange={() => { setError(null); setNotice(null) }}>
        <TabsList className="mb-4 grid w-full grid-cols-2">
          <TabsTrigger value="password">{t.auth.tabPassword}</TabsTrigger>
          <TabsTrigger value="magic">{t.auth.tabMagic}</TabsTrigger>
        </TabsList>

        <TabsContent value="password">
          <form onSubmit={onPassword} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="email">{t.auth.email}</Label>
              <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t.auth.password}</Label>
              <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            {error && <FormMessage kind="error">{error}</FormMessage>}
            <Button type="submit" className="w-full" disabled={busy}>{busy ? t.auth.working : t.auth.loginCta}</Button>
          </form>
        </TabsContent>

        <TabsContent value="magic">
          <form onSubmit={onMagicLink} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="magic-email">{t.auth.email}</Label>
              <Input id="magic-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            {error && <FormMessage kind="error">{error}</FormMessage>}
            {notice && <FormMessage kind="success">{notice}</FormMessage>}
            <Button type="submit" className="w-full" disabled={busy}>{busy ? t.auth.working : t.auth.magicCta}</Button>
          </form>
        </TabsContent>
      </Tabs>
    </AuthCard>
  )
}
