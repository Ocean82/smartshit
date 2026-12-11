#!/usr/bin/env node
/**
 * Print the cookieless funnel totals from smartsht.funnel_daily.
 * Usage (on the server, DATABASE_URL set, like run-migration.mjs):
 *   node server/scripts/funnel-report.mjs [--days=30] [--json]
 * Numbers are "page loads that reached the step", not people or actions.
 */
import pg from 'pg'

const EVENTS = ['app_open', 'file_imported', 'audit_run', 'fix_applied', 'upgrade_click']
const RATIOS = [
  ['file_imported', 'app_open'],
  ['audit_run', 'file_imported'],
  ['fix_applied', 'audit_run'],
  ['upgrade_click', 'fix_applied'],
]

/** @param {{ day: Date | string, event: string, count: string | number }[]} rows */
function summarize(rows) {
  const byDay = {}
  const totals = Object.fromEntries(EVENTS.map((e) => [e, 0]))
  for (const r of rows) {
    const day = r.day instanceof Date ? r.day.toISOString().slice(0, 10) : String(r.day).slice(0, 10)
    const n = Number(r.count)
    byDay[day] ??= Object.fromEntries(EVENTS.map((e) => [e, 0]))
    byDay[day][r.event] += n
    totals[r.event] += n
  }
  const ratios = Object.fromEntries(
    RATIOS.map(([a, b]) => [`${a}/${b}`, totals[b] ? Number((totals[a] / totals[b]).toFixed(3)) : null]),
  )
  return { byDay, totals, ratios }
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL
  if (!databaseUrl) {
    console.error('DATABASE_URL environment variable is required.')
    process.exit(1)
  }
  const daysArg = process.argv.find((a) => a.startsWith('--days='))
  const days = Math.max(1, Number(daysArg?.split('=')[1]) || 30)
  const client = new pg.Client({
    connectionString: databaseUrl,
    ssl: databaseUrl.includes('sslmode=require') ? { rejectUnauthorized: false } : undefined,
  })
  await client.connect()
  const { rows } = await client.query(
    `SELECT day, event, count FROM smartsht.funnel_daily
     WHERE day > (NOW() AT TIME ZONE 'UTC')::date - $1::int ORDER BY day`,
    [days],
  )
  await client.end()
  const s = summarize(rows)
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(s, null, 2))
    return
  }
  console.log(`Funnel, last ${days} days (page loads reaching the step)\n`)
  console.log(['day       ', ...EVENTS].join('\t'))
  for (const [day, c] of Object.entries(s.byDay)) console.log([day, ...EVENTS.map((e) => c[e])].join('\t'))
  console.log(['TOTAL     ', ...EVENTS.map((e) => s.totals[e])].join('\t'))
  console.log('\nStep ratios:')
  for (const [k, v] of Object.entries(s.ratios)) console.log(`  ${k}: ${v === null ? 'n/a' : v}`)
}

main().catch((err) => {
  console.error('Funnel report failed:', err.message)
  process.exit(1)
})
