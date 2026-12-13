/**
 * Resolve tool/goal params for a scored capability using sheet context + NL helpers.
 */

import type { CapabilityDef } from '@shared/capabilities.js'
import { extractCellContainsValue, CONTAINS_STOP_WORDS } from '@shared/formatContains'
import { COLOR_WORD_RE, HIGHLIGHT_BG_HEX } from '@shared/colorMaps'
import { parseFilterPhrase, parseNumberFormatPhrase } from '@shared/spreadsheetPhrases'
import type { ColumnProfile } from '@/ai/types'
import type { PipelineContext } from '@/ai/pipeline/types'
import { findHeaderRow } from '@/lib/sheetSort'
import { letterToCol } from '@/lib/cellRef'
import { cellToRef } from '@/engine/spreadsheet'

export interface ResolvedCapabilityCall {
  tool: string
  params: Record<string, unknown>
  description: string
  clarification?: string
}

function amountColumn(columns: ColumnProfile[] | undefined): string | undefined {
  const amounts = (columns ?? []).filter((c) => c.role === 'amount' && c.nonNullCount > 0)
  if (amounts.length === 1) return amounts[0].column
  if (amounts.length > 1) {
    const expense = amounts.find((c) => /expense|amount|cost|price|spent/i.test(c.name))
    if (expense) return expense.column
  }
  // Fallback: the one numeric column that is not an identifier (SKU, employee ID).
  const numeric = (columns ?? []).filter((c) => c.dtype === 'number' && c.role !== 'id' && c.nonNullCount > 0)
  if (numeric.length === 1) return numeric[0].column
  return undefined
}

/**
 * The unique column whose data cells contain `value` exactly (trimmed,
 * case-insensitive), or undefined when zero or several columns match.
 * Used for bare-value filters ("show only Paid") so the column is found
 * from the data instead of guessed. Header row is excluded.
 */
function findColumnContainingExactValue(
  context: PipelineContext,
  columns: ColumnProfile[] | undefined,
  value: string,
): string | undefined {
  const wanted = value.trim().toLowerCase()
  if (!wanted) return undefined
  const headerRow = findHeaderRow(context.sheet)
  const matches = new Set<string>()
  for (const col of columns ?? []) {
    if (col.nonNullCount <= 0) continue
    const colIdx = letterToCol(col.column)
    for (const cellId of Object.keys(context.sheet.cells)) {
      const ref = cellToRef(cellId)
      if (ref.col !== colIdx || ref.row <= headerRow) continue
      if (context.getComputedValue(ref.row, ref.col).trim().toLowerCase() === wanted) {
        matches.add(col.column)
        break
      }
    }
    if (matches.size > 1) return undefined
  }
  return matches.size === 1 ? [...matches][0] : undefined
}

function describeColumns(columns: ColumnProfile[] | undefined): string {
  const list = (columns ?? [])
    .filter((c) => c.nonNullCount > 0)
    .slice(0, 5)
    .map((c) => `${c.name} (${c.column})`)
  return list.length ? ` Available columns: ${list.join(', ')}.` : ''
}

