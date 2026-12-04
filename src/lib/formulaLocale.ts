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
 * Function names are not translated: `SUM` stays `SUM` in every language.
 */
import { userLocale, decimalMarkOf } from './userLocale'

/** Characters that, right before a digit, mean the digits belong to a name or reference (`A1`, `$B$2`, `Sheet2!C3`). */
const NAME_CHARS = String.raw`A-Za-z0-9_.$!:`

/** In a comma locale: a number written `1,5` or `.5`, a leading `,5` after an operator, or a `;` argument separator. */
const LOCAL_TOKEN = new RegExp(
  String.raw`(?<![${NAME_CHARS}])\d+(?:[.,]\d+)?(?:[eE][+-]?\d+)?|(?<=[=(*/+\-^&<>;]\s*),\d+|;`,
  'g',
)

/** Canonical form: a number written `1.5` or `.5`, or a `,` argument separator. */
const CANONICAL_TOKEN = new RegExp(
  String.raw`(?<![${NAME_CHARS}])\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|(?<![${NAME_CHARS}])\.\d+|,`,
  'g',
)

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

/** What a user in `locale` typed or pasted, as the canonical formula. Unchanged where the decimal is a dot. */
export function canonicalizeFormula(text: string, locale: string = userLocale()): string {
  if (!usesDecimalComma(locale) || !/[,;]/.test(text)) return text
  return convertOutsideQuotes(text, (code) =>
    code.replace(LOCAL_TOKEN, (token) => (token === ';' ? ',' : token.replace(',', '.'))),
  )
}

/** A canonical formula as a user in `locale` writes it. Unchanged where the decimal is a dot. */
export function localizeFormula(formula: string, locale: string = userLocale()): string {
  if (!usesDecimalComma(locale) || !/[.,]/.test(formula)) return formula
  return convertOutsideQuotes(formula, (code) =>
    code.replace(CANONICAL_TOKEN, (token) => (token === ',' ? ';' : token.replace('.', ','))),
  )
}
