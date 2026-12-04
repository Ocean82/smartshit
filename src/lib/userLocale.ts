/**
 * The user's locale, for reading and showing numbers and dates.
 *
 * In a browser this is `navigator.language`. Anywhere else (tests, the server) it is `en-US`, so
 * output never depends on the machine running the code. `setUserLocale` overrides it, which is how
 * tests act as a German or French user.
 */
let override: string | null = null

function valid(locale: string): boolean {
  try {
    Intl.getCanonicalLocales(locale)
    return true
  } catch {
    return false
  }
}

export function userLocale(): string {
  const candidate = override ?? (typeof window !== 'undefined' && typeof navigator !== 'undefined' ? navigator.language : '')
  return candidate && valid(candidate) ? candidate : 'en-US'
}

/** Pretend the user has this locale (`null` returns to the browser's). For tests. */
export function setUserLocale(locale: string | null): void {
  override = locale
}

/** The decimal mark of `locale`: ',' for German, French, Spanish and similar, otherwise '.'. */
export function decimalMarkOf(locale: string): '.' | ',' {
  try {
    const mark = new Intl.NumberFormat(locale).formatToParts(1.5).find((p) => p.type === 'decimal')?.value
    return mark === ',' ? ',' : '.'
  } catch {
    return '.'
  }
}