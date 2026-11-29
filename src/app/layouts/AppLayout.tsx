import { NavLink, Outlet } from 'react-router'
import { BRAND } from '@/config/brand'
import { MODULES } from '@/core/modules/registry'
import { t } from '@/strings/en'

export function AppLayout() {
  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white p-4 md:block">
        <div className="mb-6 text-lg font-semibold">{BRAND.name}</div>
        <NavLink to="/dashboard" className="block rounded px-2 py-1.5 text-sm hover:bg-slate-100">
          {t.nav.dashboard}
        </NavLink>
        <div className="mt-6 mb-2 px-2 text-xs font-medium uppercase text-slate-500">{t.nav.apps}</div>
        <nav className="space-y-1">
          {MODULES.map((m) => (
            <NavLink
              key={m.slug}
              to={m.path}
              className={({ isActive }) =>
                `flex items-center justify-between rounded px-2 py-1.5 text-sm hover:bg-slate-100 ${isActive ? 'bg-slate-100 font-medium' : ''}`
              }
            >
              <span>{m.name}</span>
              {m.status !== 'active' && <span className="text-[10px] text-slate-400">{t.comingSoon.badge}</span>}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="flex-1 p-6">
        <Outlet />
      </main>
    </div>
  )
}
