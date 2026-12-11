/**
 * POST /api/e: cookieless funnel counter. Public on purpose (anonymous users
 * count too). The body is `{ e: <event name> }` and nothing else is read: no
 * headers, no IP, no user id. The only thing stored is +1 on that day's total
 * for that event in smartsht.funnel_daily.
 */
import { Router } from 'express'
import { config } from '../config.js'
import { query } from '../db.js'

export const FUNNEL_EVENTS = ['app_open', 'file_imported', 'audit_run', 'fix_applied', 'upgrade_click'] as const

export const FUNNEL_UPSERT_SQL = `INSERT INTO smartsht.funnel_daily (day, event, count)
VALUES ((NOW() AT TIME ZONE 'UTC')::date, $1, 1)
ON CONFLICT (day, event)
DO UPDATE SET count = smartsht.funnel_daily.count + 1
WHERE smartsht.funnel_daily.count < $2`

function dailyCap(): number {
  const n = Number(process.env.FUNNEL_DAILY_CAP)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 50_000
}

export const funnelRouter = Router()

funnelRouter.post('/', async (req, res) => {
  const e = (req.body as { e?: unknown } | undefined)?.e
  if (typeof e !== 'string' || !(FUNNEL_EVENTS as readonly string[]).includes(e)) {
    res.status(400).json({ error: 'unknown event' })
    return
  }
  if (config.databaseUrl) {
    try {
      await query(FUNNEL_UPSERT_SQL, [e, dailyCap()])
    } catch (err) {
      // Log the message only: never request data. Analytics must not break the app.
      console.error('[funnel] write failed:', err instanceof Error ? err.message : 'unknown')
    }
  }
  res.status(204).end()
})