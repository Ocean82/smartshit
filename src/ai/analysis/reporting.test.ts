import { describe, expect, it } from 'vitest'
import { generateReport } from './reporting'
import type { SheetProfile } from '@/ai/types'
import type { SheetInsights } from '@/ai/sheetInsights'

const profile: SheetProfile = {
  name: 'Budget',
  rowCount: 20,
  colCount: 4,
  columns: [],
  detectedPurpose: 'budget',
  hasHeaders: true,
  hasTotalsRow: true,
}

const insights: SheetInsights = {
  headerRow: 0,
  headers: ['Category', 'Budget', 'Actual'],
  columnStats: [],
  totalIncome: 5000,
  totalExpenses: 3800,
  netCashflow: 1200,
}

describe('generateReport recommendations', () => {
  it('says data looks balanced only with financial evidence', () => {
    const result = generateReport(profile, insights, 'budget.xlsx')
    expect(result.message).toContain('Data looks balanced')
    expect(result.suggestions).toContain('Set a monthly savings target.')
  })

  it('does not tell a generic sheet with no financials that its data looks balanced', () => {
    const generic: SheetInsights = { headerRow: 0, headers: [], columnStats: [] }
    const result = generateReport({ ...profile, detectedPurpose: 'generic' }, generic, 'wb.xlsx')
    expect(result.message).not.toContain('looks balanced')
    expect(result.message).toContain('No income, expense, or budget totals detected')
  })

  it('recommends reviewing unusual values instead of calling the data balanced', () => {
    const withOutliers: SheetInsights = {
      ...insights,
      outliers: [{
        column: 'Amount',
        columnLetter: 'B',
        cellRef: 'B3',
        row: 3,
        value: 9999,
        mean: 100,
        std: 10,
        zScore: 5,
        direction: 'high',
        money: true,
      }],
    }
    const result = generateReport(profile, withOutliers, 'budget.xlsx')
    expect(result.message).toContain('Review the unusual values')
    expect(result.message).not.toContain('looks balanced')
    expect(result.suggestions?.some((s) => s.includes('unusual values'))).toBe(true)
  })

  it('keeps the over-budget and overspend recommendations', () => {
    const over: SheetInsights = {
      ...insights,
      netCashflow: -200,
      negativeVariances: [{ label: 'Food', budget: 400, actual: 600, difference: -200 }],
    }
    const result = generateReport(profile, over, 'budget.xlsx')
    expect(result.message).toContain('over budget')
    expect(result.message).toContain('Spending exceeds income')
  })
})
