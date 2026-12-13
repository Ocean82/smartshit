import { describe, expect, it } from 'vitest'
import { applyCleaningChanges, previewCleaning, runCleaningSkill } from './cleaning'
import type { SheetData } from '@/types'

function sheet(cells: SheetData['cells']): SheetData {
  return {
    id: 'sheet',
    name: 'Data',
    cells,
    columnWidths: {},
    rowHeights: {},
    charts: [],
  }
}

describe('runCleaningSkill safety', () => {
  it('does not offer a no-op Apply action for already-clean data', () => {
    const result = runCleaningSkill(sheet({
      A1: { value: 'Name' },
      A2: { value: 'Alice' },
    }))
    expect(result.actions).toBeUndefined()
    expect(result.message).toMatch(/already clean/i)
  })

  it('keeps even whitespace-only edits preview-first', () => {
    const result = runCleaningSkill(sheet({
      A1: { value: 'Name' },
      A2: { value: ' Alice ' },
    }))
    expect(result.actions).toHaveLength(1)
    expect(result.actions?.[0].tool).toBe('clean_sheet_data')
    expect(result.actions?.[0].params.previewChanges).toEqual([
      { cell: 'A2', oldValue: ' Alice ', newValue: 'Alice' },
    ])
  })

  // ─── Audit fixes (docs/analysis-audit-2026-12-13.md) ──────────────────────

  it('does not flag rows that differ only by formula as duplicates', () => {
    // Formula cells store value:null, so a value-only signature called these
    // duplicates and Apply deleted the second row's distinct formula.
    const preview = previewCleaning(sheet({
      A1: { value: 'Item' }, B1: { value: 'Calc' },
      A2: { value: 'x' }, B2: { value: null, formula: '=SUM(C2:C3)' },
      A3: { value: 'x' }, B3: { value: null, formula: '=SUM(C3:C9)' },
    }))
    expect(preview.duplicateRows).toEqual([])
    // Identical formula rows are still duplicates.
    const identical = previewCleaning(sheet({
      A1: { value: 'Item' }, B1: { value: 'Calc' },
      A2: { value: 'x' }, B2: { value: null, formula: '=SUM(C2:C3)' },
      A3: { value: 'x' }, B3: { value: null, formula: '=SUM(C2:C3)' },
    }))
    expect(identical.duplicateRows).toEqual([2])
  })

  it('does not collide signatures on separator characters in values', () => {
    const preview = previewCleaning(sheet({
      A1: { value: 'h1' }, B1: { value: 'h2' },
      A2: { value: 'a|b' }, B2: { value: 'c' },
      A3: { value: 'a' }, B3: { value: 'b|c' },
    }))
    expect(preview.duplicateRows).toEqual([])
  })

  it('treats case-only differences as different rows, exact duplicates still flagged', () => {
    const preview = previewCleaning(sheet({
      A1: { value: 'Name' },
      A2: { value: 'Alice' },
      A3: { value: 'alice' },
      A4: { value: 'Alice' },
    }))
    expect(preview.duplicateRows).toEqual([3])
  })

  it('emits one change per header cell with the fully normalized value', () => {
    const preview = previewCleaning(sheet({
      A1: { value: '  First   Name ' }, B1: { value: 'Amt' },
      A2: { value: 'Alice' }, B2: { value: 5 },
    }))
    expect(preview.changes).toEqual([
      { cell: 'A1', oldValue: '  First   Name ', newValue: 'First Name' },
    ])
    expect(preview.trimmedCells).toBe(1)
    expect(preview.normalizedHeaders).toHaveLength(1)
  })

  it('never emits cleaning changes for formula cells, and preserves formulas on apply', () => {
    const s = sheet({
      A1: { value: 'Calc' },
      A2: { value: ' =SUM(B2:B3) ', formula: '=SUM(B2:B3)' },
    })
    const preview = previewCleaning(s)
    expect(preview.changes).toEqual([])
    const applied = applyCleaningChanges(s, {
      ...preview,
      changes: [{ cell: 'A2', oldValue: 'x', newValue: 'y' }],
    })
    expect(applied.cellUpdates.A2).toEqual({ value: 'y', formula: '=SUM(B2:B3)' })
  })
})
