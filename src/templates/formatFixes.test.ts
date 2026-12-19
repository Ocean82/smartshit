import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import type { CellFormat } from '@/types'
import { ALL_TEMPLATE_SPECS, TEMPLATE_SPECS } from './index'

/** Merge a spec's format steps the way applyTemplate applies them (later wins). */
function mergedFormat(tool: string, id: string): Partial<CellFormat> {
  const spec = TEMPLATE_SPECS[tool]
  const out: Partial<CellFormat> = {}
  for (const step of spec.formats) {
    if (step.ids.includes(id)) Object.assign(out, step.format)
  }
  return out
}

describe('review fix pass: wrong number formats', () => {
  it('C1: summary numerics are not date-formatted (no 1900 dates)', () => {
    for (const id of ['B10', 'B11', 'B12', 'B13', 'B14', 'B15', 'B16']) {
      expect(mergedFormat('create_weight_loss_calculator', id).numberFormat, id).not.toBe('date')
    }
    expect(mergedFormat('create_study_schedule', 'B9').numberFormat).not.toBe('date')
    expect(mergedFormat('create_study_schedule', 'B10').numberFormat).not.toBe('date')
    expect(mergedFormat('create_class_schedule', 'B9').numberFormat).not.toBe('date')
  })

  it('C2: literal percents are stored as ratios; durations are counts', () => {
    expect(TEMPLATE_SPECS['create_project_tracker'].cells['G4']?.value).toBe(0.75)
    expect(mergedFormat('create_project_tracker', 'G4').numberFormat).toBe('percent')
    expect(TEMPLATE_SPECS['create_resource_allocation'].cells['C5']?.value).toBe(0.5)
    expect(TEMPLATE_SPECS['create_resource_allocation'].cells['H5']?.formula).toBe('=(1-G5)')
    expect(mergedFormat('create_resource_allocation', 'H5').numberFormat).toBe('percent')
    expect(mergedFormat('create_meeting_agenda', 'D5').numberFormat).toBe('number-int')
    expect(mergedFormat('create_project_timeline', 'E4').numberFormat).toBe('number-int')
  })

  it('I1: ratio columns are percents, not currency', () => {
    expect(mergedFormat('create_customer_churn_calculator', 'F4').numberFormat).toBe('percent')
    expect(mergedFormat('create_email_campaign_metrics', 'E4').numberFormat).toBe('percent')
    expect(mergedFormat('create_email_campaign_metrics', 'G4').numberFormat).toBe('percent')
    expect(mergedFormat('create_assignment_tracker', 'F4').numberFormat).toBe('percent')
    expect(mergedFormat('create_assignment_tracker', 'E4').numberFormat).toBe('number')
  })

  it('I2: count/measure columns are not currency', () => {
    expect(mergedFormat('create_mileage_tracker', 'D4').numberFormat).toBe('number')
    expect(mergedFormat('create_mileage_log', 'D5').numberFormat).toBe('number')
    expect(mergedFormat('create_gpa_calculator', 'B4').numberFormat).toBe('number-int')
    expect(mergedFormat('create_gpa_calculator', 'D4').numberFormat).toBe('number')
    expect(mergedFormat('create_customer_churn_calculator', 'B4').numberFormat).toBe('number-int')
    expect(mergedFormat('create_weight_tracker', 'B4').numberFormat).toBe('number')
    expect(mergedFormat('create_weight_tracker', 'D5').numberFormat).toBe('percent')
  })

  it('I3: calculator input blocks are input-blue with formats, not muted', () => {
    expect(mergedFormat('create_mortgage_calculator', 'B4').numberFormat).toBe('percent')
    expect(mergedFormat('create_mortgage_calculator', 'B4').fontColor).toBe('#1D4ED8')
    expect(mergedFormat('create_mortgage_calculator', 'B3').fontColor).toBe('#1D4ED8')
    expect(mergedFormat('create_break_even_analysis', 'B8').bold).toBe(true)
  })

  it('I4: no ISO-string date cells remain; dates are serials with date format', () => {
    const iso = /^\d{4}-\d{2}-\d{2}$/
    for (const spec of ALL_TEMPLATE_SPECS) {
      for (const [id, cell] of Object.entries(spec.cells)) {
        expect(typeof cell.value === 'string' && iso.test(cell.value), `${spec.tool} ${id}=${String(cell.value)}`).toBe(false)
      }
    }
    expect(typeof TEMPLATE_SPECS['create_bill_pay_calendar'].cells['B4']?.value).toBe('number')
    expect(mergedFormat('create_bill_pay_calendar', 'B4').numberFormat).toBe('date')
    expect(mergedFormat('create_mortgage_calculator', 'B4').fontColor).not.toBe('#64748B')
  })

  it('I5: AP aging buckets match due-date aging and are formulas', () => {
    const cells = TEMPLATE_SPECS['create_accounts_payable_aging'].cells
    expect(cells['G8']?.formula).toBe('=E8') // Cloudhost 27 days past due
    expect(cells['H8']).toBeUndefined()
    expect(cells['H9']?.formula).toBe('=E9') // Perry Papers 41 days
    expect(cells['I9']).toBeUndefined()
    expect(cells['I10']?.formula).toBe('=E10') // TechServe 63 days
    expect(cells['J10']).toBeUndefined()
    expect(cells['F5']?.formula).toBe('=E5')
  })

  it('I6: invoice TOTAL outranks Subtotal', () => {
    const total = mergedFormat('create_invoice', 'E18')
    expect(total.bgColor).toBe('#DBEAFE')
    expect(total.bold).toBe(true)
    expect(mergedFormat('create_invoice', 'E16').bgColor).toBe('#E2E8F0')
  })

  it('I7: mortgage Principal uses PPMT and Interest uses IPMT', () => {
    const cells = TEMPLATE_SPECS['create_mortgage_calculator'].cells
    expect(cells['C12']?.formula).toContain('PPMT')
    expect(cells['D12']?.formula).toContain('IPMT')
  })

  it('M5 (re-graded): llms.txt carries the current template count', () => {
    const llms = fs.readFileSync(path.join(__dirname, '..', '..', 'public', 'llms.txt'), 'utf8')
    expect(llms).toContain('134 templates')
    expect(llms).not.toContain('119 templates')
    expect(llms).not.toContain('119 built-in')
  })
})

