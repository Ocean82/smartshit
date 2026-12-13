import { describe, expect, it } from 'vitest'
import { parseMessage, type SheetContext } from './parser'
import type { ColumnProfile } from '@/ai/types'

function column(
  name: string,
  letter: string,
  dtype: 'number' | 'text',
  role: ColumnProfile['role'],
  samples: Array<string | number> = [],
): ColumnProfile {
  return {
    name,
    column: letter,
    dtype,
    role,
    nonNullCount: 4,
    nullCount: 0,
    uniqueCount: 4,
    sampleValues: samples,
  }
}

function context(columns: ColumnProfile[]): SheetContext {
  return {
    headerRow: 0,
    lastDataRow: 4,
    lastDataCol: columns.length - 1,
    headers: columns.map((item) => item.name),
    columns,
  }
}

const expenseContext = context([
  column('Category', 'A', 'text', 'category', ['Rent', 'Food']),
  column('Quantity', 'B', 'number', 'quantity', [1, 2]),
  column('Status', 'C', 'text', 'label', ['Paid', 'Overdue']),
  column('Amount', 'D', 'number', 'amount', [1500, 400]),
])

describe('reported agent gap regressions', () => {
  it('prefers short header names over treating them as distant column letters', () => {
    const shortHeaderContext = context([
      column('Item', 'A', 'text', 'category'),
      column('Note', 'B', 'text', 'label'),
      column('Tax', 'C', 'number', 'amount', [10, 20]),
    ])
    expect(parseMessage('sort by Tax', shortHeaderContext).calls[0].params).toMatchObject({ column: 'Tax' })
    expect(parseMessage('sort by column Tax', shortHeaderContext).calls[0].params).toMatchObject({ column: 'Tax' })
    expect(parseMessage('increase 10% to Tax', shortHeaderContext).calls[0].params).toMatchObject({ column: 'C' })
    expect(parseMessage('find the highest Tax', shortHeaderContext).calls[0].params).toMatchObject({ column: 'C' })
    expect(parseMessage('find the highest value in C', shortHeaderContext).calls[0].params).toMatchObject({ column: 'C' })
  })

  it('uses the detected amount role for percentage changes instead of defaulting to B', () => {
    expect(parseMessage('increase 10%', expenseContext).calls[0]).toMatchObject({
      tool: 'modify_column',
      params: { column: 'D', operation: 'multiply', factor: 1.1 },
    })
    expect(parseMessage('decrease 20%', expenseContext).calls[0]).toMatchObject({
      tool: 'modify_column',
      params: { column: 'D', operation: 'multiply', factor: 0.8 },
    })
  })

  it('uses the detected amount role for max/min rather than defaulting to B', () => {
    expect(parseMessage("what's my biggest expense?", expenseContext).calls[0]).toMatchObject({
      tool: 'find_max',
      params: { column: 'D' },
    })
    expect(parseMessage('what is my cheapest expense?', expenseContext).calls[0]).toMatchObject({
      tool: 'find_min',
      params: { column: 'D' },
    })
  })

  it('clarifies when more than one amount column is equally plausible', () => {
    const ambiguous = context([
      column('Budget', 'B', 'number', 'amount'),
      column('Actual', 'C', 'number', 'amount'),
    ])
    const result = parseMessage('find the highest value', ambiguous)
    expect(result.understood).toBe(true)
    expect(result.calls).toHaveLength(0)
    expect(result.explanation).toMatch(/which numeric column/i)
  })

  it('parses comparative highlight phrasing and detected amount targets', () => {
    const allNumeric = parseMessage('highlight anything above $1,000 in red', expenseContext)
    expect(allNumeric.calls[0]).toMatchObject({
      tool: 'format_cells',
      params: {
        condition: { operator: 'gt', value: 1000 },
        bgColor: '#FEE2E2',
      },
    })

    const expenses = parseMessage('highlight expenses under 500', expenseContext)
    expect(expenses.calls[0].params).toMatchObject({
      range: 'D',
      condition: { operator: 'lt', value: 500 },
    })
    // No colour named: soft-red default, aligned with Tier-2's
    // highlight_threshold for the same intent (was yellow #FFF9C4 here).
    expect(expenses.calls[0].params.bgColor).toBe('#FEE2E2')
  })

  it('routes natural count questions to a read-only count tool', () => {
    const result = parseMessage('count how many are overdue', expenseContext)
    expect(result.calls[0]).toMatchObject({
      tool: 'count_rows',
      params: { operator: 'equals', value: 'overdue' },
    })

    expect(parseMessage('how many rows have an overdue status?', expenseContext).calls[0]).toMatchObject({
      tool: 'count_rows',
      params: { column: 'C', operator: 'equals', value: 'overdue' },
    })

    expect(parseMessage('how many rows are over $500?', expenseContext).calls[0]).toMatchObject({
      tool: 'count_rows',
      params: { column: 'D', operator: 'gt', value: 500 },
    })
  })

  it('parses explicit COUNT and conditional formula requests', () => {
    expect(parseMessage('add a COUNT formula for column B').calls[0]).toMatchObject({
      tool: 'apply_formula',
      params: { cell: 'B', formula: '=COUNT' },
    })
    expect(parseMessage('add a COUNT formula in D2 for C2:C20').calls[0]).toMatchObject({
      tool: 'apply_formula',
      params: { cell: 'D2', formula: '=COUNT(C2:C20)' },
    })

    expect(parseMessage('add a COUNTIF formula in D2 to count C2:C20 equal to Overdue').calls[0]).toMatchObject({
      tool: 'apply_formula',
      params: { cell: 'D2', formula: '=COUNTIF(C2:C20,"Overdue")' },
    })

    expect(parseMessage('add a SUMIF formula in E2 to sum B2:B20 where C2:C20 equals Paid').calls[0]).toMatchObject({
      tool: 'apply_formula',
      params: { cell: 'E2', formula: '=SUMIF(C2:C20,"Paid",B2:B20)' },
    })
  })

  it('parses explicit IF and exact-match VLOOKUP formula requests', () => {
    expect(parseMessage('add an IF formula in D2: if C2 is Overdue then Late otherwise OK').calls[0]).toMatchObject({
      tool: 'apply_formula',
      params: { cell: 'D2', formula: '=IF(C2="Overdue","Late","OK")' },
    })

    expect(parseMessage('add a VLOOKUP formula in D2 to look up A2 in Sheet2!A2:C100 return column 3').calls[0]).toMatchObject({
      tool: 'apply_formula',
      params: { cell: 'D2', formula: '=VLOOKUP(A2,Sheet2!A2:C100,3,FALSE)' },
    })
  })

  it('routes supported export formats locally and clarifies a missing format', () => {
    expect(parseMessage('export this as CSV').calls[0]).toMatchObject({
      tool: 'export_data',
      params: { format: 'csv' },
    })
    expect(parseMessage('convert this to Excel').calls[0].params).toMatchObject({ format: 'xlsx' })
    const missing = parseMessage('export my data')
    expect(missing.understood).toBe(true)
    expect(missing.calls).toHaveLength(0)
    expect(missing.explanation).toMatch(/CSV.*Excel.*JSON/i)

    expect(parseMessage('put export in A1').calls[0]).toMatchObject({
      tool: 'set_cell',
      params: { cell: 'A1', value: 'export' },
    })
  })

  it('claims a bare "add a row" for clarification instead of falling through to the LLM', () => {
    // The README advertises "add a row" as instant. With no values, add_row
    // can't run (the handler rejects empty rows), so the parser must claim it
    // and ask what to put in the row rather than silently deferring.
    for (const phrase of ['add a row', 'insert a row', 'add row']) {
      const result = parseMessage(phrase, expenseContext)
      expect(result.understood, `"${phrase}"`).toBe(true)
      expect(result.calls, `"${phrase}"`).toHaveLength(0)
      expect(result.explanation, `"${phrase}"`).toMatch(/what should the new row contain/i)
    }

    // A row with values still parses straight to add_row.
    expect(parseMessage('add a row: Groceries, 400').calls[0]).toMatchObject({
      tool: 'add_row',
      params: { values: ['groceries', 400] },
    })
  })

  it('routes layout phrases to the width/height/auto-fit tools (P1.3)', () => {
    expect(parseMessage('set column C width to 200', expenseContext).calls[0]).toMatchObject({
      tool: 'set_column_width',
      params: { column: 'C', width: 200 },
    })
    expect(parseMessage('make column B wider', expenseContext).calls[0]).toMatchObject({
      tool: 'set_column_width',
      params: { column: 'B', width: 200 },
    })
    expect(parseMessage('set row 2 height to 40', expenseContext).calls[0]).toMatchObject({
      tool: 'set_row_height',
      params: { row: '2', height: 40 },
    })
    expect(parseMessage('auto-fit the rows', expenseContext).calls[0]).toMatchObject({
      tool: 'auto_fit',
    })
  })

  it('routes column-fit phrases to auto_fit with target:columns, leaving the row path unchanged (col-autofit)', () => {
    for (const phrase of [
      'auto-size the columns',
      'fix the column widths',
      'fit the columns',
      'resize columns to fit',
      'auto-fit the columns',
    ]) {
      const call = parseMessage(phrase, expenseContext).calls[0]
      expect(call, phrase).toMatchObject({ tool: 'auto_fit', params: { target: 'columns' } })
    }

    // Row phrases must NOT gain a target (row path byte-for-byte unchanged).
    const rowFit = parseMessage('auto-fit the rows', expenseContext).calls[0]
    expect(rowFit.tool).toBe('auto_fit')
    expect(rowFit.params.target).toBeUndefined()
    const rowResize = parseMessage('resize rows to fit content', expenseContext).calls[0]
    expect(rowResize.tool).toBe('auto_fit')
    expect(rowResize.params.target).toBeUndefined()
  })

  it('routes style-recipe phrases and leaves plain bold/table phrasing intact (P1.4)', () => {
    expect(parseMessage('style the header row', expenseContext).calls[0]).toMatchObject({
      tool: 'style_recipe',
      params: { recipe: 'header' },
    })
    expect(parseMessage('add a total row', expenseContext).calls[0]).toMatchObject({
      tool: 'style_recipe',
      params: { recipe: 'total_row' },
    })
    expect(parseMessage('polish this table', expenseContext).calls[0]).toMatchObject({
      tool: 'style_recipe',
      params: { recipe: 'table_polish' },
    })
    // Plain "bold the headers" stays a simple format_cells bold, not the recipe.
    expect(parseMessage('bold the headers', expenseContext).calls[0]).toMatchObject({
      tool: 'format_cells',
      params: { bold: true },
    })
    // "make it a table" still routes to format_as_table.
    expect(parseMessage('make it a table', expenseContext).calls[0]?.tool).toBe('format_as_table')
  })
})

