/**
 * Function names in the user's language (`SUM` is `SUMME` in German, `SOMME` in French).
 *
 * The stored formula always uses the English names. These tables translate at the edges only, the
 * same way Excel and Google Sheets do. A name with no entry is shown and accepted in English, and
 * English names are always accepted, so a pasted English formula never breaks.
 *
 * Tables live in `src/data/functionNames/<language>.json` (see NOTICE.md there) and load on
 * demand: only the user's own language is fetched.
 */
import { userLocale } from './userLocale'

/** One language's names, both ways, upper-cased. */
export interface NameTable {
  /** The language code the table was built for, used for case-folding (Turkish i). */
  language: string
  toLocal: Map<string, string>
  toEnglish: Map<string, string>
}

const LANGUAGE_OF: Record<string, string> = {
  bg: 'bg', cs: 'cs', da: 'da', de: 'de', es: 'es', fi: 'fi', fr: 'fr', hu: 'hu', it: 'it',
  nb: 'nb', no: 'nb', nn: 'nb', nl: 'nl', pl: 'pl', pt: 'pt', ru: 'ru', sv: 'sv', tr: 'tr',
}

/** The table language for a locale (`de-AT` is `de`, `no` is `nb`), or null where names stay English. */
export function functionLanguage(locale: string = userLocale()): string | null {
  return LANGUAGE_OF[locale.split(/[-_]/)[0].toLowerCase()] ?? null
}

const loaded = new Map<string, NameTable>()

function build(language: string, names: Record<string, string>): NameTable {
  const toLocal = new Map<string, string>()
  const toEnglish = new Map<string, string>()
  for (const [english, local] of Object.entries(names)) {
    toLocal.set(english.toUpperCase(), local.toLocaleUpperCase(language))
    toEnglish.set(local.toLocaleUpperCase(language), english.toUpperCase())
  }
  return { language, toLocal, toEnglish }
}

/** Use `names` (English name to local name) for `language`. For tests and for code that already has the data. */
export function registerFunctionNames(language: string, names: Record<string, string>): void {
  loaded.set(language, build(language, names))
}

/** Forget every loaded table. For tests. */
export function clearFunctionNames(): void {
  loaded.clear()
}

const loaders = import.meta.glob<Record<string, string>>('../data/functionNames/*.json', { import: 'default' })

/** Load the table for the user's language. Resolves at once for English and for languages without a table. */
export async function loadFunctionNames(locale: string = userLocale()): Promise<void> {
  const language = functionLanguage(locale)
  if (!language || loaded.has(language)) return
  const load = loaders[`../data/functionNames/${language}.json`]
  if (!load) return
  registerFunctionNames(language, await load())
}

/** The loaded table for `locale`, or null when its names are English or not loaded yet. */
export function functionNameTable(locale: string = userLocale()): NameTable | null {
  const language = functionLanguage(locale)
  return language ? (loaded.get(language) ?? null) : null
}

/** The name to show for a function whose English name is `english`. */
export function localFunctionName(english: string, locale: string = userLocale()): string {
  const upper = english.toUpperCase()
  return functionNameTable(locale)?.toLocal.get(upper) ?? upper
}

/** The English name for a function typed as `name` in the user's language or in English. */
export function englishFunctionName(name: string, locale: string = userLocale()): string {
  const table = functionNameTable(locale)
  const folded = table ? name.toLocaleUpperCase(table.language) : name.toUpperCase()
  return table?.toEnglish.get(folded) ?? name.toUpperCase()
}