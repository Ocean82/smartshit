import type { ExecutionContext, ExecutionResult } from '@/agent/executor'
import { columnLetterToIndex } from '@/lib/chartMath'
import type { TemplateSpec } from './types'

/** Apply a declarative template spec to the sheet via the execution context. */
export function applyTemplate(spec: TemplateSpec, ctx: ExecutionContext): ExecutionResult {
  ctx.bulkSetCells(spec.cells)
  for (const step of spec.formats) {
    for (const id of step.ids) {
      ctx.setCellFormat(id, step.format)
    }
  }
  // Layout: specs store character units; the width API takes pixels
  // (same conversion as the xlsx importer: wch * 7.5 + 5).
  if (spec.columnWidths && ctx.setColumnWidth) {
    for (const [letter, wch] of Object.entries(spec.columnWidths)) {
      ctx.setColumnWidth(columnLetterToIndex(letter), wch * 7.5 + 5)
    }
  }
  if (spec.frozenRows && ctx.setFreeze) {
    ctx.setFreeze(spec.frozenRows, 0)
  }
  return {
    success: true,
    message: `Built ${spec.label}`,
    modified: Object.keys(spec.cells).length,
  }
}
