/**
 * BYOK config usability.
 *
 * Regression coverage for the reproduced defects:
 * - `getByokPayload()` returned a payload for the `custom` provider with an
 *   empty base URL, which the server's schema rejects (400) — killing every
 *   request instead of falling back.
 * - `loadUserApiKey()` accepted an unknown provider string, and callers then
 *   dereferenced `PROVIDER_DEFAULTS[provider]` (undefined).
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  clearUserApiKey,
  getByokConfigError,
  getByokPayload,
  loadUserApiKey,
  saveUserApiKey,
  type UserApiKeyConfig,
} from './userApiKey'

const STORAGE_KEY = 'smartsht-user-api-key'

beforeEach(() => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  })
})
afterEach(() => vi.unstubAllGlobals())

function storeRaw(value: unknown): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
}

describe('loadUserApiKey', () => {
  it('returns null when nothing is saved', () => {
    expect(loadUserApiKey()).toBeNull()
  })

  it('round-trips a valid config', () => {
    const config: UserApiKeyConfig = { provider: 'groq', apiKey: 'gsk_test' }
    saveUserApiKey(config)
    expect(loadUserApiKey()).toEqual(config)
  })

  it('rejects an unknown provider instead of returning a config with no defaults', () => {
    storeRaw({ provider: 'evil', apiKey: 'k' })
    expect(loadUserApiKey()).toBeNull()
  })

  it('rejects an empty key', () => {
    storeRaw({ provider: 'openrouter', apiKey: '' })
    expect(loadUserApiKey()).toBeNull()
  })

  it('ignores malformed JSON', () => {
    localStorage.setItem(STORAGE_KEY, '{not json')
    expect(loadUserApiKey()).toBeNull()
  })
})

describe('getByokConfigError', () => {
  it('accepts a known provider with a key', () => {
    expect(getByokConfigError({ provider: 'openai', apiKey: 'sk-test' })).toBeNull()
  })

  it('requires a key', () => {
    expect(getByokConfigError({ provider: 'openai', apiKey: '   ' })).not.toBeNull()
  })

  it('requires a custom endpoint URL', () => {
    expect(getByokConfigError({ provider: 'custom', apiKey: 'k', model: 'm' })).toMatch(/base URL/i)
  })

  it('requires a model for a custom endpoint', () => {
    expect(getByokConfigError({
      provider: 'custom',
      apiKey: 'k',
      baseUrl: 'https://api.example.com/v1',
    })).toMatch(/model name/i)
  })

  it('rejects a non-HTTPS custom endpoint', () => {
    expect(getByokConfigError({
      provider: 'custom',
      apiKey: 'k',
      model: 'm',
      baseUrl: 'http://localhost:1234/v1',
    })).toMatch(/HTTPS/i)
  })

  it('accepts a valid HTTPS custom endpoint with a model', () => {
    expect(getByokConfigError({
      provider: 'custom',
      apiKey: 'k',
      model: 'm',
      baseUrl: 'https://api.example.com/v1',
    })).toBeNull()
  })
})

describe('getByokPayload', () => {
  it('returns null with no saved key', () => {
    expect(getByokPayload()).toBeNull()
  })

  it('fills provider defaults', () => {
    saveUserApiKey({ provider: 'groq', apiKey: 'gsk_test' })
    expect(getByokPayload()).toEqual({
      provider: 'groq',
      apiKey: 'gsk_test',
      model: 'openai/gpt-oss-20b',
      baseUrl: 'https://api.groq.com/openai/v1',
    })
  })

  it('returns null for a custom provider with no base URL', () => {
    saveUserApiKey({ provider: 'custom', apiKey: 'k', model: 'm' })
    expect(getByokPayload()).toBeNull()
  })

  it('returns null for a custom provider with a non-HTTPS base URL', () => {
    saveUserApiKey({ provider: 'custom', apiKey: 'k', model: 'm', baseUrl: 'http://insecure.example/v1' })
    expect(getByokPayload()).toBeNull()
  })

  it('returns the payload for a valid custom endpoint', () => {
    saveUserApiKey({ provider: 'custom', apiKey: 'k', model: 'm', baseUrl: 'https://api.example.com/v1' })
    expect(getByokPayload()).toEqual({
      provider: 'custom',
      apiKey: 'k',
      model: 'm',
      baseUrl: 'https://api.example.com/v1',
    })
  })

  it('is null again after clearing', () => {
    saveUserApiKey({ provider: 'openai', apiKey: 'sk-test' })
    clearUserApiKey()
    expect(getByokPayload()).toBeNull()
  })
})
