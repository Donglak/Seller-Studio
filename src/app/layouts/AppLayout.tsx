import { NavLink, Outlet, useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { BRAND } from '@/config/brand'
import { MODULES } from '@/core/modules/registry'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { t } from '@/strings/en'

export function AppLayout() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  async function signOut() {
    await supabase.auth.signOut()
    queryClient.clear()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen bg-muted/40">
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-background p-4 md:flex">
        <div className="mb-6 text-lg font-semibold">{BRAND.name}</div>
        <NavLink to="/dashboard" className="block rounded px-2 py-1.5 text-sm hover:bg-accent">
          {t.nav.dashboard}
        </NavLink>
        <div className="mt-6 mb-2 px-2 text-xs font-medium uppercase text-muted-foreground">{t.nav.apps}</div>
        <nav className="space-y-1">
          {MODULES.map((m) => (
            <NavLink
              key={m.slug}
              to={m.path}
              className={({ isActive }) =>
                `flex items-center justify-between rounded px-2 py-1.5 text-sm hover:bg-accent ${isActive ? 'bg-accent font-medium' : ''}`
              }
            >
              <span>{m.name}</span>
              {m.status !== 'active' && <span className="text-[10px] text-muted-foreground">{t.comingSoon.badge}</span>}
            </NavLink>
          ))}
        </nav>
        <Button variant="ghost" size="sm" className="mt-auto justify-start" onClick={signOut}>
          {t.nav.signOut}
        </Button>
      </aside>
      <div className="flex flex-1 flex-col">
        {/* Mobile top bar (full mobile nav comes with Sprint 2) */}
        <header className="flex items-center justify-between border-b bg-background px-4 py-3 md:hidden">
          <span className="font-semibold">{BRAND.name}</span>
          <Button variant="ghost" size="sm" onClick={signOut}>{t.nav.signOut}</Button>
        </header>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
