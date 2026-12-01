import { NavLink } from 'react-router'
import { MODULES } from '@/core/modules/registry'
import { useCreditBalance } from '@/core/credits/useCreditBalance'
import { Badge } from '@/components/ui/badge'
import { FeedbackButton } from '@/core/feedback/FeedbackButton'
import { t } from '@/strings/en'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center justify-between rounded px-2 py-1.5 text-sm hover:bg-accent ${isActive ? 'bg-accent font-medium' : ''}`

/** Shared navigation for the desktop sidebar and the mobile sheet. */
export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const credits = useCreditBalance()
  return (
    <nav className="flex flex-col gap-1" onClick={onNavigate}>
      <NavLink to="/dashboard" className={linkClass}>{t.nav.dashboard}</NavLink>
      <NavLink to="/credits" className={linkClass}>
        <span>{t.nav.credits}</span>
        <Badge variant="secondary" data-testid="nav-credit-balance">{credits.data ?? '…'}</Badge>
      </NavLink>

      <div className="mt-4 mb-1 px-2 text-xs font-medium uppercase text-muted-foreground">{t.nav.apps}</div>
      {MODULES.map((m) => (
        <NavLink key={m.slug} to={m.path} className={linkClass}>
          <span>{m.name}</span>
          {m.status !== 'active' && <span className="text-[10px] text-muted-foreground">{t.comingSoon.badge}</span>}
        </NavLink>
      ))}

      <div className="mt-4 border-t pt-4" />
      <NavLink to="/billing" className={linkClass}>{t.nav.billing}</NavLink>
      <NavLink to="/pricing" className={linkClass}>{t.nav.pricing}</NavLink>
      <NavLink to="/settings" className={linkClass}>{t.nav.settings}</NavLink>
      {/* Clicks inside the feedback sheet (a React portal) bubble here; keep the mobile menu open. */}
      <div className="flex flex-col" onClick={(e) => e.stopPropagation()}>
        <FeedbackButton className="px-2 font-normal" />
      </div>
    </nav>
  )
}