// ─── Audit fixes (docs/agent-audit-2026-12-13.md) ───────────────────────────

describe('agent audit regressions', () => {
  it('parses multi-letter and long-row cell refs in put/set forms', () => {
    expect(parseMessage('put 500 in AA12', expenseContext).calls[0]).toMatchObject({
      tool: 'set_cell',
      params: { cell: 'AA12', value: '500' },
    })
    expect(parseMessage('AA1234 = 500', expenseContext).calls[0]).toMatchObject({
      tool: 'set_cell',
      params: { cell: 'AA1234' },
    })
  })

  it('renames a header by column name when "column" is explicit', () => {
    expect(parseMessage('rename column Amount to Total', expenseContext).calls[0]).toMatchObject({
      tool: 'rename_header',
      params: { column: 'Amount', newName: 'Total' },
    })
    // Without the word "column", change-to stays find-and-replace.
    expect(parseMessage('change Rent to Housing', expenseContext).calls[0]?.tool).toBe('find_and_replace')
  })

  it('never resolves "average of Amount" to a garbage OF column', () => {
    // No profile columns: clarify instead of writing =AVERAGE into column OF.
    const noProfile: SheetContext = { ...expenseContext, columns: undefined }
    const bare = parseMessage('average of Amount', noProfile)
    expect(bare.calls).toEqual([])
    expect(bare.understood).toBe(true)
    expect(bare.explanation).toMatch(/which column/i)
    // With a profile, the mentioned Amount header still resolves (to D here).
    expect(parseMessage('average of Amount', expenseContext).calls[0]).toMatchObject({
      tool: 'apply_formula',
      params: { cell: 'D', formula: '=AVERAGE' },
    })
    // Plain letter form unchanged.
    expect(parseMessage('average column C', expenseContext).calls[0]?.params).toMatchObject({ cell: 'C' })
  })

  it('parses "remove the row containing X" to match X, never "the"', () => {
    const result = parseMessage('remove the row containing Netflix', expenseContext)
    // Parser works on the lowercased message; row matching is case-insensitive.
    expect(result.calls[0]).toMatchObject({
      tool: 'delete_row',
      params: { match: 'netflix' },
    })
    // Conditional deletes still defer (no unconditional parse).
    expect(parseMessage('remove the row containing Netflix if it is overdue', expenseContext).calls)
      .toEqual([])
  })

  it('honours a named colour for highlight negatives', () => {
    const result = parseMessage('highlight negatives in blue', expenseContext)
    expect(result.calls[0]).toMatchObject({
      tool: 'format_cells',
      params: { condition: { operator: 'negative' }, bgColor: '#DBEAFE' },
    })
    expect(result.explanation).toContain('in blue')
  })

  it('parses positional add-row phrasing into afterRow without polluting values', () => {
    const at = parseMessage('insert a row at row 3 with X, 5', expenseContext)
    expect(at.calls[0]).toMatchObject({
      tool: 'add_row',
      params: { values: ['x', 5], afterRow: 1 },
    })
    const after = parseMessage('add a row after row 3: X, 5', expenseContext)
    expect(after.calls[0]?.params).toMatchObject({ values: ['x', 5], afterRow: 2 })
    // Plain append form is unchanged (no afterRow).
    const plain = parseMessage('add a row: X, 5', expenseContext)
    expect(plain.calls[0]?.params).toEqual({ values: ['x', 5] })
  })
})
