import type { SheetInsights } from '@/ai/sheetInsights'
import type { SheetProfile } from '@/ai/types'
import { formatInsights, formatProfile } from '@/ai/responseBuilder'
import type { ToolResult } from '@/ai/types'

export function generateReport(
  profile: SheetProfile,
  insights: SheetInsights,
  workbookName: string,
): ToolResult {
  const sections = [
    `# ${workbookName} — Summary Report`,
    `**Sheet:** ${profile.name}`,
    `**Detected purpose:** ${profile.detectedPurpose}`,
    `**Dimensions:** ${profile.rowCount} rows x ${profile.colCount} columns`,
    '',
    formatProfile(profile),
    '',
    formatInsights(insights),
    '',
    '## Recommendations',
  ]

  const suggestions: string[] = []
  if (insights.negativeVariances?.length) {
    suggestions.push('Review categories that are over budget.')
    sections.push('- Review categories that are over budget.')
  }
  if (insights.netCashflow !== undefined && insights.netCashflow < 0) {
    suggestions.push('Spending exceeds income — identify top 3 expenses to reduce.')
    sections.push('- Spending exceeds income — identify top 3 expenses to reduce.')
  }
  if (insights.outliers?.length) {
    suggestions.push('Review the unusual values listed above — check for typos or missing decimals.')
    sections.push('- Review the unusual values listed above — check for typos or missing decimals.')
  }
  if (suggestions.length === 0) {
    // "Balanced" needs evidence: a generic sheet with no detected income,
    // expense, or budget totals must not be told its data looks balanced.
    const hasFinancialEvidence = insights.netCashflow !== undefined
      || insights.totalIncome !== undefined
      || insights.totalExpenses !== undefined
      || insights.topExpenses?.length
    if (hasFinancialEvidence) {
      sections.push('- Data looks balanced. Consider setting a monthly savings target.')
      suggestions.push('Set a monthly savings target.')
    } else {
      sections.push('- No income, expense, or budget totals detected — add those columns if you want a balance check.')
      suggestions.push('Add income and expense totals so I can check your balance.')
    }
  }

  return {
    success: true,
    message: sections.join('\n'),
    suggestions,
    toolUsed: 'reporting',
  }
}
