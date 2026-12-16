import { importWorkbookFromFileWithMeta } from '@/io/xlsx'
import { buildSpreadsheetContext } from '@/ai/buildContext'
import { describeImportReport } from '@/engine/importReconcile'
import { SpreadsheetEngine } from '@/engine/spreadsheet'
import type { AttachedFilePreview } from '@/ai/types'
import type { WorkbookData } from '@/types'

/**
 * A separate engine for previews: reconciling a file loads it into the engine, and that must not
 * replace the workbook the user has open. Created on first use and reused.
 */
let previewEngine: SpreadsheetEngine | null = null

/**
 * Import notes that only appear after reconciling formulas (unsupported functions, volatile cells
 * with a saved value). The preview keeps the workbook untouched so its stored values still feed the
 * context; the reconcile result is used only for its report.
 */
function reconcileNotes(workbook: WorkbookData): string[] {
  const hasLiveCandidate = workbook.sheets.some((sheet) =>
    Object.values(sheet.cells).some((cell) => cell.formula && !/^=\s*(?:AI|ONNX)\./i.test(cell.formula)),
  )
  if (!hasLiveCandidate) return []
  try {
    previewEngine ??= new SpreadsheetEngine()
    return describeImportReport(previewEngine.reconcileImportedFormulas(workbook).report)
  } catch (e) {
    console.error('[import] Could not reconcile preview formulas:', e)
    return []
  }
}

export async function buildFilePreview(
  file: File,
  getComputedValueForWorkbook: (workbook: WorkbookData, row: number, col: number) => string,
): Promise<AttachedFilePreview> {
  const { workbook, meta } = await importWorkbookFromFileWithMeta(file)
  const sheet = workbook.sheets.find((s) => s.id === workbook.activeSheetId) ?? workbook.sheets[0]
  const context = buildSpreadsheetContext(
    workbook,
    sheet,
    null,
    (row, col) => getComputedValueForWorkbook(workbook, row, col),
  )

  return {
    fileName: file.name,
    workbook,
    context,
    importWarnings: [...meta.warnings, ...reconcileNotes(workbook)],
  }
}
