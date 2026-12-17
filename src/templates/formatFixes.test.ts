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

  it('M5 (re-graded): llms.txt carries the 131 count', () => {
    const llms = fs.readFileSync(path.join(__dirname, '..', '..', 'public', 'llms.txt'), 'utf8')
    expect(llms).toContain('131')
    expect(llms).not.toContain('119 templates')
    expect(llms).not.toContain('119 built-in')
  })
})
