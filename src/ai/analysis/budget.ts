import type { SheetInsights } from '@/ai/sheetInsights'
import type { BudgetAnalysis, SheetProfile, ToolResult } from '@/ai/types'

function formatCurrency(value: number): string {
  const formatted = Math.abs(value).toLocaleString(undefined, { maximumFractionDigits: 2 })
  return value < 0 ? `-$${formatted}` : `$${formatted}`
}

export function analyzeBudget(
  profile: SheetProfile,
  insights: SheetInsights,
): BudgetAnalysis {
  const overspendingCategories = (insights.negativeVariances ?? []).map((v) => ({
    category: v.label,
    amount: Math.abs(v.difference),
  }))

  if (overspendingCategories.length === 0 && insights.topExpenses?.length) {
    for (const expense of insights.topExpenses.slice(0, 3)) {
      overspendingCategories.push({ category: expense.label, amount: expense.amount })
    }
  }

  const monthlyIncome = insights.totalIncome
  const monthlyExpenses = insights.totalExpenses
  let savingsRate: number | undefined
  let recommendation503020: BudgetAnalysis['recommendation503020']
  const assumptions: string[] = []

  if (monthlyIncome && monthlyIncome > 0) {
    // A savings rate against unknown expenses is meaningless (it read 100%
    // when no expense total was detected). Only compute it with both sides;
    // the 50/30/20 guide is income-based, so it stands on income alone.
    if (monthlyExpenses !== undefined) {
      savingsRate = ((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100
    } else {
      assumptions.push('No clear expense total detected; savings rate not calculated.')
    }
    recommendation503020 = {
      needs: monthlyIncome * 0.5,
      wants: monthlyIncome * 0.3,
      savings: monthlyIncome * 0.2,
    }
  } else {
    assumptions.push('No clear income column detected; savings-rate guidance may be conservative.')
  }

  const parts: string[] = []
  if (overspendingCategories.length > 0) {
    parts.push(
      `Top spending areas: ${overspendingCategories.map((c) => `${c.category} (${formatCurrency(c.amount)})`).join(', ')}`,
    )
  }
  if (monthlyExpenses !== undefined) parts.push(`Total expenses: ${formatCurrency(monthlyExpenses)}`)
  if (monthlyIncome !== undefined) parts.push(`Total income: ${formatCurrency(monthlyIncome)}`)
  if (insights.netCashflow !== undefined) {
    parts.push(`Net cashflow: ${formatCurrency(insights.netCashflow)}`)
  }
  if (savingsRate !== undefined) {
    parts.push(`Current savings rate: ${savingsRate.toFixed(1)}%`)
  }
  if (assumptions.length > 0) {
    parts.push(`Assumptions: ${assumptions.join(' ')}`)
  }

  return {
    overspendingCategories,
    savingsRate,
    monthlyIncome,
    monthlyExpenses,
    recommendation503020,
    summary: parts.join('. ') || `Analyzed sheet "${profile.name}" (${profile.detectedPurpose}).`,
  }
}

export function savingsRecommendation(
  monthlyIncome: number,
  insights: SheetInsights,
): ToolResult {
  const expensesKnown = insights.totalExpenses !== undefined
  const expenses = insights.totalExpenses ?? 0
  const leftover = monthlyIncome - expenses
  const targetSavings = monthlyIncome * 0.2
  // Shortfall to the target, including when spending already exceeds income
  // (leftover < 0): cutting only targetSavings then would merely break even.
  const gap = targetSavings - leftover
  const split = {
    needs: monthlyIncome * 0.5,
    wants: monthlyIncome * 0.3,
    savings: monthlyIncome * 0.2,
  }

  const splitLine = `50/30/20 guide: Needs ${formatCurrency(split.needs)}, Wants ${formatCurrency(split.wants)}, Savings ${formatCurrency(split.savings)}.`

  // With no detected expense total, leftover is fiction — do not claim the
  // target is met. State the target and that spending could not be read.
  const message = !expensesKnown
    ? `On ${formatCurrency(monthlyIncome)}/month, aim to save ${formatCurrency(targetSavings)}/month (20%). I could not detect a total expenses figure in this sheet, so I cannot tell how close you are. ${splitLine}`
    : leftover >= targetSavings
      ? `On ${formatCurrency(monthlyIncome)}/month with ${formatCurrency(expenses)} expenses, you have ${formatCurrency(leftover)} left — you're meeting the 20% savings target (${formatCurrency(targetSavings)}). ${splitLine}`
      : `On ${formatCurrency(monthlyIncome)}/month with ${formatCurrency(expenses)} expenses, aim to save ${formatCurrency(targetSavings)}/month (20%). Reduce spending by about ${formatCurrency(gap)}. ${splitLine}`

  return {
    success: true,
    message,
    toolUsed: 'budget',
    suggestions: insights.topExpenses?.slice(0, 3).map((e) => `Review ${e.label}: ${formatCurrency(e.amount)}`) ?? [],
    data: { monthlyIncome, expenses, targetSavings, leftover, recommendation503020: split },
  }
}

export function budgetAnalysisToToolResult(analysis: BudgetAnalysis): ToolResult {
  // Copy before sorting: .sort() mutates, and the caller's analysis object
  // (e.g. held in a test or reused for localAnalysis) must keep its order.
  const topSuggestions = [...analysis.overspendingCategories]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 3)

  return {
    success: true,
    message: analysis.summary,
    data: analysis,
    toolUsed: 'budget',
    suggestions: topSuggestions.map(
      (c) => `Look at ${c.category} — ${formatCurrency(c.amount)}`,
    ),
  }
}
