/**
 * Pattern-based intent parser — extracts tool calls from natural language.
 * No LLM needed. Handles 80%+ of common spreadsheet operations instantly.
 */

import { FONT_COLOR_HEX, HIGHLIGHT_BG_HEX } from '../../shared/colorMaps'
import { extractCellContainsValue } from '../../shared/formatContains'
import {
  isMultiSortPhrase,
  parseFilterPhrase,
  parseFormatAsTablePhrase,
  parseLayoutPhrase,
  parseMultiSortPhrase,
  parseNumberFormatPhrase,
  parseProfessionalizePhrase,
  parseStyleRecipePhrase,
} from '../../shared/spreadsheetPhrases'
import type { ColumnProfile, SheetProfile } from '@/ai/types'
import type { SheetData } from '@/types'
import { buildMakeoverPlan } from '@/lib/sheetMakeover'
import { parseAdvancedFormula, parseWeightedAverage } from './formulaPatterns'
import { colToLetter, letterToCol, tryCellToRef } from '@/lib/cellRef'
import { escapeRegex } from '@/lib/formulaParse'
import { isNonCommandRequest } from '../../shared/requestSafety'
import { getToolDefinition } from '../../shared/toolRegistry'

export interface ParsedToolCall {
  tool: string
  params: Record<string, unknown>
  description: string
}

export interface ParseResult {
  calls: ParsedToolCall[]
  understood: boolean
  explanation?: string  // Friendly message to show the user
}

const COLOR_WORD_RE = /\b(red|blue|green|yellow|orange|purple|pink|black|white|gray|grey)\b/

/** Sort-direction words that must never be mistaken for a column reference. */
const DIRECTION_WORDS = new Set([
  'asc', 'ascending', 'desc', 'descending', 'highest', 'lowest', 'a-z', 'z-a', 'up', 'down',
])

/**
 * Phrases that follow "delete"/"remove" but refer to an operation rather than
 * to row content. Without this guard "remove formatting" deletes a data row.
 */
const NON_ROW_DELETE_TARGETS = [
  'format', 'formatting', 'duplicate', 'duplicates', 'blank', 'empty',
  'column', 'columns', 'sheet', 'tab', 'chart', 'filter', 'filters',
  'note', 'notes', 'comment', 'comments', 'validation', 'everything', 'all',
  'border', 'borders', 'background', 'color', 'colors', 'style', 'styles',
  'highlight', 'highlights', 'conditional', 'rule', 'rules',
]

/**
 * Patterns that indicate a question/hypothetical rather than a command.
 * When detected, mutations should not fire — let the LLM handle the response.
 *
 * Anchored at the start of the message. Covers direct ("can i delete…") and
 * subjective/deferential ("do you think…", "would you…", "could you…")
 * framings. Trailing-`?` interrogatives that don't start with one of these
 * stems are caught separately by the destructive-veto in parseMessage().
 */
const QUESTION_PREFIXES_RE = /^(?:can\s+(?:i|you|we)|should\s+(?:i|we|the)|would\s+(?:it|you)|could\s+(?:i|you|we)|do\s+you(?:\s+(?:think|recommend|suggest))?|how\s+(?:do|can|should)\s+(?:i|we)|is\s+(?:it|there)|what\s+(?:if|happens))\b/i

/**
 * Tools that mutate or reorder the sheet in bulk, or irreversibly enough that
 * firing them from a question phrasing is a surprise. If the raw message is
 * phrased as a question (ends with `?`, or opens with an interrogative stem), a
 * parse resolving to one of these is vetoed and handed to the LLM instead.
 * Read-only tools are intentionally excluded.
 *
 * Bulk-formatting tools are included even though they are undoable: restyling a
 * whole detected range in reply to "should I…?" is exactly the false positive
 * the veto exists to prevent. Targeted tools are intentionally excluded — the
 * polite-framing path treats "can you highlight X" as a real command.
 */
const DESTRUCTIVE_TOOLS = new Set([
  'delete_row', 'clear_sheet', 'modify_column', 'sort_sheet', 'multi_sort', 'find_and_replace',
  'format_as_table', 'style_recipe', 'execute_macro',
])

/**
 * Connectors that indicate a compound, multi-clause request. When present, the
 * single-clause regexes below would only half-parse the first clause (e.g.
 * "sort by date and then bold the header" → a garbage column name). Detecting
 * them lets parseMessage() defer to the macro-planner stage, which segments the
 * clauses and parses each independently.
 */
const COMPOUND_CONNECTOR_RE = /\b(?:and\s+then|,\s*then\b|;\s*|after\s+that|\band\s+also\b)/i

/**
 * A request for judgment on top of a lookup ("what's my biggest expense and
 * should I worry about it?"). A read-only tool answers only the lookup half, so
 * these defer to the LLM, which gets the same data as context.
 */
// Phrases only, never bare adjectives: cell values like "Normal" or "Concern" must not defer a lookup.
const JUDGMENT_CLAUSE_RE = /\b(?:should\s+(?:i|we)|worr(?:y|ied)\s+about|am\s+i\s+concerned|why|too\s+(?:much|high|low|many)|is\s+(?:that|this|it)\s+(?:ok|okay|bad|good|normal|reasonable|realistic|a\s+problem)|what\s+does\s+(?:that|this|it)\s+mean|how\s+(?:bad|good|concerned))\b/i

/**
 * Pronouns and vague references that should never be used as row match targets.
 * "delete that one" or "remove it" are too ambiguous for immediate mutation.
 */
const VAGUE_MATCH_RE = /^(?:that\s+one|this\s+one|it|that|this|them|those|these|one|the|a|an)$/i

const NON_ROW_DELETE_RE = NON_ROW_DELETE_TARGETS.map(
  (word) => new RegExp(`\\b${word}\\b`),
)

function isNonRowDeleteTarget(text: string): boolean {
  const t = text.toLowerCase()
  return NON_ROW_DELETE_RE.some((re) => re.test(t))
}


function columnMentioned(message: string, column: ColumnProfile): boolean {
  const lower = message.toLowerCase()
  const header = column.name.trim().toLowerCase()
  if (header && new RegExp(`\\b${escapeRegex(header)}\\b`, 'i').test(lower)) return true
  return new RegExp(`\\bcolumn\\s+${escapeRegex(column.column)}\\b`, 'i').test(message)
}

/**
 * Resolve a natural-language column without silently picking an arbitrary
 * spreadsheet position. Detected amount roles are preferred for financial
 * superlatives; a sole numeric column is a safe final fallback.
 */