/** Background fill for a highlight: the caller's colour word if named, else the default. */
function highlightBg(message: string, fallback: string): string {
  const colorWord = message.toLowerCase().match(COLOR_WORD_RE)?.[1]
  return (colorWord && HIGHLIGHT_BG_HEX[colorWord]) || fallback
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Column the user actually named — "column B" or a header name in the
 * message. An explicit mention beats the amount-column heuristic: without it,
 * "arrange alphabetically" resolved to sorting the amount column descending.
 */
function explicitSortColumn(
  message: string,
  columns: ColumnProfile[] | undefined,
): string | undefined {
  const letter = message.match(/\bcolumn\s+([a-z]{1,3})\b/i)?.[1]?.toUpperCase()
  if (letter) {
    const byLetter = (columns ?? []).find((c) => c.column.toUpperCase() === letter)
    if (byLetter) return byLetter.column
  }
  const lower = message.toLowerCase()
  let best: { column: string; index: number } | undefined
  for (const col of columns ?? []) {
    if (col.nonNullCount <= 0) continue
    const name = col.name.trim().toLowerCase()
    if (name.length < 2) continue
    const index = lower.search(new RegExp(`\\b${escapeRegex(name)}\\b`, 'i'))
    if (index >= 0 && (!best || index < best.index)) best = { column: col.column, index }
  }
  return best?.column
}

/** Alphabetical / by-name / by-date phrasing — these sort a text or date column, not amounts. */
function isTextOrDateSort(message: string): boolean {
  return /\b(?:alphabet\w*|by\s+name|by\s+date)\b/i.test(message)
    || /\ba\s*[-–]?\s*to\s*[-–]?\s*z\b/i.test(message)
}

/** Infer ascending vs descending from soft NL; default desc for amount sorts. */
export function inferSortDirection(message: string): 'asc' | 'desc' {
  const text = message.toLowerCase()
  const wantsAsc = /\b(?:asc(?:ending)?|lowest|smallest|a\s*[- ]?\s*to\s*[- ]?\s*z|from\s+(?:low|small)\s+to\s+(?:high|large))\b/.test(text)
  const wantsDesc = /\b(?:desc(?:ending)?|highest|biggest|largest|z\s*[- ]?\s*to\s*[- ]?\s*a|from\s+(?:high|large)\s+to\s+(?:low|small))\b/.test(text)

  if (wantsAsc && !wantsDesc) return 'asc'
  if (wantsDesc && !wantsAsc) return 'desc'
  if (/\basc(?:ending)?\b/.test(text)) return 'asc'
  if (/\bdesc(?:ending)?\b/.test(text)) return 'desc'
  return 'desc'
}

/**
 * Build an executable tool call (or clarification) for a capability.
 * Goal capabilities return clarification to let GoalRouter / caller handle — or
 * we return a synthetic tool path. For goals, the semantic router executes via executeGoal.
 */
export function resolveCapabilityParams(
  capability: CapabilityDef,
  message: string,
  context: PipelineContext,
  columns?: ColumnProfile[],
): ResolvedCapabilityCall | { clarification: string } {
  // Goal capabilities are router-owned: semanticCapabilityRouter intercepts
  // kind:'goal' (claimGoal -> matchGoal/executeGoal) before ever calling this
  // resolver. A direct call reaching here must not fall through to the
  // generic "cannot map it to a tool yet" wording — say which goal it is.
  if (capability.kind === 'goal') {
    return {
      clarification: `That request (${capability.goalId ?? capability.id}) runs through the goal flow, not a single tool — please ask for it directly and I will use the matching columns.`,
    }
  }

  const strategy = capability.paramStrategy ?? 'none'

  switch (strategy) {
    case 'header_row_bold': {
      const headerRow = findHeaderRow(context.sheet) + 1
      return {
        tool: 'format_cells',
        params: { range: `A${headerRow}:Z${headerRow}`, bold: true },
        description: 'Bold headers',
      }
    }

    case 'amount_column_sort': {
      // An explicitly named column wins. Alphabetical/by-name/by-date asks
      // with no named column must clarify — guessing the amount column
      // descending (the old behaviour) silently sorted the wrong data.
      const explicit = explicitSortColumn(message, columns)
      if (!explicit && isTextOrDateSort(message)) {
        return {
          clarification: `Which column should I sort alphabetically?${describeColumns(columns)}`,
        }
      }
      const column = explicit ?? amountColumn(columns)
      if (!column) {
        return {
          clarification: `Which column should I sort by?${describeColumns(columns)}`,
        }
      }
      // Alphabetical / by-name / by-date sorts read low-to-high unless the
      // user said otherwise (inferSortDirection defaults to desc for amounts).
      const direction = explicit && isTextOrDateSort(message)
        && !/\b(?:desc(?:ending)?|reverse|z\s*[-–]?\s*to\s*[-–]?\s*a)\b/i.test(message)
        ? 'asc'
        : inferSortDirection(message)
      return {
        tool: 'sort_sheet',
        params: { column, direction },
        description: `Sort by ${column} ${direction === 'asc' ? 'ascending' : 'descending'}`,
      }
    }

    case 'currency_selection': {
      const parsed = parseNumberFormatPhrase(message)
      const params: Record<string, unknown> = {
        numberFormat: parsed?.numberFormat ?? 'currency',
        ...(capability.staticParams ?? {}),
      }
      if (parsed?.range) params.range = parsed.range
      else {
        const col = amountColumn(columns)
        if (col) params.range = col
      }
      return {
        tool: 'format_cells',
        params,
        description: params.range
          ? `Format ${params.range} as currency`
          : 'Format selection as currency',
      }
    }

    case 'percent_selection': {
      const parsed = parseNumberFormatPhrase(message)
      const params: Record<string, unknown> = {
        numberFormat: parsed?.numberFormat ?? 'percent',
        ...(capability.staticParams ?? {}),
      }
      if (parsed?.range) params.range = parsed.range
      else {
        // Mirror currency_selection: no explicit range -> the amount column,
        // rather than silently depending on whatever happens to be selected.
        const col = amountColumn(columns)
        if (col) params.range = col
      }
      return {
        tool: 'format_cells',
        params,
        description: params.range
          ? `Format ${params.range} as percent`
          : 'Format selection as percent',
      }
    }

    case 'contains_value': {
      // Primary extractor is quote-aware: it already keeps an explicitly quoted
      // stop word (e.g. `containing "red"`) and rejects an unquoted one, so trust
      // its result directly. The STOP guard only applies to the looser fallback
      // regex below (which does not lowercase and is not quote-aware), so a bare
      // 'contains numbers' still defers to highlight_numbers.
      const primary = extractCellContainsValue(message)
      let value = primary
      if (value == null) {
        const fallback = message.match(/\b(?:contain(?:ing|s)?|have|has|with)\s+(?:a\s+|an\s+|the\s+)?["']?([\w.$-]+)["']?/i)?.[1]
        value = fallback && !CONTAINS_STOP_WORDS.has(fallback.toLowerCase()) ? fallback : null
      }
      if (!value) {
        return { clarification: 'Which value should I highlight cells for?' }
      }
      return {
        tool: 'format_cells',
        params: {
          condition: { operator: 'contains', value },
          // Honour a named colour ("containing rent in red"); yellow otherwise.
          bgColor: highlightBg(message, '#FFF9C4'),
        },
        description: `Highlight cells containing ${value}`,
      }
    }

    case 'numeric_format': {
      const colorWord = message.toLowerCase().match(COLOR_WORD_RE)?.[1]
      // Background fill, matching every other highlight path. Default red (#FEE2E2).
      const bgColor = (colorWord && HIGHLIGHT_BG_HEX[colorWord]) || HIGHLIGHT_BG_HEX.red
      return {
        tool: 'format_cells',
        params: { condition: { operator: 'is_number' }, bgColor },
        description: colorWord ? `Highlight numeric cells ${colorWord}` : 'Highlight numeric cells',
      }
    }

    case 'filter_predicate': {
      // Fallbacks, in order, for phrasings parseFilterPhrase rejects:
      // 1. Bare predicate ("Status is Paid", "Amount > 15") — the natural
      //    reply to this case's own clarification below, which used to
      //    re-enter here, fail again, and clarify in a loop. Lend the
      //    shared parser the verb it requires instead of duplicating it.
      // 2. Bare value ("show only Paid", also the filter_rows chip label
      //    from examples[0]): locate the unique column containing that
      //    exact value in the data.
      let parsed = parseFilterPhrase(message)
      if (!parsed) {
        const bare = message
          .replace(/^\s*(?:please\s+)?(?:filter|show\s+only|only\s+show|hide\s+everything|just\s+show)\s+/i, '')
          .trim()
        parsed = parseFilterPhrase(`filter where ${bare}`)
      }
      if (!parsed) {
        const bareValue = message.match(/^\s*(?:please\s+)?(?:show\s+only|only\s+show|just\s+show)\s+(.+?)\s*$/i)?.[1]
          ?.replace(/^["']|["']$/g, '').trim()
        if (bareValue) {
          const column = findColumnContainingExactValue(context, columns, bareValue)
          if (column) parsed = { column, condition: 'equals', value: bareValue }
        }
      }
      if (!parsed) {
        return {
          clarification: `What column and condition should I filter on?${describeColumns(columns)}`,
        }
      }
      return {
        tool: 'filter',
        params: {
          column: parsed.column,
          condition: parsed.condition,
          value: parsed.value,
        },
        description: `Filter ${parsed.column} ${parsed.condition} ${parsed.value}`,
      }
    }

    case 'threshold_highlight': {
      // "flag expenses above $500", "highlight anything under 10 in red".
      // format_cells already supports gt/gte/lt/lte conditions; without a
      // threshold number there is nothing safe to resolve, so clarify.
      const lower = message.toLowerCase()
      // Symbols (>=, >) need no word boundary; word forms keep theirs.
      const operator: 'gt' | 'gte' | 'lt' | 'lte' | null =
        /\b(?:at least|no less than)\b/.test(lower) || lower.includes('>=') ? 'gte'
        : /\b(?:at most|no more than)\b/.test(lower) || lower.includes('<=') ? 'lte'
        : /\b(?:over|above|more than|greater than|exceeds?|exceeding|bigger than|higher than)\b/.test(lower) || lower.includes('>') ? 'gt'
        : /\b(?:under|below|less than|fewer than)\b/.test(lower) || lower.includes('<') ? 'lt'
        : null
      const rawValue = message.match(/\$\s*(\d[\d,]*(?:\.\d+)?)|(\d[\d,]*(?:\.\d+)?)/)?.slice(1).find(Boolean)
      const value = rawValue != null ? Number(rawValue.replace(/,/g, '')) : NaN
      if (!operator || !Number.isFinite(value)) {
        return {
          clarification: `Highlight amounts over or under what value?${describeColumns(columns)}`,
        }
      }
      const word = { gt: 'over', gte: 'at least', lt: 'under', lte: 'at most' }[operator]
      return {
        tool: 'format_cells',
        params: {
          condition: { operator, value },
          bgColor: highlightBg(message, HIGHLIGHT_BG_HEX.red),
        },
        description: `Highlight amounts ${word} ${value}`,
      }
    }

    case 'negatives':
      return {
        tool: 'format_cells',
        params: {
          // staticParams first: the catalog carries the same condition/red
          // default, and spreading it last used to override a colour the
          // user actually named ("highlight negatives in blue" stayed red).
          ...(capability.staticParams ?? {}),
          condition: { operator: 'negative' },
          bgColor: highlightBg(message, HIGHLIGHT_BG_HEX.red),
        },
        description: 'Highlight negatives',
      }

    case 'none':
    default: {
      if (!capability.tool) {
        return { clarification: 'I understood the request but cannot map it to a tool yet.' }
      }
      return {
        tool: capability.tool,
        params: { ...(capability.staticParams ?? {}) },
        description: capability.description,
      }
    }
  }
}
