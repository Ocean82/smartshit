import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { trackFunnel, resetFunnelForTests } from './funnel'

const fetchMock = vi.fn(async (..._a: unknown[]) => new Response(null, { status: 204 }))

beforeEach(() => {
  vi.stubEnv('MODE', 'development')
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockClear()
  resetFunnelForTests()
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('trackFunnel', () => {
  it('sends only the event name: no auth header, no cookies, no extra body fields', () => {
    trackFunnel('audit_run')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/e')
    expect(init.credentials).toBe('omit')
    expect(init.headers).toEqual({ 'Content-Type': 'application/json' })
    expect(JSON.parse(init.body as string)).toEqual({ e: 'audit_run' })
  })

  it('fires once per event per page load', () => {
    trackFunnel('app_open')
    trackFunnel('app_open')
    trackFunnel('file_imported')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('sends nothing when Do Not Track is on', () => {
    vi.stubGlobal('navigator', { doNotTrack: '1' })
    trackFunnel('app_open')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends nothing when Global Privacy Control is on', () => {
    vi.stubGlobal('navigator', { globalPrivacyControl: true })
    trackFunnel('app_open')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('never throws when fetch fails', () => {
    fetchMock.mockRejectedValueOnce(new Error('offline'))
    expect(() => trackFunnel('upgrade_click')).not.toThrow()
  })
})