import * as XLSX from 'xlsx'
import { v4 as uuid } from 'uuid'
import type { WorkbookData, SheetData, CellData } from '@/types'
import { AI_ANALYSIS_CONFIG } from '@/ai/config'
import {
  createEmptyWorkbook,
  createEmptySheet,
  refToCell,
  cellToRef,
} from '@/engine/spreadsheet'
import { cellScalar } from '@/lib/formatUtils'
import { mapExcelVerticalAlign } from '@/io/xlsxFormat'
import { normalizeCsvDates } from '@/io/csvDates'
import { parseMergeRange } from '@/lib/merge'
import { findHeaderRow } from '@/lib/sheetSort'
import { externalWorkbookRefs } from '@/lib/formulaRefs'
import { canonicalizeImportedFormula } from '@/lib/formulaLocale'

export interface WorkbookImportMeta {
  appliedMaxRows: number
  appliedMaxCols: number
  sheetLimitHits: Array<{
    sheetName: string
    originalRows: number
    originalCols: number
    importedRows: number
    importedCols: number
  }>
  warnings: string[]
}

export interface WorkbookImportResult {
  workbook: WorkbookData
  meta: WorkbookImportMeta
}

function sheetToMatrix(sheet: SheetData): (string | number | null)[][] {
  let maxRow = 0
  let maxCol = 0
  for (const cellId of Object.keys(sheet.cells)) {
    const ref = cellToRef(cellId)
    maxRow = Math.max(maxRow, ref.row)
    maxCol = Math.max(maxCol, ref.col)
  }

  const rows = Math.max(maxRow + 1, 1)
  const cols = Math.max(maxCol + 1, 1)
  const matrix: (string | number | null)[][] = Array.from({ length: rows }, () =>
    Array(cols).fill(null),
  )

  for (const [cellId, cell] of Object.entries(sheet.cells)) {
    const ref = cellToRef(cellId)
    const display = cell.formula ?? cell.value
    matrix[ref.row][ref.col] = cellScalar(display)
  }

  return matrix
}

function parseSheetRows(
  rows: (string | number | boolean | null)[][],
  maxRows: number,
  maxCols: number,
): {
  cells: Record<string, CellData>
  importedRows: number
  importedCols: number
} {
  const cells: Record<string, CellData> = {}
  const importedRows = Math.min(rows.length, maxRows)
  let importedCols = 0
  rows.slice(0, importedRows).forEach((row, rowIndex) => {
    const rowImportedCols = Math.min(row.length, maxCols)
    importedCols = Math.max(importedCols, rowImportedCols)
    row.slice(0, rowImportedCols).forEach((value, colIndex) => {
      if (value === undefined || value === null || value === '') return
      const cellId = refToCell(rowIndex, colIndex)
      // With raw: true, values come as native types (number, boolean, string)
      if (typeof value === 'number' || typeof value === 'boolean') {
        cells[cellId] = { value }
      } else if (typeof value === 'string') {
        if (value.startsWith('=')) {
          cells[cellId] = { value: null, formula: canonicalizeImportedFormula(value) }
        } else {
          // Try to coerce string to number only if it looks numeric
          const num = Number(value)
          cells[cellId] = { value: (value !== '' && Number.isFinite(num)) ? num : value }
        }
      }
    })
  })
  return { cells, importedRows, importedCols }
}

/** Keys that can poison Object.prototype if copied onto a plain object. */
const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

/**
 * Check if a SheetJS format string appears to be a date/time format.
 * This catches cases where mapExcelNumFmt might miss date formats
 * (e.g., custom date formats or locale-specific patterns).
 */
function isExcelDateFormatId(fmt: string | undefined): boolean {
  if (!fmt || fmt === 'General') return false
  return mapExcelDateTimeFmt(fmt) !== null
}

/**
 * Extract a hex color string from an XLSX color object.
 * Handles rgb, argb, theme-based colors.
 */
function extractColorHex(color: { rgb?: string; argb?: string; theme?: number; tint?: number } | undefined): string | null {
  if (!color) return null
  // ARGB format (8 chars: AARRGGBB) — strip alpha
  if (color.argb && color.argb.length === 8) {
    return '#' + color.argb.slice(2)
  }
  // RGB format (6 chars)
  if (color.rgb && color.rgb.length >= 6) {
    return '#' + color.rgb.slice(0, 6)
  }
  return null
}

