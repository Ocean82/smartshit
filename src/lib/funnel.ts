/**
 * Cookieless funnel counts. Sends our own server one allowlisted event name,
 * nothing else: no body fields, no Authorization header, no cookies, no storage.
 * The server adds one to a per-day total. Each event fires at most once per
 * page load, so a count means "page loads that reached this step".
 * Off entirely when the browser sends Do Not Track or Global Privacy Control.
 */
export const FUNNEL_EVENTS = ['app_open', 'file_imported', 'audit_run', 'fix_applied', 'upgrade_click'] as const
export type FunnelEvent = (typeof FUNNEL_EVENTS)[number]

const sent = new Set<FunnelEvent>()

export function trackFunnel(event: FunnelEvent): void {
  try {
    // Tests never talk to a server unless they opt in (vi.stubEnv('MODE', ...)).
    if (import.meta.env.MODE === 'test') return
    if (typeof navigator === 'undefined' || typeof fetch === 'undefined') return
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean }
    if (nav.doNotTrack === '1' || nav.globalPrivacyControl === true) return
    if (sent.has(event)) return
    sent.add(event)
    const apiBase = import.meta.env.VITE_AI_API_URL ?? ''
    void fetch(`${apiBase}/api/e`, {
      method: 'POST',
      keepalive: true, // lets upgrade_click survive the navigation to checkout
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ e: event }),
    }).catch(() => undefined)
  } catch {
    // Analytics must never break the app.
  }
}

/** Test helper: forget which events were already sent this "page load". */
export function resetFunnelForTests(): void {
  sent.clear()
}