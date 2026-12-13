import { describe, expect, it, beforeEach } from 'vitest'
import { CAPABILITIES, capabilityPhrasesHash, getCapability } from '@shared/capabilities.js'
import {
  setCapabilityEmbeddingsForTests,
  resetCapabilityEmbeddingsForTests,
  scoreCapabilities,
  EMBEDDING_DIM,
} from '@/ai/nlp/capabilityEmbeddings'
import { resolveCapabilityParams } from '@/ai/capabilities/resolveParams'
import type { PipelineContext } from '@/ai/pipeline/types'
import type { SheetData } from '@/types'
import type { ColumnProfile } from '@/ai/types'

function unitVec(seed: number): Float32Array {
  const v = new Float32Array(EMBEDDING_DIM)
  v[seed % EMBEDDING_DIM] = 1
  return v
}

function nearVec(seed: number, noise = 0.05): Float32Array {
  const v = unitVec(seed)
  v[(seed + 1) % EMBEDDING_DIM] = noise
  // re-normalize lightly
  let n = 0
  for (let i = 0; i < v.length; i++) n += v[i] * v[i]
  n = Math.sqrt(n)
  for (let i = 0; i < v.length; i++) v[i] /= n
  return v
}

describe('capabilities catalog', () => {
  it('includes the phase-1 soft capabilities', () => {
    const ids = CAPABILITIES.map((c) => c.id)
    expect(ids).toEqual(expect.arrayContaining([
      'bold_headers',
      'sort_column',
      'filter_rows',
      'format_currency',
      'format_as_table',
      'highlight_contains',
      'highlight_numbers',
      'highlight_negatives',
      'totals_by_category',
    ]))
  })

  it('hashes examples deterministically', () => {
    expect(capabilityPhrasesHash()).toBe(capabilityPhrasesHash())
    expect(getCapability('sort_column')?.tool).toBe('sort_sheet')
  })

  it('exposes the §4 styling-catalog entries with the correct kind/tool', () => {
    // Compound style_recipe-backed outcomes are kind:'recipe' (router-inert,
    // resolved via Tier-1). They document the style_recipe target for consumers.
    expect(getCapability('style_header')?.kind).toBe('recipe')
    expect(getCapability('style_header')?.tool).toBe('style_recipe')
    expect(getCapability('add_totals_row')?.kind).toBe('recipe')
    expect(getCapability('add_totals_row')?.tool).toBe('style_recipe')
    expect(getCapability('table_polish')?.kind).toBe('recipe')
    expect(getCapability('table_polish')?.tool).toBe('style_recipe')

    // Single-tool, value-safe percent formatting is kind:'tool' so the router
    // can resolve its paraphrases to format_cells.
    expect(getCapability('format_percent')?.kind).toBe('tool')
    expect(getCapability('format_percent')?.tool).toBe('format_cells')

    // fit_columns is now a REAL resolvable entry: kind:'tool' → auto_fit with a
    // static target:'columns', backed by the column auto-fit mechanism.
    // Value-safe (changes only columnWidths), so the router can resolve it.
    expect(getCapability('fit_columns')?.kind).toBe('tool')
    expect(getCapability('fit_columns')?.tool).toBe('auto_fit')
    expect(getCapability('fit_columns')?.staticParams).toMatchObject({ target: 'columns' })
  })
})

describe('scoreCapabilities', () => {
  beforeEach(() => {
    resetCapabilityEmbeddingsForTests()
  })

  it('picks the nearest capability embedding', () => {
    setCapabilityEmbeddingsForTests([
      { capabilityId: 'sort_column', embedding: unitVec(0), phrases: [] },
      { capabilityId: 'format_as_table', embedding: unitVec(10), phrases: [] },
      { capabilityId: 'bold_headers', embedding: unitVec(20), phrases: [] },
    ])

    const { best, secondScore, topCapabilities } = scoreCapabilities(nearVec(0))
    expect(best?.capabilityId).toBe('sort_column')
    expect(best!.score).toBeGreaterThan(0.9)
    expect(best!.score).toBeGreaterThan(secondScore)
    expect(topCapabilities[0]?.capabilityId).toBe('sort_column')
    expect(topCapabilities.length).toBeGreaterThanOrEqual(2)
  })

  it('returns null best when not bootstrapped', () => {
    expect(scoreCapabilities(unitVec(0)).best).toBeNull()
  })
})

