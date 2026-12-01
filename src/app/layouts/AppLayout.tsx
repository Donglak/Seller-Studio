import { Suspense, useState } from 'react'
import { Outlet, useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { MenuIcon } from 'lucide-react'
import { BRAND } from '@/config/brand'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { SidebarNav } from '@/app/layouts/SidebarNav'
import { PageLoader } from '@/app/layouts/PageLoader'
import { useWelcomeEmail } from '@/core/onboarding/useWelcomeEmail'
import { t } from '@/strings/en'

export function AppLayout() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [mobileOpen, setMobileOpen] = useState(false)
  useWelcomeEmail()

  async function signOut() {
    await supabase.auth.signOut()
    queryClient.clear()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen bg-muted/40">
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-background p-4 md:flex">
        <div className="mb-6 px-2 text-lg font-semibold">{BRAND.name}</div>
        <SidebarNav />
        <Button variant="ghost" size="sm" className="mt-auto justify-start" onClick={signOut}>{t.nav.signOut}</Button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b bg-background px-4 py-3 md:hidden">
          <span className="font-semibold">{BRAND.name}</span>
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={t.nav.menu}><MenuIcon /></Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-4">
              <SheetHeader className="p-0 pb-4">
                <SheetTitle>{BRAND.name}</SheetTitle>
              </SheetHeader>
              <SidebarNav onNavigate={() => setMobileOpen(false)} />
              <Button variant="ghost" size="sm" className="mt-auto justify-start" onClick={signOut}>{t.nav.signOut}</Button>
            </SheetContent>
          </Sheet>
        </header>
        <main className="flex-1 p-4 md:p-6">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
