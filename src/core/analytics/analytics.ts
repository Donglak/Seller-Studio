import type { PostHog } from 'posthog-js'
import { supabase } from '@/lib/supabase'
import type { Json } from '@/types/database'
import { isBusinessEvent, type EventName } from '@/core/analytics/events'

const POSTHOG_KEY = import.meta.env.VITE_POSTHOG_KEY as string | undefined
const POSTHOG_HOST = (import.meta.env.VITE_POSTHOG_HOST as string | undefined) ?? 'https://us.i.posthog.com'

let ph: PostHog | null = null
let pendingIdentity: string | null | undefined

/**
 * PostHog is optional and lazy-loaded: without VITE_POSTHOG_KEY the SDK is never downloaded
 * and every call is a no-op.
 */
export function initAnalytics(): void {
  if (!POSTHOG_KEY || ph) return
  void import('posthog-js').then(({ default: posthog }) => {
    posthog.init(POSTHOG_KEY, {
      api_host: POSTHOG_HOST,
      capture_pageview: 'history_change', // SPA route changes
      person_profiles: 'identified_only',
      autocapture: false,                 // explicit events only — keeps the funnel clean
      persistence: 'memory',              // no cookies/localStorage ⇒ no consent banner needed (D-43)
      disable_session_recording: true,
      ip: false,
    })
    ph = posthog
    if (pendingIdentity !== undefined) identifyUser(pendingIdentity)
  })
}

/** Identify by user id only — never send email or other personal data to PostHog. */
export function identifyUser(userId: string | null): void {
  if (!ph) {
    pendingIdentity = userId
    return
  }
  if (userId) ph.identify(userId)
  else ph.reset()
}

type Props = Record<string, string | number | boolean | null>

/** Like track(), but at most once per browser session per (event, user) — for "viewed" events. */
export function trackOncePerSession(name: EventName, props: Props = {}, userId?: string | null): void {
  const key = `tracked:${name}:${userId ?? 'anon'}`
  try {
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
  } catch {
    // storage unavailable (privacy mode) — fall through and track
  }
  void track(name, props, userId)
}

/**
 * Track an event. Business events are also persisted to public.user_events (RLS: own rows only)
 * for the recommendation engine. Never throws — analytics must not break the UI.
 */
export async function track(name: EventName, props: Props = {}, userId?: string | null): Promise<void> {
  ph?.capture(name, props)
  if (!isBusinessEvent(name) || !userId) return
  const { error } = await supabase
    .from('user_events')
    .insert({ user_id: userId, event_name: name, properties: props as { [key: string]: Json } })
  if (error && import.meta.env.DEV) console.warn('[track]', name, error.message)
}