function resolveSmartColumn(
  message: string,
  sheetContext?: SheetContext,
  options?: { preferAmount?: boolean; allowNumericFallback?: boolean },
): string | undefined {
  const columns = sheetContext?.columns ?? []
  const mentioned = columns.filter((column) => columnMentioned(message, column))
  if (mentioned.length === 1) return mentioned[0].column

  const explicitColumn = message.match(/\bcolumn\s+([a-z]{1,3})\b/i)?.[1]
  if (explicitColumn && !DIRECTION_WORDS.has(explicitColumn.toLowerCase())) {
    return explicitColumn.toUpperCase()
  }

  const bareColumn = message.match(/\b(?:in|from|of)\s+([a-z]{1,3})\s*[?.!]*$/i)?.[1]
  if (bareColumn && !DIRECTION_WORDS.has(bareColumn.toLowerCase())) {
    const index = letterToCol(bareColumn)
    if (!sheetContext || index <= sheetContext.lastDataCol) return bareColumn.toUpperCase()
  }

  if (options?.preferAmount) {
    const amountColumns = columns.filter((column) => column.role === 'amount' && column.nonNullCount > 0)
    if (amountColumns.length === 1) return amountColumns[0].column

    // If several columns have amount-like roles (for example Budget + Actual),
    // only choose when the wording clearly singles one out.
    if (amountColumns.length > 1) {
      const lower = message.toLowerCase()
      const scored = amountColumns.map((column) => {
        const header = column.name.toLowerCase()
        let score = 0
        if (/expense|expensive/.test(lower) && /expense|amount|cost|price|spent/.test(header)) score += 3
        if (/actual/.test(lower) && /actual/.test(header)) score += 4
        if (/budget|planned/.test(lower) && /budget|plan/.test(header)) score += 4
        if (/revenue|income/.test(lower) && /revenue|income/.test(header)) score += 4
        if (/amount/.test(header)) score += 1
        return { column, score }
      }).sort((a, b) => b.score - a.score)
      if (scored[0].score > 0 && scored[0].score > (scored[1]?.score ?? -1)) {
        return scored[0].column.column
      }
    }
  }

  const numericColumns = columns.filter((column) => column.dtype === 'number' && column.nonNullCount > 0)
  if (options?.allowNumericFallback !== false && numericColumns.length === 1) return numericColumns[0].column
  return undefined
}

function describeColumnChoices(sheetContext?: SheetContext): string {
  const columns = (sheetContext?.columns ?? [])
    .filter((column) => column.nonNullCount > 0)
    .slice(0, 5)
    .map((column) => `${column.name} (${column.column})`)
  if (columns.length === 0) return ''
  return ` Available columns: ${columns.join(', ')}.`
}

/**
 * Parse a user message into zero or more tool calls.
 * Returns { understood: false } if no patterns match (should fallback to LLM).
 *
 * This is a thin safety wrapper around parseMessageInternal():
 *  1. Negated / explanatory / hypothetical / quoted utterances are not
 *     commands. "do not set A1 to 100", "explain how to set A1 to 100" and
 *     `say "set A1 to 100"` all contain the same command fragments but must
 *     never mutate — they are handed to the LLM instead.
 *  2. Compound multi-clause requests are deferred to the macro-planner stage
 *     so each clause is parsed independently instead of half-matched here.
 *  3. Polite question prefixes ("can you…") are stripped; clear non-destructive
 *     commands (e.g. highlight/format) still execute, while destructive tools
 *     remain deferred to the LLM.
 *  4. Trailing-`?` messages that resolve to a destructive tool are vetoed.
 *  5. Read-only lookups that also ask for judgment are deferred to the LLM.
 */
export function parseMessage(message: string, sheetContext?: SheetContext): ParseResult {
  // ─── Non-command guard ────────────────────────────────────────────────────
  // The regexes below match fragments, so an utterance that merely *mentions*
  // an imperative would otherwise fire it. This is the first gate; the routing
  // pipeline applies the same policy before any mutating stage runs.
  if (isNonCommandRequest(message)) {
    return { calls: [], understood: false }
  }

  // ─── Compound-request guard ─────────────────────────────────────────────────
  // "sort by date and then bold the header" must not be half-parsed into a
  // single sort with a garbage column. Defer to the macro-planner, which
  // segments clauses and parses each one via this same function.
  // Exception: multi-column sorts ("sort by Category then Amount") are one intent.
  if (COMPOUND_CONNECTOR_RE.test(message) && !isMultiSortPhrase(message)) {
    return { calls: [], understood: false }
  }

  const trimmed = message.trim()
  const lowerTrimmed = trimmed.toLowerCase()
  const hasQuestionPrefix = QUESTION_PREFIXES_RE.test(lowerTrimmed)

  // Polite framings ("can you highlight…") are often real commands. Strip the
  // interrogative stem and parse the remainder. Destructive tools still defer
  // to the LLM so "can you delete…" never auto-mutates.
  let messageToParse = message
  if (hasQuestionPrefix) {
    messageToParse = trimmed
      .replace(QUESTION_PREFIXES_RE, '')
      .replace(/^[\s,]+/, '')
      .replace(/\?+\s*$/, '')
      .trim()
    if (!messageToParse) return { calls: [], understood: false }
  }

  const result = parseMessageInternal(messageToParse, sheetContext)

  // Covers clarification-only parses (no calls) too: "which column?" answers neither half.
  if (
    result.understood
    && result.calls.every((call) => getToolDefinition(call.tool)?.category === 'read')
    && JUDGMENT_CLAUSE_RE.test(message)
  ) {
    return { calls: [], understood: false }
  }

  if (hasQuestionPrefix) {
    if (!result.understood || result.calls.length === 0) {
      return { calls: [], understood: false }
    }
    if (result.calls.some((call) => DESTRUCTIVE_TOOLS.has(call.tool))) {
      return { calls: [], understood: false }
    }
    return result
  }

  // ─── Destructive-question veto ──────────────────────────────────────────────
  // A trailing `?` signals a question/hypothetical. If the parse resolved to a
  // destructive mutation, don't act on it — let the LLM clarify. This catches
  // interrogatives the prefix guard misses (e.g. "…remove the SUM?").
  if (/\?\s*$/.test(trimmed) && result.understood && result.calls.some((call) => DESTRUCTIVE_TOOLS.has(call.tool))) {
    return { calls: [], understood: false }
  }

  return result
}

