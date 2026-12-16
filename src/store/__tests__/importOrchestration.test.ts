import { describe, it, expect, vi } from 'vitest'
import { createEmptyWorkbook } from '@/engine/spreadsheet'
import {
  summarizeImportedSheets,
  applyWorkbookImportEffects,
  type ImportEffectAccess,
} from '../importOrchestration'

function makeAccess(
  wb: ReturnType<typeof createEmptyWorkbook>,
  extras?: Partial<ImportEffectAccess>,
): ImportEffectAccess {
  return {
    workbook: wb,
    activeSheetId: wb.activeSheetId,
    messages: [],
    activePanel: null,
    lastAuditResult: null,
    lastAuditRevision: null,
    auditResultsBySheet: {},
    workbookRevision: 0,
    getActiveSheet: () => wb.sheets[0],
    getComputedValue: () => '',
    showToast: vi.fn(),
    setActivePanel: vi.fn(),
    ...extras,
  }
}

describe('importOrchestration', () => {
  it('summarizeImportedSheets counts rows from cell refs', () => {
    const wb = createEmptyWorkbook('T')
    wb.sheets[0].cells = {
      A1: { value: 'h' },
      A2: { value: 1 },
      A3: { value: 2 },
    }
    expect(summarizeImportedSheets(wb)).toEqual([{ name: wb.sheets[0].name, rows: 3 }])
  })

  it('applyWorkbookImportEffects pushes a chat message', () => {
    const wb = createEmptyWorkbook('Budget')
    wb.sheets[0].cells = { A1: { value: 'x' } }
    const access = makeAccess(wb)
    applyWorkbookImportEffects(
      (fn) => { fn(access) },
      () => access,
      wb,
      { fileName: 'budget.xlsx' },
    )
    expect(access.messages).toHaveLength(1)
    expect(access.messages[0].content).toContain('budget.xlsx')
  })

  it('surfaces import honesty warnings in chat and toast', () => {
    const wb = createEmptyWorkbook('Budget')
    wb.sheets[0].cells = { A1: { value: 'x' } }
    const access = makeAccess(wb)
    applyWorkbookImportEffects(
      (fn) => { fn(access) },
      () => access,
      wb,
      {
        fileName: 'budget.xlsx',
        warnings: ['2 formulas imported with Excel\'s saved values — they will not live-recalculate until you edit them.'],
      },
    )
    expect(access.messages[0].content).toContain('Import honesty')
    expect(access.messages[0].content).toContain('live-recalculate')
    expect(access.showToast).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'warning' }),
    )
  })

  it('shows every import note in the warning toast, not just the first', () => {
    const wb = createEmptyWorkbook('Budget')
    wb.sheets[0].cells = { A1: { value: 'x' } }
    const access = makeAccess(wb)
    applyWorkbookImportEffects(
      (fn) => { fn(access) },
      () => access,
      wb,
      {
        fileName: 'budget.xlsx',
        warnings: ['1 formula is live.', 'Unsupported: Sheet1!B2 (MADEUP).'],
      },
    )
    const toast = (access.showToast as ReturnType<typeof vi.fn>).mock.calls
      .map(([t]) => t.message as string)
      .find((m) => m.includes('Unsupported'))
    expect(toast).toBeDefined()
    expect(toast).toContain('1 formula is live.')
    expect(toast).toContain('Unsupported: Sheet1!B2 (MADEUP).')
  })

  it('stays on the sheet and toasts instead of opening insights', () => {
    vi.useFakeTimers()
    const wb = createEmptyWorkbook('Big')
    const cells: Record<string, { value: number }> = {}
    for (let r = 0; r < 8; r++) cells[`A${r + 1}`] = { value: r }
    wb.sheets[0].cells = cells

    const access = makeAccess(wb)
    applyWorkbookImportEffects(
      (fn) => { fn(access) },
      () => access,
      wb,
      { fileName: 'big.xlsx' },
    )
    expect(access.activePanel).toBeNull()
    expect(access.showToast).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'info',
        action: expect.objectContaining({ label: 'View Insights' }),
      }),
    )
    vi.useRealTimers()
  })

  it('drops a stale delayed audit after a newer import', () => {
    vi.useFakeTimers()
    function makeBig(name: string) {
      const wb = createEmptyWorkbook(name)
      const cells: Record<string, { value: number }> = {}
      for (let r = 0; r < 8; r++) cells[`A${r + 1}`] = { value: r }
      wb.sheets[0].cells = cells
      return wb
    }
    const seen: string[] = []
    const first = makeBig('First')
    const second = makeBig('Second')
    const access1 = makeAccess(first, {
      getActiveSheet: () => {
        seen.push('first')
        return first.sheets[0]
      },
    })
    applyWorkbookImportEffects((fn) => { fn(access1) }, () => access1, first, { fileName: 'a.xlsx' })
    const access2 = makeAccess(second, {
      getActiveSheet: () => {
        seen.push('second')
        return second.sheets[0]
      },
    })
    applyWorkbookImportEffects((fn) => { fn(access2) }, () => access2, second, { fileName: 'b.xlsx' })
    vi.advanceTimersByTime(500)
    expect(seen).toEqual(['second'])
    vi.useRealTimers()
  })

  it('opens the auditor for serious findings without a duplicate toast', () => {
    vi.useFakeTimers()
    vi.stubGlobal('location', { search: '' })
    const wb = createEmptyWorkbook('Broken')
    const cells: Record<string, { value: number | null; formula?: string }> = {}
    for (let r = 0; r < 7; r++) cells[`A${r + 1}`] = { value: r }
    cells.B1 = { value: null, formula: '=A1/0' }
    wb.sheets[0].cells = cells
    const access = makeAccess(wb, { getComputedValue: (row, col) => (row === 0 && col === 1 ? '#DIV/0!' : '') })
    applyWorkbookImportEffects((fn) => { fn(access) }, () => access, wb, { fileName: 'broken.xlsx' })
    vi.advanceTimersByTime(500)
    expect(access.setActivePanel).toHaveBeenCalledWith('auditor')
    const messages = (access.showToast as ReturnType<typeof vi.fn>).mock.calls.map(([t]) => t.message as string)
    expect(messages.some((m) => m.startsWith('Auditor found'))).toBe(false)
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('opens the auditor from ?audit=1 even without serious findings', () => {
    vi.useFakeTimers()
    vi.stubGlobal('location', { search: '?audit=1' })
    const wb = createEmptyWorkbook('Plain')
    const cells: Record<string, { value: number }> = {}
    for (let r = 0; r < 8; r++) cells[`A${r + 1}`] = { value: r }
    wb.sheets[0].cells = cells
    const access = makeAccess(wb)
    applyWorkbookImportEffects(
      (fn) => { fn(access) },
      () => access,
      wb,
      { fileName: 'plain.xlsx' },
    )
    vi.advanceTimersByTime(500)
    expect(access.setActivePanel).toHaveBeenCalledWith('auditor')
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })
})
