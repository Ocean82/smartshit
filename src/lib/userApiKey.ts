/**
 * Bring Your Own Key (BYOK) — Users can provide their own API key
 * for cloud LLM providers. This costs the app owner nothing; usage
 * is charged to the user's own account.
 *
 * Supported providers (all OpenAI-compatible):
 * - OpenRouter (recommended — access to 100+ models)
 * - Groq (fast, free tier available)
 * - OpenAI
 * - Any OpenAI-compatible endpoint
 */

const STORAGE_KEY = 'smartsht-user-api-key'

export type ByokProvider = 'openrouter' | 'groq' | 'openai' | 'custom'

export interface UserApiKeyConfig {
  provider: ByokProvider
  apiKey: string
  model?: string
  baseUrl?: string
}

const PROVIDER_DEFAULTS: Record<ByokProvider, { baseUrl: string; model: string; label: string }> = {
  openrouter: {
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'qwen/qwen3-30b-a3b',
    label: 'OpenRouter',
  },
  groq: {
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'openai/gpt-oss-20b',
    label: 'Groq',
  },
  openai: {
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    label: 'OpenAI',
  },
  custom: {
    baseUrl: '',
    model: '',
    label: 'Custom Endpoint',
  },
}

/** True when `provider` is one of the known keys of PROVIDER_DEFAULTS. */
function isKnownProvider(provider: unknown): provider is ByokProvider {
  return typeof provider === 'string' && Object.prototype.hasOwnProperty.call(PROVIDER_DEFAULTS, provider)
}

/** A non-empty, parseable HTTPS URL (the server rejects anything else). */
function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

export function getProviderDefaults(provider: ByokProvider) {
  return PROVIDER_DEFAULTS[provider]
}

export function getProviderLabel(provider: ByokProvider): string {
  return PROVIDER_DEFAULTS[provider].label
}

export function getAllProviders(): Array<{ value: ByokProvider; label: string }> {
  return [
    { value: 'openrouter', label: 'OpenRouter (100+ models)' },
    { value: 'groq', label: 'Groq (fast, free tier)' },
    { value: 'openai', label: 'OpenAI' },
    { value: 'custom', label: 'Custom Endpoint' },
  ]
}

export function loadUserApiKey(): UserApiKeyConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as UserApiKeyConfig
    if (!parsed.apiKey || !isKnownProvider(parsed.provider)) return null
    return parsed
  } catch {
    return null
  }
}

export function saveUserApiKey(config: UserApiKeyConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
  } catch {
    // Storage unavailable
  }
}

export function clearUserApiKey(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

/**
 * Why `config` cannot be used as a BYOK payload, or null when it is usable.
 *
 * Mirrors the server's `byok` schema: a non-empty key, a known provider, a
 * model, and an HTTPS base URL. Keeping one predicate means the settings form
 * refuses to save exactly what the request path would silently drop.
 */
export function getByokConfigError(config: UserApiKeyConfig): string | null {
  if (!config.apiKey.trim()) return 'Enter your API key.'
  if (!isKnownProvider(config.provider)) return 'Choose a provider.'
  const defaults = PROVIDER_DEFAULTS[config.provider]
  if (!(config.model || defaults.model).trim()) return 'Enter a model name.'
  const baseUrl = (config.baseUrl || defaults.baseUrl).trim()
  if (!baseUrl) return 'Enter the endpoint base URL.'
  if (!isHttpsUrl(baseUrl)) return 'Base URL must be a valid HTTPS URL.'
  return null
}

/**
 * Build the BYOK payload to send with chat requests.
 * Returns null if no *usable* key is configured.
 *
 * A saved config can still be unusable (e.g. the `custom` provider with an empty
 * or non-HTTPS base URL). Sending that as `byok` makes the server's schema
 * reject the whole request (400) with no provider fallback, so treat it as "no
 * BYOK" instead and let the server-funded path run.
 */
export function getByokPayload(): {
  provider: string
  apiKey: string
  model: string
  baseUrl: string
} | null {
  const config = loadUserApiKey()
  if (!config || getByokConfigError(config)) return null

  const defaults = PROVIDER_DEFAULTS[config.provider]
  return {
    provider: config.provider,
    apiKey: config.apiKey,
    model: (config.model || defaults.model).trim(),
    baseUrl: (config.baseUrl || defaults.baseUrl).trim(),
  }
}
