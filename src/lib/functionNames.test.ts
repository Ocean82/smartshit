import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { canonicalizeFormula, localizeFormula } from './formulaLocale'
import {
  clearFunctionNames, englishFunctionName, functionLanguage, functionNameTable, loadFunctionNames,
  localFunctionName, registerFunctionNames,
} from './functionNames'
import { setUserLocale } from './userLocale'

/** Every generated language table, keyed by language code. */
const tables = import.meta.glob<Record<string, string>>('../data/functionNames/*.json', { eager: true, import: 'default' })
const byLanguage = Object.fromEntries(
  Object.entries(tables).map(([file, names]) => [file.match(/([a-z]+)\.json$/)![1], names]),
)

beforeAll(() => {
  for (const [language, names] of Object.entries(byLanguage)) registerFunctionNames(language, names)
})
afterEach(() => setUserLocale(null))

describe('functionLanguage', () => {
  it('maps a locale to a table language', () => {
    expect(functionLanguage('de-DE')).toBe('de')
    expect(functionLanguage('de-AT')).toBe('de')
    expect(functionLanguage('pt-BR')).toBe('pt')
    expect(functionLanguage('nb-NO')).toBe('nb')
    expect(functionLanguage('no')).toBe('nb')
    expect(functionLanguage('fr_CA')).toBe('fr')
  })
  it('has no table for English or for languages Excel keeps in English', () => {
    for (const locale of ['en-US', 'en-GB', 'ja-JP', 'zh-CN', 'ko-KR', 'xx']) expect(functionLanguage(locale)).toBeNull()
  })
})

describe('the generated tables', () => {
  const english = new Set(Object.values(byLanguage).flatMap((names) => Object.keys(names)))

  it('ship for sixteen languages', () => {
    expect(Object.keys(byLanguage).sort()).toEqual(
      ['bg', 'cs', 'da', 'de', 'es', 'fi', 'fr', 'hu', 'it', 'nb', 'nl', 'pl', 'pt', 'ru', 'sv', 'tr'],
    )
  })

  it.each(Object.keys(byLanguage))('%s reads and writes every name back unchanged', (language) => {
    const names = byLanguage[language]
    const locals = Object.values(names)
    expect(new Set(locals).size, 'two functions share a local name').toBe(locals.length)
    for (const [en, local] of Object.entries(names)) {
      expect(english.has(local) && !(local in names), `${en} -> ${local} shadows an English function`).toBe(false)
      expect(local).not.toBe(en)
      expect(englishFunctionName(local, language), `${en} -> ${local}`).toBe(en)
    }
  })

  it.each(['de', 'fr', 'es', 'it', 'pt', 'nl', 'ru', 'pl', 'tr'])('%s covers the common functions', (language) => {
    const names = byLanguage[language]
    const common = ['SUM', 'IF', 'AVERAGE', 'VLOOKUP', 'COUNTIF', 'ROUND', 'TODAY', 'AND', 'OR', 'MAX', 'MIN', 'LEFT', 'TRUE', 'FALSE']
    const missing = common.filter((name) => !names[name] && language !== 'cs')
    // A few names are the same as English in some languages (MAX, MIN, AND), so allow those.
    expect(missing.length).toBeLessThan(5)
  })
})

describe('formulas with function names, German', () => {
  const de = 'de-DE'

  it('reads the German names, in any letter case, and the English names', () => {
    expect(canonicalizeFormula('=SUMME(A1;2,5)', de)).toBe('=SUM(A1,2.5)')
    expect(canonicalizeFormula('=summe(A1;B1)', de)).toBe('=SUM(A1,B1)')
    expect(canonicalizeFormula('=WENN(A1>0;"ja";"nein")', de)).toBe('=IF(A1>0,"ja","nein")')
    expect(canonicalizeFormula('=WENN(A1>0;WAHR;FALSCH)', de)).toBe('=IF(A1>0,TRUE,FALSE)')
    expect(canonicalizeFormula('=SUMME(WENN(A1:A9>1;B1:B9;0))', de)).toBe('=SUM(IF(A1:A9>1,B1:B9,0))')
    expect(canonicalizeFormula('=SUM(A1,B1)', de)).toBe('=SUM(A1,B1)')
    expect(canonicalizeFormula('=SVERWEIS(A1;B1:C9;2;FALSCH)', de)).toBe('=VLOOKUP(A1,B1:C9,2,FALSE)')
  })

  it('shows the German names', () => {
    expect(localizeFormula('=SUM(A1,2.5)', de)).toBe('=SUMME(A1;2,5)')
    expect(localizeFormula('=IF(A1>0,TRUE,FALSE)', de)).toBe('=WENN(A1>0;WAHR;FALSCH)')
    expect(localizeFormula('=TODAY()+30', de)).toBe('=HEUTE()+30')
  })

  it('leaves names it has no translation for, sheet names and quoted text alone', () => {
    expect(canonicalizeFormula('=XLOOKUP(A1;B:B;C:C)', de)).toBe('=XLOOKUP(A1,B:B,C:C)')
    expect(canonicalizeFormula('=SUMME!A1+Summe2!B1', de)).toBe('=SUMME!A1+Summe2!B1')
    expect(canonicalizeFormula('="SUMME(1)"&WENN(A1;"WAHR";"x")', de)).toBe('="SUMME(1)"&IF(A1,"WAHR","x")')
    expect(canonicalizeFormula("='WENN Blatt'!A1", de)).toBe("='WENN Blatt'!A1")
    expect(localizeFormula('=SUM(A1)&"SUM("', de)).toBe('=SUMME(A1)&"SUM("')
  })

  it('reads a function name with a space before the bracket', () => {
    expect(canonicalizeFormula('=SUMME (A1;B1)', de)).toBe('=SUM (A1,B1)')
  })
})

