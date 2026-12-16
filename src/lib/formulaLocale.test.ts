import { afterEach, describe, expect, it } from 'vitest'
import { canonicalizeFormula, canonicalizeImportedFormula, localizeFormula } from './formulaLocale'
import { clearFunctionNames, registerFunctionNames } from './functionNames'

const de = 'de-DE'
const us = 'en-US'

describe('canonicalizeFormula (what a user typed, as the stored formula)', () => {
  it('reads the local notation: decimal comma and semicolon separators', () => {
    expect(canonicalizeFormula('=ROUND(A1*1,5; 0)', de)).toBe('=ROUND(A1*1.5, 0)')
    expect(canonicalizeFormula('=SUM(A1;B1;2,25)', de)).toBe('=SUM(A1,B1,2.25)')
    expect(canonicalizeFormula('=A1*1,5', de)).toBe('=A1*1.5')
    expect(canonicalizeFormula('=A1*,5', de)).toBe('=A1*.5')
    expect(canonicalizeFormula('=IF(A1>0,5; 1; 2)', de)).toBe('=IF(A1>0.5, 1, 2)')
  })

  it('still accepts the English notation', () => {
    expect(canonicalizeFormula('=ROUND(A1*1.5, 0)', de)).toBe('=ROUND(A1*1.5, 0)')
    expect(canonicalizeFormula('=SUM(A1,B1)', de)).toBe('=SUM(A1,B1)')
    expect(canonicalizeFormula('=ROUND(3.14159,2)', de)).toBe('=ROUND(3.14159,2)')
    expect(canonicalizeFormula('=IF(A1>0,,1)', de)).toBe('=IF(A1>0,,1)')
    expect(canonicalizeFormula('=SUM(Sheet2!A1,5)', de)).toBe('=SUM(Sheet2!A1,5)')
  })

  it('reads a comma between digits as a decimal, as Excel does there, but not after a reference', () => {
    expect(canonicalizeFormula('=SUM(1,5)', de)).toBe('=SUM(1.5)')
    expect(canonicalizeFormula('=SUM(A1,5)', de)).toBe('=SUM(A1,5)')
    expect(canonicalizeFormula('=SUM($A$1,5)', de)).toBe('=SUM($A$1,5)')
    expect(canonicalizeFormula('=SUM(A1:B2,5)', de)).toBe('=SUM(A1:B2,5)')
  })

  it('leaves quoted text, sheet names and array constants alone', () => {
    expect(canonicalizeFormula('=IF(A1>1,5; "a;b,5"; "x")', de)).toBe('=IF(A1>1.5, "a;b,5", "x")')
    expect(canonicalizeFormula("='Q3, 2024'!A1*1,5", de)).toBe("='Q3, 2024'!A1*1.5")
    expect(canonicalizeFormula('=SUM({1,5;2,5})', de)).toBe('=SUM({1,5;2,5})')
    expect(canonicalizeFormula('="say ""1,5"""&A1;', de)).toBe('="say ""1,5"""&A1,')
  })

  it('changes nothing where the decimal is a dot', () => {
    for (const f of ['=ROUND(A1*1.5,0)', '=SUM(A1;B1)', '=A1*1,5', '=IF(A1>0,,1)']) {
      expect(canonicalizeFormula(f, us)).toBe(f)
    }
  })
})

describe('canonicalizeImportedFormula (a formula read from a file)', () => {
  afterEach(() => clearFunctionNames())

  it('leaves a canonical formula untouched in a comma locale', () => {
    registerFunctionNames('de', { SUM: 'SUMME', MAX: 'MAX' })
    expect(canonicalizeImportedFormula('=SUM(1,5)', de)).toBe('=SUM(1,5)')
    expect(canonicalizeImportedFormula('=MAX(1,5)', de)).toBe('=MAX(1,5)')
  })

  it('canonicalizes a formula with a semicolon separator', () => {
    expect(canonicalizeImportedFormula('=SUM(A1;B1)', us)).toBe('=SUM(A1,B1)')
    registerFunctionNames('de', { SUM: 'SUMME' })
    expect(canonicalizeImportedFormula('=SUMME(A1;2,5)', de)).toBe('=SUM(A1,2.5)')
  })

  it('translates a localized name even without a semicolon', () => {
    registerFunctionNames('de', { SUM: 'SUMME' })
    expect(canonicalizeImportedFormula('=SUMME(A1)', de)).toBe('=SUM(A1)')
  })

  it('ignores a semicolon inside quoted text', () => {
    expect(canonicalizeImportedFormula('="a;b"', de)).toBe('="a;b"')
  })
})

describe('localizeFormula (a stored formula, as the user writes it)', () => {
  it('writes the decimal comma and semicolon separators', () => {
    expect(localizeFormula('=ROUND(A1*1.5,0)', de)).toBe('=ROUND(A1*1,5;0)')
    expect(localizeFormula('=SUM(A1,B1,2.25)', de)).toBe('=SUM(A1;B1;2,25)')
    expect(localizeFormula('=A1*.5', de)).toBe('=A1*,5')
    expect(localizeFormula('=SUM(1.5)', de)).toBe('=SUM(1,5)')
    expect(localizeFormula('=SUM(1,5)', de)).toBe('=SUM(1;5)')
  })

  it('leaves references, quoted text and array constants alone', () => {
    expect(localizeFormula('=SUM($A$1:B2,Sheet2!C3)*1.5', de)).toBe('=SUM($A$1:B2;Sheet2!C3)*1,5')
    expect(localizeFormula('=IF(A1>1.5,"a,b.c",1)', de)).toBe('=IF(A1>1,5;"a,b.c";1)')
    expect(localizeFormula("='Q3, 2024'!A1*1.5", de)).toBe("='Q3, 2024'!A1*1,5")
    expect(localizeFormula('=SUM({1,2;3,4})', de)).toBe('=SUM({1,2;3,4})')
  })

  it('changes nothing where the decimal is a dot', () => {
    expect(localizeFormula('=ROUND(A1*1.5,0)', us)).toBe('=ROUND(A1*1.5,0)')
  })
})

describe('round trip', () => {
  const stored = [
    '=A1*1.5',
    '=ROUND(A1*1.5,0)',
    '=SUM(1,5)',
    '=SUM(1.5)',
    '=SUM(A1,.5)',
    '=IF(A1>0,,1)',
    '=IF(A1>=0.25,"yes, 1.5","no")+B2*3',
    "=SUM('Q3, 2024'!A1:A9,1.25)",
    '=SUMIF(A:A,">1.5",B:B)',
    '=A1^2.5+2E3+1.5E-3',
    '=VLOOKUP(A1,$B$1:$C$9,2,FALSE)',
    '=SUM({1,2;3,4},0.5)',
    '=TEXT(A1,"0.00")&" EUR"',
    '=Sheet2!B2/100',
  ]
  it.each(stored)('%s reads back as the same formula', (formula) => {
    for (const locale of [de, 'fr-FR', 'es-ES', us]) {
      expect(canonicalizeFormula(localizeFormula(formula, locale), locale), locale).toBe(formula)
    }
  })
})