/** Returns true if the color is effectively white/default and shouldn't be imported as a bg */
function isDefaultBg(hex: string): boolean {
  const lower = hex.toLowerCase()
  return lower === '#ffffff' || lower === '#000000'
}

/**
 * Map an Excel number format string to the app's internal format key.
 * Excel numFmt examples: "0.00%", "#,##0", "$#,##0.00", "0%"
 * 
 * IMPORTANT: Excel uses [$-xxx] syntax for locale identifiers (e.g. [$-409] for US English).
 * These contain '$' but are NOT currency formats. We strip them before checking for currency symbols.
 */
/**
 * Classify an Excel date/time format, or return null if it is not one.
 *
 * In Excel "m" is minutes next to h or s and month otherwise, so "h:mm" is a
 * time and "mm/dd/yyyy" a date. The previous letter check sent every time
 * format to `date`, which rendered noon as 12/31/1969, and it dropped the year
 * from "d-mmm-yy" and the time from "m/d/yyyy h:mm".
 */
function mapExcelDateTimeFmt(fmt: string): string | null {
  const s = fmt
    .split(';')[0] // positive section only
    .replace(/"[^"]*"/g, '') // quoted literals
    .replace(/\\./g, '') // escaped characters
    .replace(/\[(h+|m+|s+)\]/gi, '$1') // elapsed time, e.g. [h]:mm
    .replace(/\[[^\]]*\]/g, '') // locale, colour and condition blocks
    .toLowerCase()
  if (/[#0?]/.test(s)) return null // a number format
  const ampm = /am\/pm|a\/p/.test(s)
  const t = s.replace(/am\/pm|a\/p/g, '')
  const hasTime = /[hs]/.test(t)
  const hasMonthName = /mmm/.test(t)
  const hasDate = /[yd]/.test(t) || hasMonthName || (!hasTime && /m/.test(t))
  if (!hasDate && !hasTime) return null
  if (hasDate && hasTime) return 'datetime'
  if (hasTime) return /s/.test(t) ? 'time-seconds' : ampm ? 'time' : 'time-24'
  if (hasMonthName) {
    const hasDay = /d/.test(t)
    const hasYear = /y/.test(t)
    return hasDay && hasYear ? 'date-long' : hasYear ? 'date-mmm-yy' : 'date-d-mmm'
  }
  // Numeric date: keep the file's field order.
  const first = t[t.search(/[dmy]/)]
  return first === 'y' ? 'date-iso' : first === 'd' ? 'date-short-eu' : 'date'
}

function mapExcelNumFmt(fmt: string): string | null {
  // Strip locale/conditional blocks like [$-409], [$-F800], [$USD-409] before analysis
  const stripped = fmt.replace(/\[\$[^\]]*\]/g, '')
  const lower = stripped.toLowerCase()

  // Dates and times first: some date formats carry locale blocks with "$".
  const dateTime = mapExcelDateTimeFmt(fmt)
  if (dateTime) return dateTime

  // Percentage formats
  if (lower.includes('%')) {
    if (lower.includes('.')) return 'percent'
    return 'percent-int'
  }
  // Currency formats — only check the stripped string (locale identifiers removed)
  if (stripped.includes('$') || stripped.includes('€') || stripped.includes('£') || stripped.includes('¥')) {
    if (stripped.includes('€')) return 'currency-eur'
    if (stripped.includes('£')) return 'currency-gbp'
    if (stripped.includes('¥')) return 'currency-jpy'
    if (lower.includes('.00') || lower.includes('.##')) return 'currency'
    return 'currency-int'
  }
  // Accounting (parentheses for negatives)
  if (lower.includes('(') && lower.includes(')') && (lower.includes('#') || lower.includes('0'))) {
    return 'accounting-neg'
  }
  // Number with decimals and thousands separator
  if ((lower.includes('#,##0') || lower.includes('#,###')) && (lower.includes('.00') || lower.includes('.##'))) {
    return 'number'
  }
  // Integer with thousands separator
  if (lower.includes('#,##0') || lower.includes('#,###')) {
    return 'number-int'
  }
  // Scientific
  if (lower.includes('e+') || lower.includes('e-')) return 'scientific'
  return null
}

