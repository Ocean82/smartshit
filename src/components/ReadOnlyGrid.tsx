import { useMemo } from 'react'
import type { CSSProperties } from 'react'
import type { SheetData } from '@/types'
import { refToCell, cellToRef } from '@/engine/spreadsheet'
import { textDecorationStyle, isWrapEnabled } from '@/lib/cellFormat'
import { buildVisibleRowIndices, buildVisibleColIndices } from '@/lib/rowColVisibility'

/** Convert a zero-based column index to a spreadsheet label (A, B, ..., Z, AA, AB). */
export function columnLabel(index: number): string {
  let n = index + 1
  let label = ''
  while (n > 0) {
    const rem = (n - 1) % 26
    label = String.fromCharCode(65 + rem) + label
    n = Math.floor((n - 1) / 26)
  }
  return label
}

/** Render caps: a shared/preview sheet can be attacker-shaped (one cell at
 *  A100000); rendering the full bounding rectangle hung the tab. */
const MAX_RENDER_ROWS = 500
const MAX_RENDER_COLS = 100

/**
 * Lightweight read-only grid used for shared views and version previews.
 * Renders a plain HTML table — no editor/store dependency. Hidden rows and
 * columns are skipped (as in the main grid), and rendering is capped with a
 * truncation note when the sheet exceeds the caps.
 */
export function ReadOnlyGrid({ sheet }: { sheet: SheetData }) {
  const { displayRows, displayCols, totalRows, totalCols, truncated } = useMemo(() => {
    const cellIds = Object.keys(sheet.cells).filter(
      (id) => sheet.cells[id]?.value != null || sheet.cells[id]?.formula,
    )

    if (cellIds.length === 0) {
      return {
        displayRows: [] as number[],
        displayCols: [0, 1, 2, 3, 4, 5],
        totalRows: 0,
        totalCols: 6,
        truncated: false,
      }
    }

    let mR = 0
    let mC = 0
    for (const id of cellIds) {
      const ref = cellToRef(id)
      if (ref.row > mR) mR = ref.row
      if (ref.col > mC) mC = ref.col
    }

    const allRows = buildVisibleRowIndices(mR + 1, null, sheet.hiddenRows)
      ?? Array.from({ length: mR + 1 }, (_, i) => i)
    const allCols = buildVisibleColIndices(mC + 1, sheet.hiddenCols)
      ?? Array.from({ length: mC + 1 }, (_, i) => i)

    return {
      displayRows: allRows.slice(0, MAX_RENDER_ROWS),
      displayCols: allCols.slice(0, MAX_RENDER_COLS),
      totalRows: allRows.length,
      totalCols: allCols.length,
      truncated: allRows.length > MAX_RENDER_ROWS || allCols.length > MAX_RENDER_COLS,
    }
  }, [sheet.cells, sheet.hiddenRows, sheet.hiddenCols])

  const cellText = (row: number, col: number): string => {
    const cell = sheet.cells[refToCell(row, col)]
    if (cell?.displayValue) return String(cell.displayValue)
    if (cell?.value != null) return String(cell.value)
    return ''
  }

  return (
    <table className="border-collapse text-xs w-max min-w-full">
      <thead className="sticky top-0 z-10">
        <tr className="bg-gray-100">
          <th className="w-10 h-7 border border-gray-200 bg-gray-100 text-gray-400 font-normal text-center sticky left-0 z-20" />
          {displayCols.map((col) => (
            <th
              key={col}
              className="h-7 min-w-[80px] border border-gray-200 bg-gray-100 text-gray-600 font-medium text-center px-2"
            >
              {columnLabel(col)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {displayRows.map((actualRow) => (
          <tr key={actualRow} className="hover:bg-blue-50/30">
            <td className="w-10 h-7 border border-gray-200 bg-gray-50 text-gray-400 text-center font-normal sticky left-0 z-10">
              {actualRow + 1}
            </td>
            {displayCols.map((actualCol) => {
              const cellId = refToCell(actualRow, actualCol)
              const cellData = sheet.cells[cellId]
              const fmt = cellData?.format
              const text = cellText(actualRow, actualCol)

              const style: CSSProperties = {
                fontWeight: fmt?.bold ? 'bold' : undefined,
                fontStyle: fmt?.italic ? 'italic' : undefined,
                textDecoration: textDecorationStyle(fmt) || undefined,
                fontFamily: fmt?.fontFamily ?? undefined,
                verticalAlign: fmt?.verticalAlign ?? undefined,
                whiteSpace: isWrapEnabled(fmt) ? 'normal' : undefined,
                overflowWrap: isWrapEnabled(fmt) ? 'break-word' : undefined,
                color: fmt?.fontColor ?? undefined,
                backgroundColor: fmt?.bgColor ?? undefined,
                textAlign: fmt?.textAlign ?? 'left',
                fontSize: fmt?.fontSize ? `${fmt.fontSize}px` : undefined,
              }

              return (
                <td
                  key={actualCol}
                  className="h-7 min-w-[80px] border border-gray-200 px-2 py-0.5 truncate max-w-[200px]"
                  style={style}
                  title={text}
                >
                  {text}
                </td>
              )
            })}
          </tr>
        ))}
        {truncated && (
          <tr>
            <td
              colSpan={displayCols.length + 1}
              className="h-7 border border-gray-200 bg-gray-50 text-gray-500 text-center px-2"
            >
              Showing first {displayRows.length} of {totalRows} rows
              {totalCols > MAX_RENDER_COLS ? ` and first ${MAX_RENDER_COLS} of ${totalCols} columns` : ''} —
              open in smartsh!t to see the rest
            </td>
          </tr>
        )}
      </tbody>
    </table>
  )
}
