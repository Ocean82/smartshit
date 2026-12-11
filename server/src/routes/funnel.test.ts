/**
 * Funnel counter: allowlist, no identifiers stored, daily cap, DB-optional.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import express from 'express'
import request from 'supertest'

const state = { databaseUrl: 'postgres://test' as string | undefined }
vi.mock('../config.js', () => ({
  config: { get databaseUrl() { return state.databaseUrl } },
}))
const queryMock = vi.fn(async (..._a: unknown[]) => ({ rows: [] as unknown[] }))
vi.mock('../db.js', () => ({ query: (...a: unknown[]) => queryMock(...a) }))

import { funnelRouter, FUNNEL_UPSERT_SQL, FUNNEL_EVENTS } from './funnel.js'

const app = express()
app.set('trust proxy', true)
app.use(express.json({ limit: '1mb' }))
app.use('/api/e', funnelRouter)

beforeEach(() => {
  state.databaseUrl = 'postgres://test'
  queryMock.mockReset()
  queryMock.mockImplementation(async () => ({ rows: [] }))
})

describe('POST /api/e', () => {
  it('counts each allowed event with exactly [event, cap] and nothing else', async () => {
    for (const e of FUNNEL_EVENTS) {
      const res = await request(app)
        .post('/api/e')
        .set('X-Forwarded-For', '203.0.113.77')
        .set('Authorization', 'Bearer user_abc123')
        .set('Cookie', 'sid=secret')
        .send({ e, fileName: 'budget.xlsx', cell: 'A1=secret', userId: 'user_abc123' })
      expect(res.status).toBe(204)
    }
    expect(queryMock).toHaveBeenCalledTimes(FUNNEL_EVENTS.length)
    for (const [i, call] of queryMock.mock.calls.entries()) {
      const [sql, params] = call as [string, unknown[]]
      expect(sql).toBe(FUNNEL_UPSERT_SQL)
      expect(params).toEqual([FUNNEL_EVENTS[i], 50_000])
      // Nothing the client sent can reach storage: not the address, token, cookie, file name or cell.
      const stored = JSON.stringify(call)
      for (const needle of ['203.0.113.77', 'user_abc123', 'secret', 'budget.xlsx', 'A1=']) {
        expect(stored).not.toContain(needle)
      }
    }
  })

  it('the stored schema has no column that could hold an identifier', async () => {
    const { readFileSync } = await import('node:fs')
    const { join } = await import('node:path')
    const sql = readFileSync(join(__dirname, '../../migrations/009_funnel_counts.sql'), 'utf8')
    const cols = [...sql.matchAll(/^\s+(\w+)\s+(DATE|TEXT|BIGINT)\b/gm)].map((m) => m[1])
    expect(cols).toEqual(['day', 'event', 'count'])
    expect(FUNNEL_UPSERT_SQL).not.toMatch(/\b(ip|user|file|cell|agent)/i)
  })

  it('rejects unknown, missing or non-string events with 400 and no write', async () => {
    for (const body of [{ e: 'page_view' }, {}, { e: 5 }, { e: ['app_open'] }]) {
      const res = await request(app).post('/api/e').send(body)
      expect(res.status).toBe(400)
    }
    expect(queryMock).not.toHaveBeenCalled()
  })

  it('answers 204 and writes nothing when the database is not configured', async () => {
    state.databaseUrl = undefined
    const res = await request(app).post('/api/e').send({ e: 'app_open' })
    expect(res.status).toBe(204)
    expect(queryMock).not.toHaveBeenCalled()
  })

  it('still answers 204 when the write fails, without logging request data', async () => {
    queryMock.mockRejectedValueOnce(new Error('db down'))
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await request(app).post('/api/e').set('X-Forwarded-For', '203.0.113.77').send({ e: 'audit_run' })
    expect(res.status).toBe(204)
    expect(JSON.stringify(err.mock.calls)).not.toContain('203.0.113.77')
    err.mockRestore()
  })

  it('honours FUNNEL_DAILY_CAP', async () => {
    vi.stubEnv('FUNNEL_DAILY_CAP', '7')
    await request(app).post('/api/e').send({ e: 'app_open' })
    expect(queryMock.mock.calls[0][1]).toEqual(['app_open', 7])
    vi.unstubAllEnvs()
  })
})