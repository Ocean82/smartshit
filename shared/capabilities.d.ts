/**
 * Capability catalog types — see capabilities.js for the runtime catalog.
 */

export type CapabilityKind = 'tool' | 'goal' | 'recipe'

export type ParamStrategy =
  | 'none'
  | 'amount_column_sort'
  | 'header_row_bold'
  | 'currency_selection'
  | 'percent_selection'
  | 'contains_value'
  | 'numeric_format'
  | 'filter_predicate'
  | 'negatives'
  | 'threshold_highlight'
  | 'goal_by_category'
  | 'goal_by_month'

export interface CapabilityDef {
  id: string
  kind: CapabilityKind
  description: string
  examples: string[]
  tool?: string
  goalId?: string
  staticParams?: Record<string, unknown>
  requiresParams?: string[]
  paramStrategy?: ParamStrategy
}

export declare const CAPABILITIES: CapabilityDef[]

export declare function capabilityExamplesMap(): Record<string, string[]>

export declare function capabilityPhrasesHash(
  phrases?: Record<string, string[]>,
): number

export declare function getCapability(id: string): CapabilityDef | undefined