function parseMessageInternal(message: string, sheetContext?: SheetContext): ParseResult {
  const lower = message.toLowerCase().trim()
  const calls: ParsedToolCall[] = []

  // ─── Professionalize / value-safe makeover (BEFORE the narrow recipes) ───────
  // A general "make this look professional" out-ranks format-as-table and the
  // style recipes so it claims whole-sheet polish; the specific phrases they own
  // are excluded inside parseProfessionalizePhrase, so they still defer here and
  // match below. The plan comes ONLY from buildMakeoverPlan (FEAT-001 guarantees
  // allowlist-only, zero data-writing steps), so execute_macro never carries a
  // style_recipe or any data-writing tool. The totals row stays a SEPARATE,
  // opt-in, data-writing follow-up surfaced in the explanation — never part of
  // this macro. Needs the full sheet/profile/value accessor (live pipeline
  // path); without them we defer to the LLM rather than guess.
  if (
    parseProfessionalizePhrase(message)
    && sheetContext?.sheet
    && sheetContext.profile
    && sheetContext.getComputedValue
  ) {
    const plan = buildMakeoverPlan(sheetContext.sheet, sheetContext.profile, sheetContext.getComputedValue)
    if (plan.steps.length > 0) {
      calls.push({
        tool: 'execute_macro',
        params: { steps: plan.steps },
        description: 'Professionalize sheet',
      })
      return {
        calls,
        understood: true,
        explanation: `${plan.summary} Want a totals row? Say "add a totals row" — that writes SUM formulas and is applied only after you confirm.`,
      }
    }
  }

  // ─── Format as table ────────────────────────────────────────────────────────
  const tablePhrase = parseFormatAsTablePhrase(message)
  if (tablePhrase) {
    calls.push({
      tool: 'format_as_table',
      params: { theme: tablePhrase.theme },
      description: `Format as table (${tablePhrase.theme})`,
    })
    return { calls, understood: true, explanation: `Formatting the data range as a ${tablePhrase.theme} table.` }
  }

  // ─── Style recipes (header / total_row / table_polish) ───────────────────────
  const recipePhrase = parseStyleRecipePhrase(message)
  if (recipePhrase) {
    const label = recipePhrase.recipe === 'header' ? 'header row'
      : recipePhrase.recipe === 'total_row' ? 'total row'
      : 'table polish'
    calls.push({
      tool: 'style_recipe',
      params: { recipe: recipePhrase.recipe },
      description: `Apply ${label} styling`,
    })
    return { calls, understood: true, explanation: `Applying the ${label} styling recipe.` }
  }

  // ─── Layout (column width / row height / auto-fit) ───────────────────────────
  const layoutPhrase = parseLayoutPhrase(message)
  if (layoutPhrase) {
    if (layoutPhrase.kind === 'width') {
      calls.push({
        tool: 'set_column_width',
        params: { column: layoutPhrase.column, width: layoutPhrase.width },
        description: `Set column ${layoutPhrase.column} width to ${layoutPhrase.width}px`,
      })
      return { calls, understood: true, explanation: `Setting column ${layoutPhrase.column} width to ${layoutPhrase.width}px.` }
    }
    if (layoutPhrase.kind === 'height') {
      calls.push({
        tool: 'set_row_height',
        params: { row: layoutPhrase.row, height: layoutPhrase.height },
        description: `Set row ${layoutPhrase.row} height to ${layoutPhrase.height}px`,
      })
      return { calls, understood: true, explanation: `Setting row ${layoutPhrase.row} height to ${layoutPhrase.height}px.` }
    }
    // autofit
    if (layoutPhrase.axis === 'columns') {
      const params: Record<string, unknown> = { target: 'columns' }
      if (layoutPhrase.column) params.column = layoutPhrase.column
      calls.push({
        tool: 'auto_fit',
        params,
        description: layoutPhrase.column ? `Auto-fit columns ${layoutPhrase.column} to content` : 'Auto-fit column widths to content',
      })
      return { calls, understood: true, explanation: 'Auto-fitting column widths to content.' }
    }
    const params: Record<string, unknown> = {}
    if (layoutPhrase.row) params.row = layoutPhrase.row
    calls.push({
      tool: 'auto_fit',
      params,
      description: layoutPhrase.row ? `Auto-fit rows ${layoutPhrase.row}` : 'Auto-fit rows to content',
    })
    return { calls, understood: true, explanation: 'Auto-fitting row heights to content.' }
  }

  // ─── Number format (currency / percent / date) ──────────────────────────────
  const numberFormatPhrase = parseNumberFormatPhrase(message)
  if (numberFormatPhrase) {
    const range = numberFormatPhrase.range
      ? (sheetContext?.headers?.find((h) => h.toLowerCase() === numberFormatPhrase.range!.toLowerCase())
        ?? numberFormatPhrase.range)
      : undefined
    const params: Record<string, unknown> = { numberFormat: numberFormatPhrase.numberFormat }
    if (range) params.range = range
    calls.push({
      tool: 'format_cells',
      params,
      description: range
        ? `Format ${range} as ${numberFormatPhrase.numberFormat}`
        : `Format as ${numberFormatPhrase.numberFormat}`,
    })
    return {
      calls,
      understood: true,
      explanation: range
        ? `Formatting ${range} as ${numberFormatPhrase.numberFormat}.`
        : `Formatting the selection as ${numberFormatPhrase.numberFormat}.`,
    }
  }

  // ─── Filter rows ────────────────────────────────────────────────────────────
  const filterPhrase = parseFilterPhrase(message)
  if (filterPhrase) {
    const column = sheetContext?.headers?.find((h) => h.toLowerCase() === filterPhrase.column.toLowerCase())
      ?? filterPhrase.column
    calls.push({
      tool: 'filter',
      params: {
        column,
        condition: filterPhrase.condition,
        value: filterPhrase.value,
      },
      description: `Filter ${column} ${filterPhrase.condition} ${filterPhrase.value}`,
    })
    return {
      calls,
      understood: true,
      explanation: `Filtering rows where ${column} ${filterPhrase.condition} ${filterPhrase.value}.`,
    }
  }

  // ─── Multi-column sort ──────────────────────────────────────────────────────
  const multiSortPhrase = parseMultiSortPhrase(message)
  if (multiSortPhrase) {
    const rules = multiSortPhrase.rules.map((rule) => {
      const column = sheetContext?.headers?.find((h) => h.toLowerCase() === rule.column.toLowerCase())
        ?? rule.column
      return { column, direction: rule.direction }
    })
    calls.push({
      tool: 'multi_sort',
      params: { rules },
      description: `Sort by ${rules.map((r) => r.column).join(' then ')}`,
    })
    return {
      calls,
      understood: true,
      explanation: `Sorting by ${rules.map((r) => `${r.column} (${r.direction})`).join(', then ')}.`,
    }
  }

  // ─── Multi-step compound requests ───────────────────────────────────────────
  // "clear and build a budget" → clear_sheet + create_budget_template
  if ((lower.includes('clear') || lower.includes('reset') || lower.includes('start over')) && 
      (lower.includes('build') || lower.includes('create') || lower.includes('make') || lower.includes('new budget'))) {
    calls.push({ tool: 'clear_sheet', params: {}, description: 'Clear current sheet' })
    if (lower.includes('budget') || lower.includes('expense')) {
      calls.push({ tool: 'create_budget_template', params: {}, description: 'Create monthly budget template' })
    } else if (lower.includes('sales') || lower.includes('revenue')) {
      calls.push({ tool: 'create_sales_tracker', params: {}, description: 'Create sales tracker' })
    } else if (lower.includes('invoice')) {
      calls.push({ tool: 'create_invoice', params: {}, description: 'Create invoice template' })
    }
    if (calls.length > 1) {
      return { calls, understood: true, explanation: 'I\'ll clear the sheet and build a fresh template for you.' }
    }
  }

  // ─── Weighted average → templated execute_script (confident match only) ─────
  // The single deterministic computed-range route. "weighted average of C
  // weighted by D in F1" has three keyword-anchored operands and no free-form
  // expression, so it extracts cleanly; on a confident match this emits a
  // templated execute_script (the same num/den loop the LLM route and the #67
  // characterization test exercise). On ANY extraction miss or guardrail
  // failure it falls through / defers so the putIn pronoun guard and the LLM
  // still handle the ambiguous remainder. Placed before parseAdvancedFormula
  // and the generic putIn matcher so it wins over a bare-pronoun set_cell.
  const wavg = parseWeightedAverage(message)
  if (wavg) {
    const resolveColumn = (token: string): number | null => {
      if (/^[A-Za-z]{1,3}$/.test(token)) return letterToCol(token)
      const idx = sheetContext?.headers?.findIndex(
        (header) => header.trim().toLowerCase() === token.trim().toLowerCase(),
      )
      return idx !== undefined && idx >= 0 ? idx : null
    }

    const valueIndex = resolveColumn(wavg.valueToken)
    const weightIndex = resolveColumn(wavg.weightToken)
    const targetRef = tryCellToRef(wavg.targetCell)

    // (b) both columns + the target cell must resolve.
    if (valueIndex !== null && weightIndex !== null && targetRef) {
      const targetIndex = targetRef.col
      const dtypeOf = (index: number): string | undefined =>
        sheetContext?.columns?.find((column) => column.column === colToLetter(index))?.dtype

      // (c) Source columns must be within the data extent. The TARGET is a
      // destination — it is expected to live outside the data (e.g. F1), so it
      // is NOT bounds-checked here (findings §6 guardrail 3 bounds the source
      // columns only).
      const outOfBounds = sheetContext
        ? valueIndex > sheetContext.lastDataCol
          || weightIndex > sheetContext.lastDataCol
        : false
      // (d) numeric dtype required only when profiles are present.
      const nonNumeric = sheetContext?.columns
        ? dtypeOf(valueIndex) !== 'number' || dtypeOf(weightIndex) !== 'number'
        : false
      // (e) target cell must not sit inside either source column.
      const selfOverwrite = targetIndex === valueIndex || targetIndex === weightIndex
      // (f) value and weight columns must differ.
      const sameColumn = valueIndex === weightIndex

      if (!(outOfBounds || nonNumeric || selfOverwrite || sameColumn)) {
        const valueLetter = colToLetter(valueIndex)
        const weightLetter = colToLetter(weightIndex)
        // Data rows: first = headerRow + 2 (1-indexed), last = lastDataRow + 1.
        // A trailing overshoot row of nulls is a no-op (0*0 and den += 0), so
        // the result matches the #67 Scenario-1 weighted average exactly.
        const firstRow = (sheetContext?.headerRow ?? 0) + 2
        const lastRow = sheetContext ? sheetContext.lastDataRow + 1 : 100000
        const valueStart = `${valueLetter}${firstRow}`
        const valueEnd = `${valueLetter}${lastRow}`
        const weightStart = `${weightLetter}${firstRow}`
        const weightEnd = `${weightLetter}${lastRow}`
        const target = wavg.targetCell
        const code = [
          `const vals = getRange("${valueStart}", "${valueEnd}");`,
          `const wts = getRange("${weightStart}", "${weightEnd}");`,
          `let num = 0, den = 0;`,
          `for (let i = 0; i < vals.length; i++) {`,
          `  const v = Number(vals[i][0]);`,
          `  const w = Number(wts[i][0]);`,
          `  if (!isNaN(v) && !isNaN(w)) { num += v * w; den += w; }`,
          `}`,
          `setCell("${target}", den === 0 ? 0 : num / den);`,
        ].join('\n')
        const description = `Weighted average of ${valueLetter} by ${weightLetter} into ${target}`
        calls.push({ tool: 'execute_script', params: { code }, description })
        return {
          calls,
          understood: true,
          explanation: `Computing the weighted average of column ${valueLetter} by column ${weightLetter} into ${target}.`,
        }
      }
    }
    // Any miss falls through to the branches below (and ultimately the LLM).
  }

  // ─── Advanced formulas (explicit destination + operands required) ───────────
  // This must run before the generic "put X in Y" matcher, which would
  // otherwise write the words "a COUNTIF formula" into the destination cell.
  const advancedFormula = parseAdvancedFormula(message)
  if (advancedFormula) {
    calls.push({
      tool: 'apply_formula',
      params: { cell: advancedFormula.cell, formula: advancedFormula.formula },
      description: advancedFormula.description,
    })
    return { calls, understood: true, explanation: advancedFormula.explanation }
  }

  // ─── Set cell: "put X in Y" / "set Y to X" ─────────────────────────────────
  const putIn = lower.match(/(?:put|set|write|enter)\s+(.+?)\s+(?:in|into|to|at)\s+([a-z]{1,3}\d{1,7})/i)
  if (putIn) {
    const value = putIn[1].replace(/^["']|["']$/g, '').trim()
    const cell = putIn[2].toUpperCase()
    // A pronoun value ("put it in F1") paired with a computed/aggregate phrase
    // elsewhere in the sentence means the real payload is a computation the
    // regex dropped (e.g. "weighted average of C weighted by D"). Emitting
    // set_cell with the literal "it" would be garbage — defer so the LLM emits
    // execute_script. Non-pronoun values ("put 100 in A1", "put =SUM(A1:A2) in
    // C1") are untouched; both the pronoun AND an aggregate phrase are required.
    if (
      /^(?:it|that|this|them|the\s+result|the\s+answer|the\s+value)$/i.test(value)
      && /\b(?:weighted\s+average|weighted\s+by|average\s+of|sum\s+of|mean\s+of|median|std(?:ev)?|variance|ratio\s+of|percent(?:age)?\s+of|correlat|normali[sz]e|aggregate|compute|calculate)\b/i.test(lower)
    ) {
      return { calls: [], understood: false }
    }
    const numVal = parseFloat(value.replace(/[$,]/g, ''))
    const finalVal = !isNaN(numVal) && !/[a-z]/i.test(value.replace(/[$,.\d\s]/g, '')) ? String(numVal) : value
    calls.push({ tool: 'set_cell', params: { cell, value: finalVal }, description: `Set ${cell} to ${value}` })
    return { calls, understood: true, explanation: `Setting ${cell} to "${value}".` }
  }

  // "set A1 to 500" / "change B2 to hello" — cell first, value second.
  // (The `putIn` pattern above only covers "put <value> in <cell>".)
  const setCellTo = message.match(/(?:set|change|update)\s+(?:cell\s+)?([a-z]{1,3}\d{1,7})\s+to\s+(.+)/i)
  if (setCellTo) {
    const cell = setCellTo[1].toUpperCase()
    const value = setCellTo[2].replace(/^["']|["']$/g, '').trim()
    calls.push({ tool: 'set_cell', params: { cell, value }, description: `Set ${cell} to ${value}` })
    return { calls, understood: true, explanation: `Setting ${cell} to "${value}".` }
  }

  // "A1 = 500" or "B3 = =SUM(B1:B2)"
  const cellEquals = lower.match(/^([a-z]{1,3}\d{1,7})\s*=\s*(.+)$/i)
  if (cellEquals) {
    const cell = cellEquals[1].toUpperCase()
    const value = cellEquals[2].trim()
    calls.push({ tool: 'set_cell', params: { cell, value }, description: `Set ${cell} to ${value}` })
    return { calls, understood: true, explanation: `Setting ${cell} to "${value}".` }
  }

  // ─── Export (uses the same browser exporters as File > Save as) ─────────────
  if (/\b(?:export|download|save\s+(?:this|it|the\s+(?:sheet|workbook))?\s*as|convert\s+(?:this|it|the\s+(?:sheet|workbook))?\s*to)\b/i.test(message)) {
    const format = /\bcsv\b/i.test(message) ? 'csv'
      : /\b(?:xlsx|excel)\b/i.test(message) ? 'xlsx'
      : /\bjson\b/i.test(message) ? 'json'
      : undefined
    if (!format) {
      return {
        calls: [],
        understood: true,
        explanation: 'Which format should I export: CSV, Excel (.xlsx), or JSON?',
      }
    }
    calls.push({
      tool: 'export_data',
      params: { format },
      description: `Export as ${format.toUpperCase()}`,
    })
    return { calls, understood: true, explanation: `Exporting ${format === 'xlsx' ? 'an Excel workbook' : `as ${format.toUpperCase()}`}.` }
  }

  // ─── Add row: "add [items]" ─────────────────────────────────────────────────
  // Trailing values are optional so the bare "add a row" (the README's own
  // example) is claimed here for a clarification rather than falling silently
  // through to the LLM. add_row itself needs at least one value, so we ask.
  const addRow = lower.match(/(?:add|insert|new)\s+(?:a\s+)?(?:row|entry|line|item)\b\s*:?\s*(.*)/i)
  if (addRow && !lower.includes('column')) {
    // Strip naming verbs so "add a row called Total" doesn't write the literal
    // words "called total" into the first cell. What follows the verb is the
    // intended label, not a directive.
    const namingVerb = /^(?:called|named|labell?ed|titled|with\s+(?:the\s+)?(?:label|name|title))\s+/i
    const raw = (addRow[1] ?? '').trim()
    const hadNamingVerb = namingVerb.test(raw)
    let capture = raw.replace(namingVerb, '').trim()

    // Positional phrasing: "insert a row at row 3 with X, 5" / "add a row
    // after row 3: X, 5". Without this the phrase became the first cell's
    // literal label and the row was appended at the end. afterRow is the
    // handler's 0-indexed "insert after this row": at-row N (1-based sheet
    // row) → afterRow N-2; after-row N → afterRow N-1. Row 1 insertion has
    // no valid afterRow (>= 0), so it is left unstripped and defers to the
    // plain append path rather than guessing.
    let afterRow: number | undefined
    const afterPositional = capture.match(/^after\s+row\s+(\d+)\b\s*(?:with\s+|[:,]\s*)?/i)
    const atPositional = capture.match(/^(?:at|in|on)\s+row\s+(\d+)\b\s*(?:with\s+|[:,]\s*)?/i)
    if (afterPositional) {
      afterRow = parseInt(afterPositional[1]) - 1
      capture = capture.slice(afterPositional[0].length).trim()
    } else if (atPositional && parseInt(atPositional[1]) >= 2) {
      afterRow = parseInt(atPositional[1]) - 2
      capture = capture.slice(atPositional[0].length).trim()
    }

    const parts = capture.split(/[,;]/).map(s => s.trim()).filter(Boolean)

    // No values given ("add a row") — ask what to put in it rather than emit an
    // empty add_row, which the handler rejects.
    if (parts.length === 0) {
      return {
        calls: [],
        understood: true,
        explanation: 'What should the new row contain? For example: "add a row: Groceries, 400, 2026-01-01".',
      }
    }

    // A single naming-verb value ("row called Total") is a label with no cell
    // data. Rather than guess column placement, confirm with the user.
    const looksLikeValues = parts.length > 1 || /[:]|\d/.test(capture)
    if (hadNamingVerb && !looksLikeValues) {
      return {
        calls: [],
        understood: true,
        explanation: `What values should the new row contain? For example: "${capture}, 100, 2026-01-01".`,
      }
    }

    if (parts.length > 0) {
      const values = parts.map(p => {
        const n = parseFloat(p.replace(/[$,]/g, ''))
        return !isNaN(n) && p.match(/^\$?[\d,.]+$/) ? n : p
      })
      calls.push({
        tool: 'add_row',
        params: afterRow !== undefined ? { values, afterRow } : { values },
        description: `Add row: ${parts.join(', ')}`,
      })
      return {
        calls,
        understood: true,
        explanation: afterRow !== undefined
          ? `Inserting a new row (after sheet row ${afterRow + 1}) with: ${parts.join(', ')}.`
          : `Adding a new row with: ${parts.join(', ')}.`,
      }
    }
  }

  // "add Groceries $400" (without "row" keyword)
  const addImplicit = lower.match(/^add\s+([a-z][\w\s]+?)[,\s]+\$?([\d,.]+)/i)
  if (addImplicit && !lower.includes('column') && !lower.includes('%')) {
    const label = addImplicit[1].trim()
    const amount = parseFloat(addImplicit[2].replace(/,/g, ''))
    calls.push({ tool: 'add_row', params: { values: [label, amount] }, description: `Add: ${label}, $${amount}` })
    return { calls, understood: true, explanation: `Adding "${label}" with amount $${amount}.` }
  }

  // ─── Delete row ─────────────────────────────────────────────────────────────
  const deleteRowNum = lower.match(/(?:delete|remove)\s+row\s+(\d+)/i)
  if (deleteRowNum) {
    // A trailing condition ("delete row 3 if it is empty") changes the meaning
    // entirely — an unconditional delete would be wrong. The regex can't
    // evaluate the predicate, so defer to the LLM rather than silently drop it.
    if (/\b(?:if|when|unless|only\s+if|provided|in\s+case)\b/i.test(lower)) {
      return { calls: [], understood: false }
    }
    const row = parseInt(deleteRowNum[1])
    calls.push({ tool: 'delete_row', params: { row }, description: `Delete row ${row}` })
    return { calls, understood: true, explanation: `Deleting row ${row}.` }
  }

  // "remove the row containing Netflix" — must be claimed BEFORE the generic
  // patterns below: the optional "the" in deleteRowMatch backtracked so the
  // capture became the word "the" itself, i.e. "delete the row containing
  // 'the'" (a wrong-row deletion target). Anchor the containing-form first.
  const deleteRowContaining = lower.match(/(?:delete|remove)\s+(?:the\s+)?(?:row|entry|line)\s+containing\s+(.+?)\s*$/i)
  if (deleteRowContaining && !/\b(?:if|when|unless|only\s+if|provided|in\s+case)\b/i.test(lower)) {
    const match = deleteRowContaining[1].trim().replace(/^["']|["']$/g, '').replace(/[.?]+$/, '').trim()
    if (match && !VAGUE_MATCH_RE.test(match)) {
      calls.push({ tool: 'delete_row', params: { match }, description: `Delete row containing "${match}"` })
      return { calls, understood: true, explanation: `Removing the row containing "${match}".` }
    }
  }

  const deleteRowMatch = lower.match(/(?:delete|remove)\s+(?:the\s+)?(.+?)\s+(?:row|entry|line)\b/i)
  if (deleteRowMatch && !isNonRowDeleteTarget(deleteRowMatch[1]) && !VAGUE_MATCH_RE.test(deleteRowMatch[1].trim())) {
    const match = deleteRowMatch[1].trim()
    calls.push({ tool: 'delete_row', params: { match }, description: `Delete row containing "${match}"` })
    return { calls, understood: true, explanation: `Removing the row containing "${match}".` }
  }

  // "remove Netflix" (without "row" keyword). Guarded so that operational
  // phrases like "remove formatting" or "remove duplicates" fall through to the
  // LLM instead of deleting an unrelated data row.
  const removeSimple = lower.match(/(?:delete|remove)\s+(?:the\s+)?([a-z][\w\s]{2,})/i)
  if (
    removeSimple
    && !isNonRowDeleteTarget(lower)
    && !VAGUE_MATCH_RE.test(removeSimple[1].trim())
    // "row containing …" leftovers (e.g. with trailing clauses) must defer,
    // not delete rows matching the literal phrase "row containing …".
    && !/^row\s+containing\b/i.test(removeSimple[1].trim())
  ) {
    const match = removeSimple[1].trim()
    if (!['all', 'everything', 'data'].includes(match)) {
      calls.push({ tool: 'delete_row', params: { match }, description: `Delete row: ${match}` })
      return { calls, understood: true, explanation: `Removing the row containing "${match}".` }
    }
  }

  // ─── Rename header ──────────────────────────────────────────────────────────
  // Named-column form ("rename column Amount to Total"). Requires the word
  // "column" so it cannot steal find-and-replace ("change Rent to Housing");
  // rename_header resolves header names via requireColumn.
  const renameColumnNamed = message.match(/(?:rename|change)\s+column\s+(.+?)\s+(?:to|header to|heading to)\s+(.+)/i)
  if (renameColumnNamed) {
    const column = renameColumnNamed[1].replace(/^["']|["']$/g, '').trim()
    const newName = renameColumnNamed[2].replace(/^["']|["']$/g, '').trim()
    if (column && newName && !VAGUE_MATCH_RE.test(column)) {
      calls.push({ tool: 'rename_header', params: { column, newName }, description: `Rename column ${column} to "${newName}"` })
      return { calls, understood: true, explanation: `Renaming column ${column} header to "${newName}".` }
    }
  }

  const renameCol = lower.match(/(?:rename|change)\s+(?:column\s+)?([a-z])\s+(?:to|header to|heading to)\s+(.+)/i)
  if (renameCol) {
    const column = renameCol[1].toUpperCase()
    const newName = renameCol[2].replace(/^["']|["']$/g, '').trim()
    calls.push({ tool: 'rename_header', params: { column, newName }, description: `Rename column ${column} to "${newName}"` })
    return { calls, understood: true, explanation: `Renaming column ${column} header to "${newName}".` }
  }

  // ─── Sort ───────────────────────────────────────────────────────────────────
  // Anchored on the whole word "sort" so "resort"/"assorted" do not trigger it.
  if (/\bsort\b/.test(lower)) {
    const dirHint = lower.match(/\b(asc|ascending|desc|descending|highest|lowest|a-z|z-a)\b/)?.[1] ?? ''
    const direction = ['desc', 'descending', 'highest', 'z-a'].includes(dirHint) ? 'desc' : 'asc'

    // Accept an explicit column letter ("sort by column B", "sort by B") or a
    // header name ("sort by amount"). Never guess a default column — a silent
    // sort on the wrong column reorders the user's data destructively.
    const explicitColumn = message.match(/\bsort\s+(?:(?:my|the|this)\s+(?:data|sheet)\s+)?(?:by\s+|on\s+)?column\s+([A-Za-z]{1,3})\b/i)?.[1]
    const shortTarget = message.match(/\bsort\s+(?:(?:my|the|this)\s+(?:data|sheet)\s+)?(?:by|on)\s+([A-Za-z]{1,3})\b(?!\w)/i)?.[1]

    // Header-name form: "sort by amount", "sort my data by amount".
    // Trailing direction/ordering words are not part of the column name.
    const rawName = message.match(/\bsort\s+(?:(?:my|the|this)\s+(?:data|sheet)\s+)?(?:by|on)\s+(?:the\s+)?["']?([\w ]+?)["']?\s*$/i)?.[1]
    const byName = rawName
      ?.replace(/\b(asc|ascending|desc|descending|highest|lowest|a-z|z-a|first|last|order|column)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim()

    let column: string | undefined
    const matchingHeader = byName
      ? sheetContext?.headers?.find((header) => header.toLowerCase() === byName.toLowerCase())
      : undefined
    if (matchingHeader) {
      // A short header such as Tax or ID must win over interpreting TAX/ID as
      // a distant spreadsheet column reference.
      column = matchingHeader
    } else if (explicitColumn && !DIRECTION_WORDS.has(explicitColumn.toLowerCase())) {
      column = explicitColumn.toUpperCase()
    } else if (shortTarget && !DIRECTION_WORDS.has(shortTarget.toLowerCase())) {
      const index = letterToCol(shortTarget)
      column = !sheetContext || index <= sheetContext.lastDataCol
        ? shortTarget.toUpperCase()
        : byName
    } else if (byName && !DIRECTION_WORDS.has(byName.toLowerCase())) {
      column = byName
    }

    if (!column) {
      // Sorting reorders complete rows, so a guessed column is destructive.
      // Handle the ambiguity locally instead of spending an LLM round trip.
      return {
        calls: [],
        understood: true,
        explanation: dirHint
          ? `Which column should I sort by? I'll use ${direction === 'desc' ? 'descending' : 'ascending'} order.${describeColumnChoices(sheetContext)}`
          : `Which column should I sort by, and should it be ascending or descending?${describeColumnChoices(sheetContext)}`,
      }
    }

    calls.push({ tool: 'sort_sheet', params: { column, direction }, description: `Sort by column ${column} ${direction}` })
    return { calls, understood: true, explanation: `Sorting by ${column} (${direction === 'desc' ? 'highest first' : 'lowest first'}).` }
  }

  // ─── Percentage operations ──────────────────────────────────────────────────
  const pctAdd = lower.match(/(?:add|increase|raise|markup)\s+(\d+)\s*%\s*(?:to\s+)?(?:column\s+)?([a-z]{1,3})?(?=\s|$)/i)
  if (pctAdd) {
    const pct = parseInt(pctAdd[1])
    const col = resolveSmartColumn(message, sheetContext, { preferAmount: true, allowNumericFallback: false })
      ?? pctAdd[2]?.toUpperCase()
    if (!col) {
      return {
        calls: [],
        understood: true,
        explanation: `Which numeric column should I increase by ${pct}%?${describeColumnChoices(sheetContext)}`,
      }
    }
    calls.push({ tool: 'modify_column', params: { column: col, operation: 'multiply', factor: 1 + pct / 100 }, description: `Add ${pct}% to column ${col}` })
    return { calls, understood: true, explanation: `Increasing all values in column ${col} by ${pct}%.` }
  }

  const pctReduce = lower.match(/(?:reduce|decrease|discount|subtract)\s+(\d+)\s*%\s*(?:from\s+)?(?:column\s+)?([a-z]{1,3})?(?=\s|$)/i)
  if (pctReduce) {
    const pct = parseInt(pctReduce[1])
    const col = resolveSmartColumn(message, sheetContext, { preferAmount: true, allowNumericFallback: false })
      ?? pctReduce[2]?.toUpperCase()
    if (!col) {
      return {
        calls: [],
        understood: true,
        explanation: `Which numeric column should I decrease by ${pct}%?${describeColumnChoices(sheetContext)}`,
      }
    }
    calls.push({ tool: 'modify_column', params: { column: col, operation: 'multiply', factor: 1 - pct / 100 }, description: `Reduce column ${col} by ${pct}%` })
    return { calls, understood: true, explanation: `Decreasing all values in column ${col} by ${pct}%.` }
  }

  // ─── Formula: average / count (totals route through the goal matcher) ────
  const avgCol = lower.match(/\b(?:average|avg|mean)\s+(?:of\s+)?(?:column\s+)?([a-z]{1,3})\b/i)
  if (avgCol) {
    // Regex backtracking can capture a stopword ("average of Amount" → the
    // token "of", since "Amo" fails the trailing \b). A stopword token is not
    // a column: prefer the profile-resolved column, else clarify — never
    // write a formula into a garbage column named "OF".
    const token = avgCol[1].toUpperCase()
    const isStopword = /^(?:OF|THE|A|AN|COLUMN)$/.test(token)
    const col = resolveSmartColumn(message, sheetContext, { preferAmount: true })
      ?? (isStopword ? undefined : token)
    if (!col) {
      return {
        calls: [],
        understood: true,
        explanation: `Which column should I average?${describeColumnChoices(sheetContext)}`,
      }
    }
    calls.push({ tool: 'apply_formula', params: { cell: col, formula: '=AVERAGE' }, description: `Average column ${col}` })
    return { calls, understood: true, explanation: `Adding an AVERAGE formula for column ${col}.` }
  }

  // Explicit formula creation remains a mutation; count questions below are
  // read-only and return the answer without writing into the sheet.
  const countFormulaCol = lower.match(/\b(?:add|create|insert)\s+(?:a\s+)?counta?\s+formula\s+(?:for|to|of)\s+(?:column\s+)?([a-z]{1,3})\b/i)
  if (countFormulaCol) {
    // Same stopword-backtracking guard as the average block above
    // ("count formula for the Amount" captures "the").
    const token = countFormulaCol[1].toUpperCase()
    const isStopword = /^(?:OF|THE|A|AN|COLUMN|FOR|TO)$/.test(token)
    const col = resolveSmartColumn(message, sheetContext)
      ?? (isStopword ? undefined : token)
    if (!col) {
      return {
        calls: [],
        understood: true,
        explanation: `Which column should I count?${describeColumnChoices(sheetContext)}`,
      }
    }
    const fn = /\bcounta\b/i.test(lower) ? '=COUNTA' : '=COUNT'
    calls.push({ tool: 'apply_formula', params: { cell: col, formula: fn }, description: `Count column ${col}` })
    return { calls, understood: true, explanation: `Adding a ${fn.slice(1)} formula for column ${col}.` }
  }

  // ─── Read-only row counts ───────────────────────────────────────────────────
  const conditionalCount = lower.match(/^(?:how\s+many|count\s+how\s+many)\s+(?:(?:rows?|entries|items|records|cells?)\s+)?(?:are|have|contain(?:ing)?|with)\s+(.+?)\s*[?]*$/i)
    ?? lower.match(/^count\s+(?:the\s+)?(.+?)\s+(?:rows?|entries|items|records)\s*[?]*$/i)
  if (conditionalCount) {
    let criterion = conditionalCount[1].trim()
    let column = resolveSmartColumn(message, sheetContext, { allowNumericFallback: false })

    if (column) {
      const profile = sheetContext?.columns?.find((item) => item.column === column)
      if (profile) {
        criterion = criterion
          .replace(new RegExp(`^(?:an?\\s+|the\\s+)?${escapeRegex(profile.name)}\\s+(?:of|is|=|are)?\\s*`, 'i'), '')
          .replace(new RegExp(`\\s+in\\s+(?:the\\s+)?(?:${escapeRegex(profile.name)}|column\\s+${escapeRegex(profile.column)})$`, 'i'), '')
          .replace(new RegExp(`\\s+${escapeRegex(profile.name)}$`, 'i'), '')
          .replace(/^(?:an?|the)\s+/i, '')
          .trim()
      }
    }

    const numeric = criterion.match(/^(?:values?\s+)?(over|above|greater\s+than|more\s+than|under|below|less\s+than|at\s+least|at\s+most|>=|<=|>|<)\s*\$?([\d,.]+)$/i)
    let operator = 'equals'
    let value: string | number = criterion.replace(/^(?:value|status)\s+/, '').trim()
    if (numeric) {
      const operatorMap: Record<string, string> = {
        over: 'gt', above: 'gt', 'greater than': 'gt', 'more than': 'gt', '>': 'gt',
        under: 'lt', below: 'lt', 'less than': 'lt', '<': 'lt',
        'at least': 'gte', '>=': 'gte', 'at most': 'lte', '<=': 'lte',
      }
      operator = operatorMap[numeric[1].toLowerCase()] ?? 'equals'
      value = parseFloat(numeric[2].replace(/,/g, ''))
      column ??= resolveSmartColumn(message, sheetContext, { preferAmount: true })
    } else if (/\bcontain/.test(lower)) {
      operator = 'contains'
    }

    if (String(value).trim()) {
      calls.push({
        tool: 'count_rows',
        params: { column, operator, value },
        description: `Count rows matching ${value}`,
      })
      return { calls, understood: true, explanation: `Counting rows matching "${value}".` }
    }
  }

  const countColumn = lower.match(/^count\s+(?:(?:the\s+)?(?:values|entries|cells)\s+)?(?:in\s+)?(?:column\s+)?([a-z]{1,3})\s*[?.]*$/i)
  if (countColumn) {
    const column = countColumn[1].toUpperCase()
    calls.push({ tool: 'count_rows', params: { column, operator: 'not_empty' }, description: `Count entries in column ${column}` })
    return { calls, understood: true, explanation: `Counting non-empty entries in column ${column}.` }
  }

  // ─── Comparative highlighting ───────────────────────────────────────────────
  // Handles "highlight over 500" and "highlight anything above $1,000".
  // When a target is named ("expenses" / a header), constrain the range;
  // otherwise scan numeric cells in the selection or populated sheet.
  const comparativeHighlight = lower.match(/\b(highlight|colou?r|mark|shade)\s+(?:all\s+)?(.+?)?\s*(over|above|greater\s+than|more\s+than|under|below|less\s+than|at\s+least|at\s+most|>=|<=|>|<)\s*\$?([\d,.]+)\b/i)
  if (comparativeHighlight) {
    const targetText = (comparativeHighlight[2] ?? '').trim()
    const operatorMap: Record<string, 'gt' | 'lt' | 'gte' | 'lte'> = {
      over: 'gt', above: 'gt', 'greater than': 'gt', 'more than': 'gt', '>': 'gt',
      under: 'lt', below: 'lt', 'less than': 'lt', '<': 'lt',
      'at least': 'gte', '>=': 'gte', 'at most': 'lte', '<=': 'lte',
    }
    const operator = operatorMap[comparativeHighlight[3].toLowerCase()]
    const value = parseFloat(comparativeHighlight[4].replace(/,/g, ''))
    const range = /\b(?:anything|cells?|values?|numbers?)\b/.test(targetText)
      ? resolveSmartColumn(targetText, sheetContext, { allowNumericFallback: false })
      : resolveSmartColumn(targetText, sheetContext, {
        preferAmount: /expense|amount|cost|price|spend/.test(targetText),
        allowNumericFallback: false,
      })
    const colorWord = lower.slice((comparativeHighlight.index ?? 0) + comparativeHighlight[0].length).match(COLOR_WORD_RE)?.[1]
    // Default soft-red, matching Tier-2's highlight_threshold (same intent,
    // different phrasing used to land yellow here vs red there). The
    // contains/equals highlight branches below keep their yellow default.
    const bgColor = (colorWord && HIGHLIGHT_BG_HEX[colorWord]) || HIGHLIGHT_BG_HEX.red
    calls.push({
      tool: 'format_cells',
      params: { range, condition: { operator, value }, bgColor },
      description: `Highlight values ${comparativeHighlight[3]} ${value}`,
    })
    return { calls, understood: true, explanation: `Highlighting values ${comparativeHighlight[3]} ${value}${range ? ` in column ${range}` : ''}.` }
  }

  // ─── Find max/min ───────────────────────────────────────────────────────────
  if (/\b(?:biggest|largest|highest|maximum|max|most\s+expensive)\b/i.test(lower)) {
    const col = resolveSmartColumn(message, sheetContext, { preferAmount: true })
    if (!col) {
      return {
        calls: [],
        understood: true,
        explanation: `Which numeric column should I use to find the highest value?${describeColumnChoices(sheetContext)}`,
      }
    }
    calls.push({ tool: 'find_max', params: { column: col }, description: `Find max in column ${col}` })
    return { calls, understood: true, explanation: `Finding the highest value in column ${col}.` }
  }

  if (/\b(?:smallest|lowest|minimum|min|cheapest|least\s+expensive)\b/i.test(lower)) {
    const col = resolveSmartColumn(message, sheetContext, { preferAmount: true })
    if (!col) {
      return {
        calls: [],
        understood: true,
        explanation: `Which numeric column should I use to find the lowest value?${describeColumnChoices(sheetContext)}`,
      }
    }
    calls.push({ tool: 'find_min', params: { column: col }, description: `Find min in column ${col}` })
    return { calls, understood: true, explanation: `Finding the lowest value in column ${col}.` }
  }

  // ─── Bold/format ────────────────────────────────────────────────────────────
  if (lower.includes('bold') && lower.includes('header')) {
    const headerRowNum = (sheetContext?.headerRow ?? 0) + 1
    calls.push({ tool: 'format_cells', params: { range: `A${headerRowNum}:Z${headerRowNum}`, bold: true }, description: 'Bold headers' })
    return { calls, understood: true, explanation: 'Making the header row bold.' }
  }

  // ─── Format/color intents (must run BEFORE find/replace) ───────────────────

  // "change the text to red" / "make text blue" / "font color red" → fontColor
  const fontColorMatch =
    lower.match(/(?:change|make|set|turn|color|colour)\s+(?:all\s+)?(?:the\s+)?(?:text|font|writing)(?:\s+colou?r)?\s+(?:to\s+)?(\w+)/) ??
    lower.match(/(?:font|text)\s+colou?r\s*:?\s*(?:to\s+)?(\w+)/)
  if (fontColorMatch && FONT_COLOR_HEX[fontColorMatch[1]]) {
    const colorWord = fontColorMatch[1]
    calls.push({
      tool: 'format_cells',
      params: { fontColor: FONT_COLOR_HEX[colorWord] },
      description: `Change text color to ${colorWord}`,
    })
    return { calls, understood: true, explanation: `Changing the text color to ${colorWord}.` }
  }

  // "highlight cells containing 4" / "identify cells that contain 4 and highlight" → contains condition.
  // Article/noun stripping lives in shared/formatContains so server templates stay aligned.
  const containsValue = extractCellContainsValue(lower)
  if (containsValue && /highlight|colou?r|mark|shade/.test(lower)) {
    const colorWord = lower.match(COLOR_WORD_RE)?.[1]
    const bgColor = (colorWord && colorWord !== containsValue && HIGHLIGHT_BG_HEX[colorWord]) || '#FFF9C4'
    calls.push({
      tool: 'format_cells',
      params: { condition: { operator: 'contains', value: containsValue }, bgColor },
      description: `Highlight cells containing ${containsValue}`,
    })
    return { calls, understood: true, explanation: `Highlighting cells containing "${containsValue}".` }
  }

  // "highlight cells equal to 4" → numeric eq condition
  const highlightEquals = lower.match(
    /(highlight|colou?r|mark|shade)\s+(?:the\s+)?cells?\s+(?:that\s+are\s+)?(?:equals?(\s+to)?|=)\s*\$?([\d,.]+)/,
  )
  if (highlightEquals) {
    const value = parseFloat(highlightEquals[3].replace(/,/g, ''))
    const colorWord = lower.slice(highlightEquals.index! + highlightEquals[0].length).match(COLOR_WORD_RE)?.[1]
    const bgColor = (colorWord && HIGHLIGHT_BG_HEX[colorWord]) || '#FFF9C4'
    calls.push({
      tool: 'format_cells',
      params: { condition: { operator: 'eq', value }, bgColor },
      description: `Highlight cells equal to ${value}`,
    })
    return { calls, understood: true, explanation: `Highlighting cells equal to ${value}.` }
  }

  // ─── Highlight negatives (requires the word "negative") ────────────────────
  if (lower.match(/highlight|colou?r|mark|shade/) && lower.includes('negative')) {
    const col = lower.match(/\bcolumn\s+([a-z]{1,3})\b/i)?.[1]?.toUpperCase()
    // Honour a named colour ("highlight negatives in blue") like the other
    // highlight paths; red fill otherwise. (The contains-value branch above
    // can also match "negative" as a value — it runs first only when a
    // containing/have phrasing is present.)
    const colorWord = lower.match(COLOR_WORD_RE)?.[1]
    const bgColor = (colorWord && HIGHLIGHT_BG_HEX[colorWord]) || '#FEE2E2'
    calls.push({
      tool: 'format_cells',
      params: { range: col, condition: { operator: 'negative' }, bgColor },
      description: colorWord ? `Highlight negatives ${colorWord}` : 'Highlight negatives',
    })
    return {
      calls,
      understood: true,
      explanation: `Highlighting negative values${col ? ` in column ${col}` : ''} in ${colorWord ?? 'red'}.`,
    }
  }

  // ─── Highlight numeric cells (type condition) ──────────────────────────────
  // Runs AFTER negatives + eq + comparative so those more-specific intents win.
  // PLURAL/typed trigger only (singular `number` is used in number-FORMAT phrasing);
  // the number-format block already returns earlier, the !number-format guard is
  // belt-and-suspenders against a future block reorder.
  //
  // Requires EXPLICIT highlight/fill intent — a highlight verb OR a color word —
  // because this branch only produces a background fill. Bare `change`/`make`
  // without a color (e.g. "make numeric cells bold", "change the numeric values")
  // must NOT be swallowed as a highlight; they fall through to the right handler
  // or the LLM. "make numbers red" still works via the color word.
  const numericColorWord = lower.match(COLOR_WORD_RE)?.[1]
  if (
    (/\bnumbers\b|\bnumeric\b/.test(lower)) &&
    (/\bhighlight\b|colou?r|\bmark\b|\bshade\b|\bfill\b/.test(lower) || numericColorWord) &&
    !/\bnegative\b/.test(lower) &&
    !/\bnumber\s+format\b|\bformat(?:ted)?\s+as\b/.test(lower)
  ) {
    const bgColor = (numericColorWord && HIGHLIGHT_BG_HEX[numericColorWord]) || HIGHLIGHT_BG_HEX.red
    calls.push({
      tool: 'format_cells',
      params: { condition: { operator: 'is_number' }, bgColor },
      description: numericColorWord ? `Highlight numeric cells ${numericColorWord}` : 'Highlight numeric cells',
    })
    return { calls, understood: true, explanation: 'Highlighting cells that contain numbers.' }
  }

  // ─── Rename sheet ───────────────────────────────────────────────────────────
  const renameSheet = lower.match(/(?:rename|call)\s+(?:this\s+)?(?:sheet|tab)\s+(?:to\s+)?(.+)/i)
  if (renameSheet) {
    const name = renameSheet[1].replace(/^["']|["']$/g, '').trim()
    calls.push({ tool: 'rename_sheet', params: { name }, description: `Rename sheet to "${name}"` })
    return { calls, understood: true, explanation: `Renaming this sheet to "${name}".` }
  }

  // ─── Find and replace ───────────────────────────────────────────────────────
  const findReplace = lower.match(/(?:replace|change)\s+(?:all\s+)?["']?(.+?)["']?\s+(?:with|to)\s+["']?(.+?)["']?$/i)
  if (findReplace && !lower.includes('column') && !lower.includes('header') && !lower.includes('rename')) {
    const find = findReplace[1].trim()
    const replace = findReplace[2].trim()
    // Formatting request, not find/replace: "change X to red", "change the highlight color to blue"
    const isFormattingIntent =
      COLOR_WORD_RE.test(replace) ||
      /\b(highlight|font|colou?r)\b/.test(lower)
    if (isFormattingIntent) {
      if (FONT_COLOR_HEX[replace]) {
        calls.push({
          tool: 'format_cells',
          params: { fontColor: FONT_COLOR_HEX[replace] },
          description: `Change text color to ${replace}`,
        })
        return { calls, understood: true, explanation: `Changing the text color to ${replace}.` }
      }
      return { calls: [], understood: false }
    }
    calls.push({ tool: 'find_and_replace', params: { find, replace }, description: `Replace "${find}" with "${replace}"` })
    return { calls, understood: true, explanation: `Replacing all "${find}" with "${replace}".` }
  }

  // ─── No match — not understood ──────────────────────────────────────────────
  return { calls: [], understood: false }
}

/** Minimal sheet context for parser decisions */
export interface SheetContext {
  headerRow: number
  lastDataRow: number
  lastDataCol: number
  headers: string[]
  /** Profile metadata powers safe defaults (roles, numeric columns, samples). */
  columns?: ColumnProfile[]
  /**
   * Full sheet + profile + value accessor, supplied by the pipeline's
   * agent-parser stage. Only populated on the live pipeline path (not the
   * minimal test contexts), so the makeover block builds its plan only when all
   * three are present and otherwise defers to the LLM.
   */
  sheet?: SheetData
  profile?: SheetProfile
  getComputedValue?: (row: number, col: number) => string
}
