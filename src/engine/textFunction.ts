/**
 * TEXT(value, picture) with Excel's picture rules.
 *
 * The bundled engine's TEXT only understands a few date pictures: `m/d/yyyy`,
 * `mmm`, `dddd`, `yy`, `ss` and `h:mm AM/PM` come out wrong (`01m d, 2024`),
 * and `$` and one-decimal percents are mangled. SheetJS (already a dependency
 * for import and export) implements Excel's formatter, so it is registered over
 * the engine's TEXT.
 */
import * as XLSX from 'xlsx'
import type { WorkbookApi } from '@ocean8219/formualizer'
import { dateToSerial } from '@/lib/dateSerial'

type TextArg = unknown

/** The text Excel's TEXT returns, or null when the picture is invalid (Excel gives #VALUE!). */
export function excelText(value: TextArg, picture: TextArg): string | null {
  const format = picture === null || picture === undefined ? '' : String(picture)
  let v: TextArg = value
  if (v instanceof Date) v = dateToSerial(v)
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'
  if (v === null || v === undefined) v = 0
  if (typeof v === 'string') {
    // Text that reads as a number is formatted as that number; other text passes through.
    const n = Number(v)
    if (v.trim() === '' || !Number.isFinite(n)) return v
    v = n
  }
  if (typeof v !== 'number' || !Number.isFinite(v)) return null
  try {
    return XLSX.SSF.format(format === '' ? 'General' : format, v)
  } catch {
    return null
  }
}

/** Replace the engine's TEXT with `excelText` on this workbook. */
export function registerTextFunction(wb: Pick<WorkbookApi, 'registerFunction'>): void {
  // The unit-test stub of the engine has no registerFunction; the real one always does.
  wb.registerFunction?.(
    'TEXT',
    (value, picture) => {
      const out = excelText(value, picture)
      if (out === null) throw new Error('#VALUE!')
      return out
    },
    { minArgs: 2, maxArgs: 2, deterministic: true, allowOverrideBuiltin: true },
  )
}