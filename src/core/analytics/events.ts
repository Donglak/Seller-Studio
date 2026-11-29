// Closed set of tracked events (docs/BUSINESS_PLAN.md §6).
// Funnel events go to PostHog; BUSINESS_EVENTS are also stored in public.user_events
// because the cross-sell engine reads them.
export const FUNNEL_EVENTS = [
  'landing_page_view',
  'free_tool_started',
  'free_product_generated',
  'email_submitted',
  'signup_completed',
  'pricing_viewed',
  'checkout_started',
  'purchase_completed',
  'subscription_upgraded',
] as const

export const BUSINESS_EVENTS = [
  'dashboard_viewed',
  'research_started',
  'research_completed',
  'idea_saved',
  'create_product_clicked',
  'upgrade_prompt_viewed',
  'upgrade_prompt_clicked',
] as const

export type FunnelEvent = (typeof FUNNEL_EVENTS)[number]
export type BusinessEvent = (typeof BUSINESS_EVENTS)[number]
export type EventName = FunnelEvent | BusinessEvent

const businessSet = new Set<string>(BUSINESS_EVENTS)
export function isBusinessEvent(name: EventName): name is BusinessEvent {
  return businessSet.has(name)
}
