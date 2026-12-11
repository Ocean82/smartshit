import { useStore } from '@/store/useStore'
import { importWorkbookFromFileWithMeta } from '@/io/xlsx'

export const AUDIT_SAMPLE_FILE = 'sample-audit.xlsx'

/**
 * Opens the bundled sample workbook (six mistakes planted on purpose, see
 * scripts/gen-sample-workbook.mjs) through the same import path as a visitor's own
 * file, so the Auditor opens on it. It needs no account and no upload, and it opens
 * as its own file, so anything already open is left alone. Returns whether it opened.
 */
export async function openAuditSample(): Promise<boolean> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}${AUDIT_SAMPLE_FILE}`)
    if (!res.ok) return false
    const file = new File([await res.arrayBuffer()], AUDIT_SAMPLE_FILE)
    const { workbook, meta } = await importWorkbookFromFileWithMeta(file)
    useStore.getState().importWorkbook(workbook, { fileName: AUDIT_SAMPLE_FILE, warnings: meta.warnings, asNewFile: true })
    return true
  } catch {
    return false
  }
}