describe('resolveCapabilityParams', () => {
  const sheet = { id: 's1', name: 'Sheet1', cells: { A1: { value: 'Cat' }, B1: { value: 'Amount' } } } as unknown as SheetData
  const ctx = {
    message: '',
    sheet,
    workbook: { sheets: [sheet] },
    selection: null,
    getComputedValue: (r: number, c: number) => (r === 0 ? (c === 0 ? 'Cat' : 'Amount') : ''),
  } as unknown as PipelineContext

  const columns: ColumnProfile[] = [
    {
      name: 'Category',
      column: 'A',
      dtype: 'text',
      role: 'category',
      nonNullCount: 3,
      nullCount: 0,
      uniqueCount: 3,
      sampleValues: ['Food'],
    },
    {
      name: 'Amount',
      column: 'B',
      dtype: 'number',
      role: 'amount',
      nonNullCount: 3,
      nullCount: 0,
      uniqueCount: 3,
      sampleValues: [10],
    },
  ]

  it('resolves sort_column to amount desc', () => {
    const cap = getCapability('sort_column')!
    const result = resolveCapabilityParams(cap, 'put the largest expenses first', ctx, columns)
    expect(result).toMatchObject({
      tool: 'sort_sheet',
      params: { column: 'B', direction: 'desc' },
    })
  })

  it('resolves sort_column ascending from lowest-first phrasing', () => {
    const cap = getCapability('sort_column')!
    const result = resolveCapabilityParams(cap, 'put the smallest amounts first', ctx, columns)
    expect(result).toMatchObject({
      tool: 'sort_sheet',
      params: { column: 'B', direction: 'asc' },
    })
  })

  it('resolves format_as_table with blue theme', () => {
    const cap = getCapability('format_as_table')!
    const result = resolveCapabilityParams(cap, 'format this as a table', ctx, columns)
    expect(result).toMatchObject({
      tool: 'format_as_table',
      params: { theme: 'blue' },
    })
  })

  it('resolves format_percent to format_cells numberFormat percent', () => {
    const cap = getCapability('format_percent')!
    const result = resolveCapabilityParams(cap, 'show these as percentages', ctx, columns)
    expect(result).toMatchObject({
      tool: 'format_cells',
      params: { numberFormat: 'percent' },
    })
  })

  it('resolves highlight_contains from have/has phrasing', () => {
    const cap = getCapability('highlight_contains')!
    const result = resolveCapabilityParams(cap, 'highlight cells that have a 4', ctx, columns)
    expect(result).toMatchObject({
      tool: 'format_cells',
      params: { condition: { operator: 'contains', value: '4' } },
    })
  })

  it('resolves highlight_contains "containing 4" to the literal (regression)', () => {
    const cap = getCapability('highlight_contains')!
    const result = resolveCapabilityParams(cap, 'highlight cells containing 4', ctx, columns)
    expect(result).toMatchObject({
      tool: 'format_cells',
      params: { condition: { operator: 'contains', value: '4' } },
    })
  })

  it('highlight_contains defers "contain numbers red" to a clarification, not a bogus literal', () => {
    const cap = getCapability('highlight_contains')!
    expect(resolveCapabilityParams(cap, 'highlight cells that contain numbers red', ctx, columns))
      .toHaveProperty('clarification')
    expect(resolveCapabilityParams(cap, 'change all cells with numbers to red', ctx, columns))
      .toHaveProperty('clarification')
  })

  it('resolves highlight_numbers to is_number + red default fill', () => {
    const cap = getCapability('highlight_numbers')!
    const result = resolveCapabilityParams(cap, 'highlight numeric values', ctx, columns)
    expect(result).toMatchObject({
      tool: 'format_cells',
      params: { condition: { operator: 'is_number' }, bgColor: '#FEE2E2' },
    })
  })

  it('resolves highlight_numbers "change all cells with numbers to red" to is_number red', () => {
    const cap = getCapability('highlight_numbers')!
    const result = resolveCapabilityParams(cap, 'change all cells with numbers to red', ctx, columns)
    expect(result).toMatchObject({
      tool: 'format_cells',
      params: { condition: { operator: 'is_number' }, bgColor: '#FEE2E2' },
    })
  })

  it('resolves highlight_numbers with an explicit non-default color', () => {
    const cap = getCapability('highlight_numbers')!
    const result = resolveCapabilityParams(cap, 'make numeric cells blue', ctx, columns)
    expect(result).toMatchObject({
      tool: 'format_cells',
      params: { condition: { operator: 'is_number' }, bgColor: '#DBEAFE' },
    })
  })

  it('clarifies sort when no amount column exists', () => {
    const cap = getCapability('sort_column')!
    const result = resolveCapabilityParams(cap, 'put biggest first', ctx, [])
    expect(result).toHaveProperty('clarification')
  })

  // ─── Audit fixes (docs/capabilities-audit-2026-12-13.md) ──────────────────

  it('exposes totals_by_month as a by_month goal capability', () => {
    // GOAL_REGISTRY already had by_month and claimGoal handled it, but the
    // catalog only exposed totals_by_category — paraphrases that missed the
    // GoalRouter regex fell through to the LLM.
    expect(getCapability('totals_by_month')).toMatchObject({
      kind: 'goal',
      goalId: 'by_month',
      paramStrategy: 'goal_by_month',
    })
  })

  it('goal capabilities resolve to a named clarification, not a generic cannot-map', () => {
    // Goals are router-owned (claimGoal intercepts kind:'goal'); a direct
    // resolveCapabilityParams call must say so instead of the old
    // "I understood the request but cannot map it to a tool yet."
    const cap = getCapability('totals_by_month')!
    const result = resolveCapabilityParams(cap, 'totals per month', ctx, columns)
    expect(result).toHaveProperty('clarification', expect.stringContaining('by_month'))
  })

  it('resolves highlight_threshold to a gt condition with a named colour', () => {
    const cap = getCapability('highlight_threshold')!
    const result = resolveCapabilityParams(cap, 'flag expenses above $500 in red', ctx, columns)
    expect(result).toMatchObject({
      tool: 'format_cells',
      params: { condition: { operator: 'gt', value: 500 }, bgColor: '#FEE2E2' },
    })
  })

  it('resolves highlight_threshold under/at-least phrasing', () => {
    const cap = getCapability('highlight_threshold')!
    expect(resolveCapabilityParams(cap, 'mark values under 10', ctx, columns))
      .toMatchObject({ params: { condition: { operator: 'lt', value: 10 } } })
    expect(resolveCapabilityParams(cap, 'highlight amounts of at least 250', ctx, columns))
      .toMatchObject({ params: { condition: { operator: 'gte', value: 250 } } })
    expect(resolveCapabilityParams(cap, 'highlight amounts >= 1,000', ctx, columns))
      .toMatchObject({ params: { condition: { operator: 'gte', value: 1000 } } })
  })

  it('clarifies highlight_threshold when no threshold number is given', () => {
    const cap = getCapability('highlight_threshold')!
    const result = resolveCapabilityParams(cap, 'flag the big expenses', ctx, columns)
    expect(result).toHaveProperty('clarification')
  })

  it('honours a named colour for highlight_contains and highlight_negatives', () => {
    // Both used to ignore the colour word (hardcoded yellow / staticParams red).
    const contains = getCapability('highlight_contains')!
    expect(resolveCapabilityParams(contains, 'highlight cells containing rent in red', ctx, columns))
      .toMatchObject({ params: { condition: { operator: 'contains', value: 'rent' }, bgColor: '#FEE2E2' } })
    const negatives = getCapability('highlight_negatives')!
    expect(resolveCapabilityParams(negatives, 'highlight negatives in blue', ctx, columns))
      .toMatchObject({ params: { condition: { operator: 'negative' }, bgColor: '#DBEAFE' } })
    // No colour named -> previous defaults unchanged.
    expect(resolveCapabilityParams(contains, 'highlight cells containing rent', ctx, columns))
      .toMatchObject({ params: { bgColor: '#FFF9C4' } })
    expect(resolveCapabilityParams(negatives, 'highlight negatives', ctx, columns))
      .toMatchObject({ params: { condition: { operator: 'negative' }, bgColor: '#FEE2E2' } })
  })

  it('falls back to the amount column for format_percent like currency does', () => {
    const cap = getCapability('format_percent')!
    const result = resolveCapabilityParams(cap, 'show these as percentages', ctx, columns)
    expect(result).toMatchObject({
      tool: 'format_cells',
      params: { numberFormat: 'percent', range: 'B' },
    })
  })

  it('sorts the explicitly named column instead of guessing the amount column', () => {
    const cap = getCapability('sort_column')!
    // Alphabetical ask naming the Category header -> column A ascending
    // (previously amount column B descending — the wrong data entirely).
    expect(resolveCapabilityParams(cap, 'arrange alphabetically by Category', ctx, columns))
      .toMatchObject({ tool: 'sort_sheet', params: { column: 'A', direction: 'asc' } })
    expect(resolveCapabilityParams(cap, 'sort by column A', ctx, columns))
      .toMatchObject({ tool: 'sort_sheet', params: { column: 'A' } })
  })

  it('clarifies alphabetical/by-date sorts with no named column', () => {
    const cap = getCapability('sort_column')!
    expect(resolveCapabilityParams(cap, 'arrange alphabetically', ctx, columns))
      .toHaveProperty('clarification')
    expect(resolveCapabilityParams(cap, 'order by date', ctx, columns))
      .toHaveProperty('clarification')
  })

  // ─── Related-component audit (docs/capabilities-audit-2026-12-13.md R1) ───

  it('resolves bare filter predicates and the filter chip label', () => {
    const statusSheet = {
      id: 's1', name: 'Sheet1',
      cells: {
        A1: { value: 'Status' }, B1: { value: 'Amount' },
        A2: { value: 'Paid' }, B2: { value: 10 },
        A3: { value: 'Unpaid' }, B3: { value: 20 },
        A4: { value: 'Paid' }, B4: { value: 30 },
      },
    } as unknown as SheetData
    const statusCtx = {
      message: '',
      sheet: statusSheet,
      workbook: { sheets: [statusSheet] },
      selection: null,
      getComputedValue: (r: number, c: number) => {
        const ref = `${r},${c}`
        const byRef: Record<string, string> = {
          '0,0': 'Status', '0,1': 'Amount',
          '1,0': 'Paid', '1,1': '10',
          '2,0': 'Unpaid', '2,1': '20',
          '3,0': 'Paid', '3,1': '30',
        }
        return byRef[ref] ?? ''
      },
    } as unknown as PipelineContext
    const statusColumns: ColumnProfile[] = [
      { name: 'Status', column: 'A', dtype: 'text', role: 'label', nonNullCount: 3, nullCount: 0, uniqueCount: 2, sampleValues: ['Paid'] },
      { name: 'Amount', column: 'B', dtype: 'number', role: 'amount', nonNullCount: 3, nullCount: 0, uniqueCount: 3, sampleValues: [10] },
    ]
    const cap = getCapability('filter_rows')!
    // Bare predicate — the natural reply to the clarification question,
    // which used to re-clarify in a loop.
    expect(resolveCapabilityParams(cap, 'Status is Paid', statusCtx, statusColumns))
      .toMatchObject({ tool: 'filter', params: { column: 'Status', condition: 'equals', value: 'Paid' } })
    expect(resolveCapabilityParams(cap, 'Amount > 15', statusCtx, statusColumns))
      .toMatchObject({ tool: 'filter', params: { column: 'Amount', condition: 'gt', value: '15' } })
    // Chip label (examples[0]) resolves by locating the value in the data.
    expect(resolveCapabilityParams(cap, 'Show only Paid', statusCtx, statusColumns))
      .toMatchObject({ tool: 'filter', params: { column: 'A', condition: 'equals', value: 'Paid' } })
    // A bare value found in no column still clarifies.
    expect(resolveCapabilityParams(cap, 'Show only Missing', statusCtx, statusColumns))
      .toHaveProperty('clarification')
  })
})
