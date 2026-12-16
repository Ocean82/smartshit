/**
 * Formulas in the user's own notation.
 *
 * Where the decimal mark is a comma (German, French, Spanish, ...) people write
 * `=RUNDEN(A1*1,5; 0)`: a comma inside numbers and a semicolon between arguments. The app stores
 * one canonical form (`=ROUND(A1*1.5,0)`), so the engine, the assistant, autofill and shared
 * files never see the local form. This module converts at the two edges:
 *
 * - `canonicalizeFormula` reads what the user typed or pasted, in either notation.
 * - `localizeFormula` shows a stored formula the way that user writes it.
 *
 * Converting there and back gives the original formula. Text in "double" or 'single' quotes
 * (strings, sheet names) and `{array constants}` are never touched. Elsewhere the decimal mark
 * is the locale's, as in Excel: in a comma locale `=SUM(1,5)` is the number 1.5, and two
 * arguments are written `=SUM(1;5)`. A comma after a cell reference (`A1,5`) is still a separator.
 *
 * Function names and TRUE/FALSE are translated too where a language table is loaded (`SUM` is
 * `SUMME` in German; see `functionNames.ts`). English names are always accepted, whatever the
 * locale, and a name with no translation stays as it is.
 */
import { userLocale, decimalMarkOf } from './userLocale'
import { functionNameTable, type NameTable } from './functionNames'

/** Characters that, right before a digit, mean the digits belong to a name or reference (`A1`, `$B$2`, `Sheet2!C3`). */
const NAME_CHARS = String.raw`\p{L}\p{N}_.$!:`

/** In a comma locale: a number written `1,5` or `.5`, a leading `,5` after an operator, or a `;` argument separator. */
const LOCAL_TOKEN = new RegExp(
  String.raw`(?<![${NAME_CHARS}])\d+(?:[.,]\d+)?(?:[eE][+-]?\d+)?|(?<=[=(*/+\-^&<>;]\s*),\d+|;`,
  'gu',
)

/** Canonical form: a number written `1.5` or `.5`, or a `,` argument separator. */
const CANONICAL_TOKEN = new RegExp(
  String.raw`(?<![${NAME_CHARS}])\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|(?<![${NAME_CHARS}])\.\d+|,`,
  'gu',
)

/** A word, and the `(` after it when it is a function call. */
const NAME_TOKEN = new RegExp(String.raw`(?<![${NAME_CHARS}])([\p{L}_][\p{L}\p{N}_.]*)(\s*\()?`, 'gu')
const BOOLEANS = new Set(['TRUE', 'FALSE'])

/** Rename the functions and TRUE/FALSE in `code` using `table` (English to local, or the reverse). */
function translateNames(code: string, table: NameTable, direction: 'toLocal' | 'toEnglish'): string {
  const map = table[direction]
  return code.replace(NAME_TOKEN, (match, word: string, paren: string | undefined) => {
    const key = direction === 'toLocal' ? word.toUpperCase() : word.toLocaleUpperCase(table.language)
    const renamed = map.get(key)
    if (!renamed) return match
    // Without a ( only the TRUE and FALSE words are names; any other word is a sheet or defined name.
    if (!paren && !BOOLEANS.has(direction === 'toLocal' ? key : renamed)) return match
    return renamed + (paren ?? '')
  })
}

/** Run `convert` on every part of the formula that is not quoted text or an array constant. */
function convertOutsideQuotes(formula: string, convert: (code: string) => string): string {
  let out = ''
  let code = ''
  let i = 0
  const flush = () => {
    out += convert(code)
    code = ''
  }
  while (i < formula.length) {
    const ch = formula[i]
    const close = ch === '"' ? '"' : ch === "'" ? "'" : ch === '{' ? '}' : null
    if (!close) {
      code += ch
      i++
      continue
    }
    // A quoted or braced run, copied as it is. A doubled quote ("" or '') stays inside the run.
    let j = i + 1
    while (j < formula.length) {
      if (formula[j] === close) {
        if (close !== '}' && formula[j + 1] === close) { j += 2; continue }
        break
      }
      j++
    }
    flush()
    out += formula.slice(i, j + 1)
    i = j + 1
  }
  flush()
  return out
}

const usesDecimalComma = (locale: string) => decimalMarkOf(locale) === ','

/** A `;` outside quoted text or an array constant; canonical formulas never use one as a separator. */
function hasLocalSeparator(text: string): boolean {
  let found = false
  convertOutsideQuotes(text, (code) => {
    if (!found && code.includes(';')) found = true
    return code
  })
  return found
}

/** A function name the table genuinely translates (`SUMME`, not `MAX`, which is the same in both). */
function hasTranslatedFunctionName(text: string, table: NameTable): boolean {
  let found = false
  convertOutsideQuotes(text, (code) => {
    code.replace(NAME_TOKEN, (match, word: string, paren: string | undefined) => {
      if (!paren) return match
      const english = table.toEnglish.get(word.toLocaleUpperCase(table.language))
      if (english && table.toLocal.get(english) !== english) found = true
      return match
    })
    return code
  })
  return found
}

/**
 * A formula read from an imported file, as the canonical formula.
 *
 * OOXML stores formulas canonically (English names, `,` separators, `.` decimals) even for a user in
 * a comma locale, so a canonical formula must pass through untouched: `=SUM(1,5)` is two arguments,
 * not the number `1.5`. Only a `;` separator or a genuinely translated name (`SUMME`, not `MAX`)
 * marks the text as written in the user's own notation; then the same conversion as typed input
 * applies. This keeps a localized formula stored by a non-Excel writer working without rewriting the
 * numbers of a canonical one.
 */
export function canonicalizeImportedFormula(text: string, locale: string = userLocale()): string {
  const names = functionNameTable(locale)
  const localNames = names ? hasTranslatedFunctionName(text, names) : false
  if (!localNames && !hasLocalSeparator(text)) return text
  if (usesDecimalComma(locale)) return canonicalizeFormula(text, locale)
  // A dot-decimal locale never writes `;`, so only separators and names need normalizing.
  return convertOutsideQuotes(text, (code) => {
    const comma = code.replace(/;/g, ',')
    return names ? translateNames(comma, names, 'toEnglish') : comma
  })
}

/** What a user in `locale` typed or pasted, as the canonical formula. Unchanged where nothing differs from English. */
export function canonicalizeFormula(text: string, locale: string = userLocale()): string {
  const commaDecimal = usesDecimalComma(locale)
  const names = functionNameTable(locale)
  if (!names && (!commaDecimal || !/[,;]/.test(text))) return text
  return convertOutsideQuotes(text, (code) => {
    const converted = commaDecimal
      ? code.replace(LOCAL_TOKEN, (token) => (token === ';' ? ',' : token.replace(',', '.')))
      : code
    return names ? translateNames(converted, names, 'toEnglish') : converted
  })
}

/** A canonical formula as a user in `locale` writes it. Unchanged where nothing differs from English. */
export function localizeFormula(formula: string, locale: string = userLocale()): string {
  const commaDecimal = usesDecimalComma(locale)
  const names = functionNameTable(locale)
  if (!names && (!commaDecimal || !/[.,]/.test(formula))) return formula
  return convertOutsideQuotes(formula, (code) => {
    const renamed = names ? translateNames(code, names, 'toLocal') : code
    return commaDecimal ? renamed.replace(CANONICAL_TOKEN, (token) => (token === ',' ? ';' : token.replace('.', ','))) : renamed
  })
}