describe('follow-ups (2026-12-17): deferred review minors', () => {
  it('M1/M8: no emoji on budget NET BALANCE; quote title case; invoice date text shifted', () => {
    expect(TEMPLATE_SPECS['create_budget_template'].cells['A22']?.value).toBe('NET BALANCE')
    expect(TEMPLATE_SPECS['create_project_quote'].cells['A1']?.value).toBe('Project Quote')
    expect(TEMPLATE_SPECS['create_invoice'].cells['A3']?.value).toBe('Date: 2026-01-15')
  })

  it('M3: quarterly-tax duplicates share the accounting money token', () => {
    const spec = TEMPLATE_SPECS['create_quarterly_tax']
    const moneyFormats = new Set<string>()
    for (const [id, cell] of Object.entries(spec.cells)) {
      if (typeof cell.value === 'number' || cell.formula) {
        const f = mergedFormat('create_quarterly_tax', id).numberFormat
        if (f === 'currency' || f === 'accounting-neg' || f === 'accounting') moneyFormats.add(f)
      }
    }
    expect(moneyFormats).toEqual(new Set(['accounting-neg']))
  })

  it('M4: payroll register has at least 5 employees with totals covering them', () => {
    const cells = TEMPLATE_SPECS['create_payroll_register'].cells
    expect(typeof cells['B8']?.value).toBe('number') // 5th employee gross
    for (const col of ['B', 'C', 'D', 'E', 'F', 'G']) {
      expect(cells[`${col}9`]?.formula, `${col}9`).toContain(`SUM(${col}4:${col}8)`)
    }
  })

  it('M4: trip itinerary has per-day subtotals and a grand total over them', () => {
    const spec = TEMPLATE_SPECS['create_trip_itinerary']
    const subtotalIds: string[] = []
    for (const [id, cell] of Object.entries(spec.cells)) {
      const label = spec.cells[`A${id.replace(/^[A-Z]+/, '')}`]?.value
      if (typeof label === 'string' && /subtotal/i.test(label) && cell.formula?.includes('SUM')) subtotalIds.push(id)
    }
    expect(subtotalIds.length).toBeGreaterThanOrEqual(3)
    const grand = Object.entries(spec.cells).find(([, c]) => typeof c.value === 'string' && /grand total/i.test(c.value))
    expect(grand).toBeDefined()
    const grandFormulaCell = spec.cells[`E${grand![0].replace(/^[A-Z]+/, '')}`]
    for (const id of subtotalIds) expect(grandFormulaCell?.formula).toContain(id)
  })

  it('M7: balance sheet EQUITY is a navy header; text cells carry no number formats', () => {
    expect(mergedFormat('create_balance_sheet', 'A15').bgColor).toBe('#1E3A8A')
    expect(TEMPLATE_SPECS['create_balance_sheet'].cells['C15']?.value).toBe('Amount')
    expect(mergedFormat('create_balance_sheet', 'C9').numberFormat).toBeUndefined()
    const numericText = /^-?[\d,.$%() ]+$/
    for (const spec of ALL_TEMPLATE_SPECS) {
      for (const [id, cell] of Object.entries(spec.cells)) {
        if (typeof cell.value === 'string' && cell.value.trim() && !numericText.test(cell.value.trim())) {
          expect(mergedFormat(spec.tool, id).numberFormat, `${spec.tool} ${id} "${cell.value}"`).toBeUndefined()
        }
      }
    }
  })

  it('M9: calendar banding falls on even week rows (4 and 6, not 5)', () => {
    expect(mergedFormat('create_blank_calendar', 'A4').bgColor).toBe('#F8FAFC')
    expect(mergedFormat('create_blank_calendar', 'A5').bgColor).toBeUndefined()
    expect(mergedFormat('create_blank_calendar', 'A6').bgColor).toBe('#F8FAFC')
  })

  it('M2 (partial): AP aging bucket columns widened to 12', () => {
    const widths = TEMPLATE_SPECS['create_accounts_payable_aging'].columnWidths
    expect(widths).toMatchObject({ G: 12, H: 12, I: 12, J: 12 })
  })

  it('T3: both mileage templates deduct at the same $0.67 rate', () => {
    for (const tool of ['create_mileage_tracker', 'create_mileage_log']) {
      const deductionFormulas = Object.entries(TEMPLATE_SPECS[tool].cells)
        .filter(([, cell]) => typeof cell.formula === 'string' && cell.formula.includes('*0.'))
        .map(([id, cell]) => ({ id, formula: cell.formula as string }))
      expect(deductionFormulas.length, `${tool} should have deduction formulas`).toBeGreaterThan(0)
      for (const { id, formula } of deductionFormulas) {
        expect(formula, `${tool} ${id}`).toContain('*0.67')
        expect(formula, `${tool} ${id}`).not.toContain('0.655')
      }
    }
  })
})
