/**
 * Formulas typed in a comma-decimal notation evaluate to the same result as the English ones.
 * Run: npx vitest run --config vitest.integration.config.ts src/engine/formulaLocale.realengine.test.ts
 */
import { describe, it, expect, beforeAll } from 'vitest'
import { initializeWasm } from '@ocean8219/formualizer'
import { SpreadsheetEngine } from './spreadsheet'
import { canonicalizeFormula } from '@/lib/formulaLocale'
import { registerFunctionNames } from '@/lib/functionNames'
import german from '@/data/functionNames/de.json'
import french from '@/data/functionNames/fr.json'
import russian from '@/data/functionNames/ru.json'

beforeAll(async () => {
  await initializeWasm()
  registerFunctionNames('de', german)
  registerFunctionNames('fr', french)
  registerFunctionNames('ru', russian)
})

function evaluate(typed: string, locale: string): string {
  const engine = new SpreadsheetEngine()
  engine.loadWorkbook({
    id: 'w', name: 'w', activeSheetId: 's', createdAt: 0, updatedAt: 0,
    sheets: [{
      id: 's', name: 'Sheet1', columnWidths: {}, rowHeights: {}, charts: [],
      cells: { A1: { value: 10 }, B1: { value: 4 }, C1: { value: null, formula: canonicalizeFormula(typed, locale) } },
    }],
  })
  return engine.getComputedValue('s', 0, 2)
}

describe('formulas in the user notation, evaluated by the engine', () => {
  it.each([
    ['=SUM(A1;2,5)', '12.5'],
    ['=A1*1,5', '15'],
    ['=ROUND(A1/3;2)', '3.33'],
    ['=IF(A1>9,5;"big, really";"small")', 'big, really'],
    ['=SUM(A1,B1)', '14'],
    ['=ROUND(A1*1.25, 1)', '12.5'],
    ['=SUMIF(A1:B1;">5")', '10'],
    ['=TEXT(A1*1,5;"0.00")', '15.00'],
  ])('%s', (typed, expected) => {
    expect(evaluate(typed, 'de-DE')).toBe(expected)
  })
})

describe('formulas with function names in the user language, evaluated by the engine', () => {
  it.each([
    ['de-DE', '=SUMME(A1;2,5)', '12.5'],
    ['de-DE', '=WENN(A1>9;"gross";"klein")', 'gross'],
    ['de-DE', '=RUNDEN(A1/3;2)', '3.33'],
    ['de-DE', '=WENN(UND(A1>5;B1<5);WAHR;FALSCH)', 'true'],
    ['de-DE', '=SUMMEWENN(A1:B1;">5")', '10'],
    ['de-DE', '=MITTELWERT(A1:B1)', '7'],
    ['fr-FR', '=SOMME(A1;B1)', '14'],
    ['fr-FR', '=SI(A1>5;"oui";"non")', 'oui'],
    ['fr-FR', '=ARRONDI(A1/3;1)', '3.3'],
    ['fr-FR', '=MOYENNE(A1:B1)', '7'],
    ['ru-RU', '=СУММ(A1;B1)', '14'],
    ['ru-RU', '=ЕСЛИ(A1>5;ИСТИНА;ЛОЖЬ)', 'true'],
    ['de-DE', '=SUM(A1,B1)', '14'],
  ])('%s %s', (locale, typed, expected) => {
    expect(evaluate(typed, locale)).toBe(expected)
  })
})