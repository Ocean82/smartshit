import { describe, expect, it } from 'vitest'
import { analyzeBudget, budgetAnalysisToToolResult, savingsRecommendation } from './budget'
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
  topExpenses: [
    { label: 'Housing', amount: 1500 },
    { label: 'Food', amount: 450 },
  ],
  totalIncome: 5000,
  totalExpenses: 3800,
  netCashflow: 1200,
}

describe('budget skill', () => {
  it('identifies top spending categories', () => {
    const analysis = analyzeBudget(profile, insights)
    expect(analysis.overspendingCategories.length).toBeGreaterThan(0)
    expect(analysis.summary).toContain('Housing')
  })

  it('recommends savings for monthly income', () => {
    const result = savingsRecommendation(5000, insights)
    expect(result.success).toBe(true)
    expect(result.message).toContain('5,000')
  })

  it('adds assumptions when income is missing', () => {
    const noIncomeInsights: SheetInsights = {
      ...insights,
      totalIncome: undefined,
      netCashflow: undefined,
    }
    const analysis = analyzeBudget(profile, noIncomeInsights)
    expect(analysis.summary).toContain('Assumptions')
  })

  // ─── Audit fixes (docs/analysis-audit-2026-12-13.md) ──────────────────────

  it('does not claim a 100% savings rate when expenses are unknown', () => {
    const analysis = analyzeBudget(profile, { ...insights, totalExpenses: undefined, netCashflow: undefined })
    expect(analysis.savingsRate).toBeUndefined()
    expect(analysis.summary).toContain('No clear expense total detected')
    expect(analysis.summary).not.toContain('100.0%')
    // The income-based 50/30/20 guide still stands on income alone.
    expect(analysis.recommendation503020).toBeDefined()
  })

  it('counts the deficit when spending already exceeds income', () => {
    // $5,000 in, $6,000 out: cutting $1,000 (the old gap) only breaks even.
    // Hitting the 20% target needs expenses down to $4,000 — a $2,000 cut.
    const result = savingsRecommendation(5000, { ...insights, totalExpenses: 6000 })
    expect(result.message).toContain('Reduce spending by about $2,000')
  })

  it('does not claim the savings target is met when expenses are unknown', () => {
    const result = savingsRecommendation(5000, { ...insights, totalExpenses: undefined })
    expect(result.message).toContain('could not detect a total expenses')
    expect(result.message).not.toContain("you're meeting")
  })

  it('formats negative amounts with the sign before the dollar', () => {
    const analysis = analyzeBudget(profile, { ...insights, totalIncome: 1000, totalExpenses: 2500, netCashflow: -1500 })
    expect(analysis.summary).toContain('Net cashflow: -$1,500')
    expect(analysis.summary).not.toContain('$-1,500')
  })

  it('does not mutate the analysis when building suggestions', () => {
    const analysis = analyzeBudget(profile, {
      ...insights,
      negativeVariances: [
        { label: 'Small', difference: -10 },
        { label: 'Big', difference: -500 },
      ],
    })
    budgetAnalysisToToolResult(analysis)
    expect(analysis.overspendingCategories.map((c) => c.category)).toEqual(['Small', 'Big'])
  })
})