/**
 * Map an XLSX border definition to a CSS-like border string.
 */
function mapBorderStyle(border: { style?: string; color?: { rgb?: string; argb?: string } }): string {
  const weight = border.style === 'thick' ? '2px' : border.style === 'medium' ? '1.5px' : '1px'
  let color = '#000000'
  if (border.color) {
    const hex = extractColorHex(border.color)
    if (hex) color = hex
    else color = '#d1d5db' // neutral gray fallback
  }
  return `${weight} solid ${color}`
}

/**
 * SheetJS often attaches empty stubs like `{ patternType: "none" }` even on
 * unstyled cells. Those are not evidence the workbook had styles to recover.
 */
function isMeaningfulStyleObject(style: Record<string, unknown>): boolean {
  if (!style || typeof style !== 'object') return false
  if (style.fgColor || style.bgColor || style.fill || style.font || style.border || style.alignment)
    return true
  if (style.numFmt && typeof style.numFmt === 'object') return true
  // patternType alone (e.g. "none") is a default stub, not real styling
  const keys = Object.keys(style).filter((k) => k !== 'patternType')
  return keys.length > 0
}

/**
 * Strip prototype-polluting keys from a parsed workbook.
 *
 * The pinned `xlsx@0.18.5` carries an unpatched prototype-pollution advisory
 * (GHSA-4r6h-8v6p-xvw6, fixed in >=0.19.3, which is not published to npm —
 * SheetJS moved to its own CDN after 0.18.5). Until the dependency is migrated,
 * sanitise the parse output so a crafted file cannot reach Object.prototype
 * through sheet names or cell addresses.
 */
function stripUnsafeKeys<T extends object>(value: T): T {
  for (const key of UNSAFE_KEYS) {
    if (Object.prototype.hasOwnProperty.call(value, key)) {
      (value as Record<string, unknown>)[key] = undefined
    }
  }
  return value
}

/**
 * File names of linked workbooks by link number, read from xl/externalLinks/_rels/externalLinkN.xml.rels.
 * SheetJS does not parse external links, so formulas arrive as `[1]Sheet1!A1` with the index only.
 */
function readExternalLinkNames(book: XLSX.WorkBook): Map<string, string> {
  const names = new Map<string, string>()
  const files = (book as unknown as { files?: Record<string, { content?: unknown } | undefined> }).files
  if (!files) return names
  for (const [path, entry] of Object.entries(files)) {
    const m = /^\/?xl\/externalLinks\/_rels\/externalLink(\d+)\.xml\.rels$/.exec(path)
    const content = entry?.content
    if (!m || content == null) continue
    const xml = typeof content === 'string' ? content : new TextDecoder().decode(content as Uint8Array)
    const target = /<Relationship\b[^>]*\bTarget="([^"]*)"/.exec(xml)?.[1]
    const base = target?.split(/[\\/]/).pop()
    if (!base) continue
    try {
      names.set(m[1], decodeURIComponent(base))
    } catch {
      names.set(m[1], base)
    }
  }
  return names
}