describe('formulas in other languages', () => {
  it('French: SOMME, SI, AUJOURDHUI, VRAI, with ; and decimal commas', () => {
    expect(canonicalizeFormula('=SI(A1>0,5;VRAI;FAUX)', 'fr-FR')).toBe('=IF(A1>0.5,TRUE,FALSE)')
    expect(canonicalizeFormula('=SOMME.SI.ENS(C:C;A:A;">1")', 'fr-FR')).toBe('=SUMIFS(C:C,A:A,">1")')
    expect(localizeFormula('=TODAY()+1', 'fr-FR')).toBe('=AUJOURDHUI()+1')
  })
  it('Spanish, Italian, Portuguese, Dutch', () => {
    expect(canonicalizeFormula('=SUMA(A1;B1)', 'es-ES')).toBe('=SUM(A1,B1)')
    expect(canonicalizeFormula('=SE(A1>0;VERO;FALSO)', 'it-IT')).toBe('=IF(A1>0,TRUE,FALSE)')
    expect(canonicalizeFormula('=SOMA(A1;B1)', 'pt-BR')).toBe('=SUM(A1,B1)')
    expect(canonicalizeFormula('=ALS(A1>0;WAAR;ONWAAR)', 'nl-NL')).toBe('=IF(A1>0,TRUE,FALSE)')
  })
  it('Russian, with Cyrillic names', () => {
    expect(canonicalizeFormula('=СУММ(A1;B1)', 'ru-RU')).toBe('=SUM(A1,B1)')
    expect(canonicalizeFormula('=суммь(A1)', 'ru-RU')).toBe('=суммь(A1)')
    expect(localizeFormula('=IF(A1>0,TRUE,FALSE)', 'ru-RU')).toBe('=ЕСЛИ(A1>0;ИСТИНА;ЛОЖЬ)')
  })
  it('Turkish folds i correctly', () => {
    expect(canonicalizeFormula('=eğer(A1>0;doğru;yanlış)', 'tr-TR')).toBe('=IF(A1>0,TRUE,FALSE)')
  })
  it('a language whose decimal is a dot (Spanish in Mexico) gets names but keeps the comma separator', () => {
    expect(canonicalizeFormula('=SUMA(A1,2.5)', 'es-MX')).toBe('=SUM(A1,2.5)')
    expect(localizeFormula('=SUM(A1,2.5)', 'es-MX')).toBe('=SUMA(A1,2.5)')
  })
  it('English locales are untouched', () => {
    expect(canonicalizeFormula('=SUMME(A1)', 'en-US')).toBe('=SUMME(A1)')
    expect(localizeFormula('=SUM(A1)', 'en-GB')).toBe('=SUM(A1)')
  })
})

describe('round trip', () => {
  it.each(Object.keys(byLanguage))('%s: every translated function and boolean reads back as the original', (language) => {
    const locale = `${language}-${language.toUpperCase()}`
    for (const english of Object.keys(byLanguage[language])) {
      const formula = english === 'TRUE' || english === 'FALSE' ? `=IF(A1,${english},0)` : `=${english}(A1,2.5)+1.5`
      expect(canonicalizeFormula(localizeFormula(formula, locale), locale), `${locale} ${english}`).toBe(formula)
    }
  })
})

describe('helpers', () => {
  it('translate one name each way', () => {
    expect(localFunctionName('sum', 'de-DE')).toBe('SUMME')
    expect(localFunctionName('XLOOKUP', 'de-DE')).toBe('XLOOKUP')
    expect(englishFunctionName('summe', 'de-DE')).toBe('SUM')
    expect(englishFunctionName('SUM', 'de-DE')).toBe('SUM')
    expect(localFunctionName('SUM', 'en-US')).toBe('SUM')
  })
  it('uses the user locale by default', () => {
    setUserLocale('de-DE')
    expect(localFunctionName('SUM')).toBe('SUMME')
  })
})

describe('loading', () => {
  it('fetches only the table for the locale, and nothing for English', async () => {
    clearFunctionNames()
    await loadFunctionNames('en-US')
    expect(functionNameTable('de-DE')).toBeNull()
    await loadFunctionNames('de-DE')
    expect(functionNameTable('de-DE')?.toLocal.get('SUM')).toBe('SUMME')
    expect(functionNameTable('fr-FR')).toBeNull()
    for (const [language, names] of Object.entries(byLanguage)) registerFunctionNames(language, names)
  })
})