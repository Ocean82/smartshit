import { getAuthStatus, whenAuthSettled } from '@/lib/serverAccess'
import { openSignIn } from './SignInDialog'
import { trackFunnel } from '@/lib/funnel'
export type CheckoutInterval = 'monthly' | 'annual'

/**
 * The single start-checkout call.
 *
 * `UpgradePrompt`, `UpgradeGate`, and the revocation banner all POST to
 * `/api/checkout`. Price IDs are chosen server-side from env
 * (`STRIPE_PRICE_ID` / `STRIPE_PRICE_ID_ANNUAL`); the client only sends interval.
 */
export async function startCheckout(
  requested: unknown = 'monthly',
): Promise<'redirected' | 'no-url' | 'failed'> {
  // Typed unknown on purpose: passing this function straight to `onClick` hands it a
  // React click event, and JSON.stringify of that event threw inside the try below, so
  // the button silently did nothing. Anything that is not 'annual' means monthly.
  const interval: CheckoutInterval = requested === 'annual' ? 'annual' : 'monthly'
  trackFunnel('upgrade_click')
  // Anonymous visitors are sent to sign-in; no request is made.
  // A returning signed-in user may click before Clerk settles: wait (bounded) first.
  let status = getAuthStatus()
  if (status === 'pending') status = await whenAuthSettled(3000)
  if (status !== 'signed-in' && status !== 'dev') {
    // openSignIn re-checks status; 'continue' means the user is signed in after all.
    if ((await openSignIn('upgrade')) !== 'continue') return 'failed'
  }
  try {
    // Imported lazily so a caller that never starts checkout never pays for the
    // auth-header module (and its Clerk dependency) in a non-browser build.
    const { getAuthHeaders } = await import('@/lib/cloudSync')
    const API_BASE = import.meta.env.VITE_AI_API_URL ?? ''
    const res = await fetch(`${API_BASE}/api/checkout`, {
      method: 'POST',
      headers: {
        ...(await getAuthHeaders()),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: '', interval }),
    })

    if (!res.ok) return 'failed'
    const { url } = (await res.json()) as { url?: string }
    if (!url) return 'no-url'
    window.location.href = url
    return 'redirected'
  } catch {
    return 'failed'
  }
}