/** Replace `[N]` link indexes with `[File.xlsx]`, as Excel shows them; string literals are left alone. */
function nameExternalLinks(formula: string, names: Map<string, string>): string {
  if (names.size === 0 || !externalWorkbookRefs(formula).length) return formula
  return formula
    .split(/("(?:[^"]|"")*")/)
    .map((part, i) => (i % 2 ? part : part.replace(/(?<![A-Za-z0-9_.\]])\[(\d+)\](?=[A-Za-z0-9_'!])/g, (all, n: string) => (names.has(n) ? `[${names.get(n)}]` : all))))
    .join('')
}

export async function importWorkbookFromFileWithMeta(file: File): Promise<WorkbookImportResult> {
  const buffer = await file.arrayBuffer()
  const book = XLSX.read(buffer, { type: 'array', cellStyles: true, cellFormula: true, bookFiles: true })
  const externalLinkNames = readExternalLinkNames(book)

  // Harden the parsed structures before we iterate over them (see above).
  stripUnsafeKeys(book.Sheets)
  for (const sheetName of Object.keys(book.Sheets)) {
    const parsedSheet = book.Sheets[sheetName]
    if (parsedSheet && typeof parsedSheet === 'object') stripUnsafeKeys(parsedSheet)
  }
  book.SheetNames = book.SheetNames.filter((name) => !UNSAFE_KEYS.has(name))
  if (/\.csv$/i.test(file.name)) {
    for (const name of book.SheetNames) normalizeCsvDates(book.Sheets[name])
  }
  const baseName = file.name.replace(/\.(csv|xlsx|xls)$/i, '')
  const maxRows = AI_ANALYSIS_CONFIG.maxImportRows
  const maxCols = AI_ANALYSIS_CONFIG.maxImportCols

  const sheetLimitHits: WorkbookImportMeta['sheetLimitHits'] = []
  let formulaCellsWithoutCachedValue = 0
  let arrayFormulaFollowers = 0
  const arrayFormulaRanges = new Set<string>()
  let styleObjectsSeen = 0
  let visualStylesApplied = 0
  // Number formats are valid, intentionally non-visual styling. Tracked
  // separately so a number-format-only workbook does not trigger the
  // "no visual styles could be applied" warning.
  let numberFormatsApplied = 0

  const sheets: SheetData[] = book.SheetNames.map((name) => {
    const sheet = createEmptySheet(name.slice(0, 31))
    const ws = book.Sheets[name]
    const rows = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(ws, {
      header: 1,
      raw: true,
      defval: null,
    })
    const originalRows = rows.length
    const originalCols = rows.reduce((max, row) => Math.max(max, row.length), 0)
    const parsed = parseSheetRows(rows, maxRows, maxCols)
    sheet.cells = parsed.cells

    // Extract formulas, background colors, and borders from raw cell objects
    if (ws) {
      const range = XLSX.utils.decode_range(ws['!ref'] || 'A1')
      for (let r = range.s.r; r <= Math.min(range.e.r, maxRows - 1); r++) {
        for (let c = range.s.c; c <= Math.min(range.e.c, maxCols - 1); c++) {
          const addr = XLSX.utils.encode_cell({ r, c })
          const rawCell = ws[addr]
          if (!rawCell) continue

          const cellId = refToCell(r, c)

          // Extract formula — preserve Excel's computed value as fallback
          if (rawCell.f) {
            const rawFormula = '=' + rawCell.f
            const formula = canonicalizeImportedFormula(nameExternalLinks(rawFormula, externalLinkNames))
            // rawCell.v holds the value Excel computed before saving. A cached error keeps its text (#DIV/0!), not SheetJS's numeric code.
            // t 'z' is an empty <v/> (file never calculated): SheetJS reports v 0, but there is no saved value.
            // A CSV formula has no computed value: SheetJS stores the formula text itself in v.
            const cached = rawCell.t === 'z' ? null : (rawCell.t === 'e' && typeof rawCell.w === 'string' ? rawCell.w : rawCell.v)
            const computedValue = cached === null || cached === undefined || cached === rawFormula || cached === formula ? null : cached
            if (computedValue === null) formulaCellsWithoutCachedValue += 1
            if (!sheet.cells[cellId]) {
              sheet.cells[cellId] = { value: computedValue, formula }
            } else {
              sheet.cells[cellId].formula = formula
              // Keep Excel's computed value so the cell shows something meaningful
              // even if our engine can't evaluate the formula
              if (computedValue !== null && computedValue !== undefined) {
                sheet.cells[cellId].value = computedValue
              }
            }
          } else if (rawCell.F) {
            // SheetJS marks the non-anchor cells of an array/spill formula with F but no f.
            // They are imported as static values; there is no formula to keep.
            arrayFormulaFollowers += 1
            arrayFormulaRanges.add(rawCell.F)
          }

          // Extract number format from rawCell.z (available even without cellStyles)
          if (rawCell.z && typeof rawCell.z === 'string' && rawCell.z !== 'General') {
            const mappedFormat = mapExcelNumFmt(rawCell.z)
            if (mappedFormat) {
              if (!sheet.cells[cellId]) {
                sheet.cells[cellId] = { value: rawCell.v ?? null, format: { numberFormat: mappedFormat } }
              } else {
                sheet.cells[cellId].format = { ...sheet.cells[cellId].format, numberFormat: mappedFormat }
              }
            }
          }

          // Detect date cells via SheetJS cell type 't' === 'd' or via known date format IDs
          // SheetJS uses 't' field: 'n' = number, 's' = string, 'b' = boolean, 'd' = date
          if (rawCell.t === 'd' || (rawCell.t === 'n' && isExcelDateFormatId(rawCell.z))) {
            const cell = sheet.cells[cellId]
            if (cell && !cell.format?.numberFormat) {
              if (!cell.format) cell.format = {}
              cell.format.numberFormat = 'date'
            }
          }

          // Extract styles (background color, borders)
          if (rawCell.s && isMeaningfulStyleObject(rawCell.s)) {
            styleObjectsSeen += 1
            const style = rawCell.s
            const format: Record<string, unknown> = {}

            // Number format — from rawCell.z or style.numFmt
            const numFmt = rawCell.z || style.numFmt?.fmt || style.numFmt
            if (numFmt && typeof numFmt === 'string') {
              const mappedFormat = mapExcelNumFmt(numFmt)
              if (mappedFormat) format.numberFormat = mappedFormat
            }

            // Background color
            if (style.fgColor || style.bgColor || style.fill?.fgColor || style.fill?.bgColor) {
              const fg = style.fill?.fgColor || style.fgColor
              const bg = style.fill?.bgColor || style.bgColor
              const colorSource = fg || bg
              if (colorSource) {
                const hex = extractColorHex(colorSource)
                if (hex && !isDefaultBg(hex)) format.bgColor = hex
              }
            }

            // Font color
            if (style.font?.color) {
              const hex = extractColorHex(style.font.color)
              if (hex) format.fontColor = hex
            }

            // Bold/Italic
            if (style.font?.bold) format.bold = true
            if (style.font?.italic) format.italic = true

            // Strikethrough (font.strike)
            if (style.font?.strike) format.strikethrough = true

            // Font family (font.name)
            if (style.font?.name) format.fontFamily = style.font.name

            // Borders
            if (style.border) {
              const borders: Record<string, string> = {}
              if (style.border.top?.style) borders.top = mapBorderStyle(style.border.top)
              if (style.border.right?.style) borders.right = mapBorderStyle(style.border.right)
              if (style.border.bottom?.style) borders.bottom = mapBorderStyle(style.border.bottom)
              if (style.border.left?.style) borders.left = mapBorderStyle(style.border.left)
              if (Object.keys(borders).length > 0) format.borders = borders
            }

            // Text alignment
            if (style.alignment?.horizontal) {
              const align = style.alignment.horizontal
              if (align === 'left' || align === 'center' || align === 'right') {
                format.textAlign = align
              }
            }

            // Vertical alignment (top/center/bottom -> top/middle/bottom)
            const verticalAlign = mapExcelVerticalAlign(style.alignment?.vertical)
            if (verticalAlign) format.verticalAlign = verticalAlign

            // Text wrap
            if (style.alignment?.wrapText === true) format.textWrap = true

            // Apply format to cell
            if (Object.keys(format).length > 0) {
              const visualKeys = ['bgColor', 'fontColor', 'bold', 'italic', 'strikethrough', 'borders', 'fontFamily']
              if (visualKeys.some((k) => k in format)) visualStylesApplied += 1
              if ('numberFormat' in format) numberFormatsApplied += 1
              if (!sheet.cells[cellId]) {
                sheet.cells[cellId] = { value: null, format: format as CellData['format'] }
              } else {
                sheet.cells[cellId].format = { ...sheet.cells[cellId].format, ...format } as CellData['format']
              }
            }
          }
        }
      }
    }

    if (originalRows > parsed.importedRows || originalCols > parsed.importedCols) {
      sheetLimitHits.push({
        sheetName: name,
        originalRows,
        originalCols,
        importedRows: parsed.importedRows,
        importedCols: parsed.importedCols,
      })
    }

    // Extract column widths from Excel's !cols metadata
    if (ws && (ws as Record<string, unknown>)['!cols']) {
      const cols = (ws as Record<string, unknown>)['!cols'] as Array<{ wpx?: number; wch?: number; width?: number; hidden?: boolean } | undefined>
      const columnWidths: Record<number, number> = {}
      const hiddenCols: Record<number, true> = {}
      for (let i = 0; i < Math.min(cols.length, maxCols); i++) {
        const colDef = cols[i]
        if (!colDef) continue
        // wpx = width in pixels; wch = width in characters; width = width in Excel's character units
        if (colDef.wpx && colDef.wpx > 0) {
          columnWidths[i] = Math.round(colDef.wpx)
        } else if (colDef.wch && colDef.wch > 0) {
          // Approximate pixel width from character width (1 char ≈ 7.5px + 5px padding)
          columnWidths[i] = Math.round(colDef.wch * 7.5 + 5)
        } else if (colDef.width && colDef.width > 0) {
          columnWidths[i] = Math.round(colDef.width * 7.5 + 5)
        }
        if (colDef.hidden) hiddenCols[i] = true
      }
      if (Object.keys(columnWidths).length > 0) {
        sheet.columnWidths = columnWidths
      }
      if (Object.keys(hiddenCols).length > 0) {
        sheet.hiddenCols = hiddenCols
      }
    }

    // Extract row heights from Excel's !rows metadata
    if (ws && (ws as Record<string, unknown>)['!rows']) {
      const rows = (ws as Record<string, unknown>)['!rows'] as Array<{ hpx?: number; hpt?: number; hidden?: boolean } | undefined>
      const rowHeights: Record<number, number> = {}
      const hiddenRows: Record<number, true> = {}
      for (let i = 0; i < Math.min(rows.length, maxRows); i++) {
        const rowDef = rows[i]
        if (!rowDef) continue
        // hpx = height in pixels; hpt = height in points
        if (rowDef.hpx && rowDef.hpx > 0) {
          rowHeights[i] = Math.round(rowDef.hpx)
        } else if (rowDef.hpt && rowDef.hpt > 0) {
          // Convert points to pixels (1pt ≈ 1.333px)
          rowHeights[i] = Math.round(rowDef.hpt * 1.333)
        }
        if (rowDef.hidden) hiddenRows[i] = true
      }
      if (Object.keys(rowHeights).length > 0) {
        sheet.rowHeights = rowHeights
      }
      if (Object.keys(hiddenRows).length > 0) {
        sheet.hiddenRows = hiddenRows
      }
    }

    // Extract merged cell regions — canonical range refs (e.g. "A1:C1")
    if (ws && (ws as Record<string, unknown>)['!merges']) {
      const merges = (ws as Record<string, unknown>)['!merges'] as Array<{ s: { r: number; c: number }; e?: { r: number; c: number } }>
      const refs: string[] = []
      for (const merge of merges) {
        if (!merge?.s) continue
        const { r, c } = merge.s
        if (r >= maxRows || c >= maxCols) continue
        if (merge.e) {
          const er = Math.min(merge.e.r, maxRows - 1)
          const ec = Math.min(merge.e.c, maxCols - 1)
          if (er < r || ec < c) continue
          refs.push(`${refToCell(r, c)}:${refToCell(er, ec)}`)
        } else {
          refs.push(refToCell(r, c))
        }
      }
      if (refs.length > 0) sheet.mergedCells = refs.sort()
    }
    // Excel's AutoFilter: the sheet opens with its filter turned on. The parser reads only the
    // range, not the criteria; rows Excel had filtered out arrive as hidden rows (above).
    if (ws && (ws as Record<string, unknown>)['!autofilter']) sheet.filters = []

    return sheet
  })

  const warnings: string[] = sheetLimitHits.map((hit) => (
    `Imported sheet "${hit.sheetName}" with limits ${hit.importedRows}/${hit.originalRows} rows and ${hit.importedCols}/${hit.originalCols} columns.`
  ))

  if (formulaCellsWithoutCachedValue > 0) {
    warnings.push(
      `${formulaCellsWithoutCachedValue} formula${formulaCellsWithoutCachedValue === 1 ? '' : 's'} had no Excel cached value; live evaluation may differ from Excel.`,
    )
  }
  if (arrayFormulaFollowers > 0) {
    const ranges = arrayFormulaRanges.size
    warnings.push(
      `${arrayFormulaFollowers} cell${arrayFormulaFollowers === 1 ? '' : 's'} from ${ranges} array/spill formula${ranges === 1 ? '' : 's'} ${arrayFormulaFollowers === 1 ? 'was' : 'were'} imported as ${arrayFormulaFollowers === 1 ? 'a static value' : 'static values'}; only the top-left cell keeps the formula, so editing it will not update the rest.`,
    )
  }
  // Only warn when style objects were present but nothing at all could be
  // applied — do not warn for plain unstyled files (styleObjectsSeen === 0),
  // nor for workbooks whose only styling is number formats, which are valid
  // but intentionally non-visual.
  if (styleObjectsSeen > 0 && visualStylesApplied === 0 && numberFormatsApplied === 0) {
    warnings.push(
      'Style metadata was present but no visual styles (fill/font/borders) could be applied.',
    )
  }

  if (!sheets.length) {
    return {
      workbook: createEmptyWorkbook(baseName),
      meta: {
        appliedMaxRows: maxRows,
        appliedMaxCols: maxCols,
        sheetLimitHits,
        warnings,
      },
    }
  }

  // Open on a tab the user can see. Excel never shows a hidden tab (Hidden 1 or 2),
  // and old workbooks often start with an empty cover or setup tab. SheetJS does not
  // expose Excel's saved active tab, so pick the first visible tab with data.
  // ponytail: approximates Excel's saved tab; parse workbook.xml activeTab if users report the wrong tab.
  const hiddenTabs = new Set(
    (book.Workbook?.Sheets ?? []).filter((s) => s.Hidden).map((s) => (s.name ?? '').slice(0, 31)),
  )
  const visibleSheets = sheets.filter((s) => !hiddenTabs.has(s.name))
  const openSheet =
    visibleSheets.find((s) => Object.keys(s.cells).length > 0) ?? visibleSheets[0] ?? sheets[0]

  return {
    workbook: {
      id: uuid(),
      name: baseName,
      sheets,
      activeSheetId: openSheet.id,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
    meta: {
      appliedMaxRows: maxRows,
      appliedMaxCols: maxCols,
      sheetLimitHits,
      warnings,
    },
  }
}

export async function importWorkbookFromFile(file: File): Promise<WorkbookData> {
  const result = await importWorkbookFromFileWithMeta(file)
  return result.workbook
}

/** Internal number-format key -> Excel format code (inverse of mapExcelNumFmt). */
const EXCEL_NUM_FMT: Record<string, string> = {
  number: '#,##0.00',
  'number-int': '#,##0',
  'number-neg-red': '#,##0.00;[Red]-#,##0.00',
  currency: '$#,##0.00',
  'currency-int': '$#,##0',
  'currency-gbp': '£#,##0.00',
  'currency-eur': '€#,##0.00',
  'currency-jpy': '¥#,##0',
  accounting: '$#,##0.00',
  'accounting-neg': '$#,##0.00_);($#,##0.00)',
  date: 'm/d/yyyy',
  'date-iso': 'yyyy-mm-dd',
  'date-long': 'mmmm d, yyyy',
  'date-short-eu': 'dd/mm/yyyy',
  'date-mmm-yy': 'mmm-yy',
  'date-d-mmm': 'd-mmm',
  time: 'h:mm AM/PM',
  'time-24': 'hh:mm',
  'time-seconds': 'h:mm:ss AM/PM',
  datetime: 'm/d/yyyy h:mm AM/PM',
  percent: '0.0%',
  'percent-int': '0%',
  fraction: '# ?/?',
  scientific: '0.00E+00',
  text: '@',
}

/**
 * Overlay real formulas and number formats onto a sheet built by aoa_to_sheet,
 * which would otherwise store "=A1+B1" as a text string.
 */
function applyFormulasAndFormats(ws: XLSX.WorkSheet, sheet: SheetData): void {
  for (const [cellId, cell] of Object.entries(sheet.cells)) {
    const addr = XLSX.utils.encode_cell((({ row, col }) => ({ r: row, c: col }))(cellToRef(cellId)))
    const z = cell.format?.numberFormat ? EXCEL_NUM_FMT[cell.format.numberFormat] : undefined
    const formula = typeof cell.formula === 'string' && cell.formula.startsWith('=') ? cell.formula.slice(1) : null
    if (formula === null && !z) continue

    let out: XLSX.CellObject = ws[addr] ?? { t: 'z' }
    if (formula !== null) {
      const v = cell.value
      out = typeof v === 'number' ? { t: 'n', v, f: formula }
        : typeof v === 'boolean' ? { t: 'b', v, f: formula }
        : typeof v === 'string' ? { t: 's', v, f: formula }
        : { t: 'n', f: formula }
    }
    if (z) out.z = z
    ws[addr] = out
  }
}

export function buildXlsxWorkbook(workbook: WorkbookData): XLSX.WorkBook {
  const book = XLSX.utils.book_new()
  for (const sheet of workbook.sheets) {
    const ws = XLSX.utils.aoa_to_sheet(sheetToMatrix(sheet))
    applyFormulasAndFormats(ws, sheet)
    if (sheet.mergedCells && sheet.mergedCells.length > 0) {
      const merges: Array<{ s: { r: number; c: number }; e: { r: number; c: number } }> = []
      for (const ref of sheet.mergedCells) {
        const parsed = parseMergeRange(ref)
        if (parsed) {
          merges.push({
            s: { r: parsed.startRow, c: parsed.startCol },
            e: { r: parsed.endRow, c: parsed.endCol },
          })
        }
      }
      if (merges.length > 0) ws['!merges'] = merges
    }

    const colKeys = new Set([
      ...Object.keys(sheet.columnWidths || {}).map(Number),
      ...Object.keys(sheet.hiddenCols || {}).map(Number),
    ])
    if (colKeys.size > 0) {
      const maxCol = Math.max(...colKeys)
      const cols: Array<{ wpx?: number; hidden?: boolean }> = []
      for (let c = 0; c <= maxCol; c++) {
        const wpx = sheet.columnWidths?.[c]
        const hidden = sheet.hiddenCols?.[c] === true
        if (wpx != null || hidden) cols[c] = { ...(wpx != null ? { wpx } : {}), ...(hidden ? { hidden: true } : {}) }
        else cols[c] = {}
      }
      ws['!cols'] = cols
    }

    const rowKeys = new Set([
      ...Object.keys(sheet.rowHeights || {}).map(Number),
      ...Object.keys(sheet.hiddenRows || {}).map(Number),
    ])
    if (rowKeys.size > 0) {
      const maxRow = Math.max(...rowKeys)
      const rows: Array<{ hpx?: number; hidden?: boolean }> = []
      for (let r = 0; r <= maxRow; r++) {
        const hpx = sheet.rowHeights?.[r]
        const hidden = sheet.hiddenRows?.[r] === true
        if (hpx != null || hidden) rows[r] = { ...(hpx != null ? { hpx } : {}), ...(hidden ? { hidden: true } : {}) }
        else rows[r] = {}
      }
      ws['!rows'] = rows
    }

    if (sheet.filters) {
      // A turned-on filter becomes Excel's AutoFilter over the data: header row to last data row,
      // across the used columns (what Data > Filter picks). The writer cannot store the criteria.
      const used = XLSX.utils.decode_range(ws['!ref'] || 'A1')
      const top = Math.min(findHeaderRow(sheet), used.e.r)
      ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: top, c: used.s.c }, e: { r: used.e.r, c: used.e.c } }) }
    }
    XLSX.utils.book_append_sheet(book, ws, sheet.name.slice(0, 31))
  }
  return book
}

export function exportWorkbookToXlsx(workbook: WorkbookData, filename?: string): void {
  const book = buildXlsxWorkbook(workbook)
  const safeName = (filename ?? workbook.name).replace(/[^\w\s-]/g, '').trim() || 'workbook'
  XLSX.writeFile(book, `${safeName}.xlsx`)
}

export function exportSheetToCsv(sheet: SheetData, filename: string): void {
  const matrix = sheetToMatrix(sheet)
  const csv = matrix.map((row) =>
    row
      .map((cell) => {
        const val = cell == null ? '' : String(cell)
        return val.includes(',') || val.includes('"') || val.includes('\n') || val.includes('\r')
          ? `"${val.replace(/"/g, '""')}"`
          : val
      })
      .join(','),
  ).join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${filename}.csv`
  anchor.click()
  URL.revokeObjectURL(url)
}
