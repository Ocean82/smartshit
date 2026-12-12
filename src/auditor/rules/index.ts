/**
 * Rule Registry — all audit rules in execution order.
 * Critical rules run first so the most important findings appear at the top.
 */

import type { AuditRule } from '../types'
import { errorCellsRule } from './errorCells'
import { circularRefsRule } from './circularRefs'
import { rangeGapsRule } from './rangeGaps'
import { doubleCountingRule } from './doubleCounting'
import { inconsistentFormulasRule } from './inconsistentFormulas'
import { hardcodedConstantsRule } from './hardcodedConstants'
import { hiddenDependenciesRule } from './hiddenDependencies'
import { magnitudeOutliersRule } from './magnitudeOutliers'
import { volatileFunctionsRule } from './volatileFunctions'
import { duplicateFormulasRule } from './duplicateFormulas'
import { onnxFormulaConsistencyRule } from './onnxFormulaConsistency'
import { hardcodedWeightsRule } from './hardcodedWeights'
import { overwrittenFormulasRule } from './overwrittenFormulas'
import { missingSheetReferencesRule } from './missingSheetReferences'
import { numbersAsTextRule } from './numbersAsText'
import { datesAsTextRule } from './datesAsText'
import { approximateLookupRule } from './approximateLookup'
import { duplicateLookupKeysRule } from './duplicateLookupKeys'
import { percentDecimalMixRule } from './percentDecimalMix'
import { orphanedInputsRule } from './orphanedInputs'
import { emptyCellReferenceRule } from './emptyCellReference'
import { externalWorkbookLinksRule } from './externalWorkbookLinks'
import { savedValueFormulasRule } from './savedValueFormulas'

export const ALL_RULES: AuditRule[] = [
  // Critical
  errorCellsRule,
  circularRefsRule,
  missingSheetReferencesRule,
  // High
  rangeGapsRule,
  doubleCountingRule,
  inconsistentFormulasRule,
  overwrittenFormulasRule,
  onnxFormulaConsistencyRule,
  // Medium
  hardcodedConstantsRule,
  hardcodedWeightsRule,
  hiddenDependenciesRule,
  numbersAsTextRule,
  datesAsTextRule,
  approximateLookupRule,
  duplicateLookupKeysRule,
  percentDecimalMixRule,
  emptyCellReferenceRule,
  externalWorkbookLinksRule,
  // Low
  magnitudeOutliersRule,
  // Info
  volatileFunctionsRule,
  duplicateFormulasRule,
  orphanedInputsRule,
  savedValueFormulasRule,
]
