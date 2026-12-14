/**
 * Column header filter/sort popover (Excel-like value checklist).
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useStore } from '@/store/useStore'
import { AnchoredPanel } from '@/components/AnchoredPanel'
import { collectColumnUniqueValues } from '@/lib/columnFilterValues'
import { cellPassesFilter } from '@/lib/rowFilter'
import { findHeaderRow, findLastDataRow } from '@/lib/sheetSort'
import { colToLetter } from '@/lib/cellRef'
import { ChevronDown, Filter } from 'lucide-react'

interface ColumnFilterButtonProps {
  col: number
  isFiltered: boolean
}

export function ColumnFilterButton({ col, isFiltered }: ColumnFilterButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [checked, setChecked] = useState<Set<string>>(() => new Set())

  const { activeFilters, setFilters, sortByColumn, getComputedValue, getActiveSheet } = useStore(useShallow((s) => ({
    activeFilters: s.activeFilters,
    setFilters: s.setFilters,
    sortByColumn: s.sortByColumn,
    getComputedValue: s.getComputedValue,
    getActiveSheet: s.getActiveSheet,
  })))

  const sheet = getActiveSheet()
  const uniques = useMemo(() => {
    if (!open) return [] as string[]
    const headerRow = findHeaderRow(sheet)
    const endRow = findLastDataRow(sheet)
    return collectColumnUniqueValues({
      startRow: headerRow + 1,
      endRow: Math.max(headerRow + 1, endRow),
      column: col,
      getDisplay: (r, c) => getComputedValue(r, c),
    })
  }, [open, sheet, col, getComputedValue])

  // Whether the user has actually changed the checklist since open. A
  // condition filter (from FilterDialog) preselects only matching values;
  // Apply without touching anything must preserve it verbatim instead of
  // converting it to (or deleting it as) an all-selected values filter.
  const touchedRef = useRef(false)

  useEffect(() => {
    if (!open) return
    touchedRef.current = false
    const existing = activeFilters.find((f) => f.column === col)
    if (existing?.condition != null) {
      setChecked(new Set(uniques.filter((u) => cellPassesFilter(u, existing))))
    } else if (existing?.values) {
      const want = new Set(existing.values.map((v) => String(v).toLowerCase()))
      if (existing.includeBlank) want.add('')
      const mapped = new Set(uniques.filter((u) => want.has(u.toLowerCase())))
      setChecked(mapped)
    } else {
      setChecked(new Set(uniques))
    }
  }, [open, uniques, activeFilters, col])

  const allSelected = uniques.length > 0 && uniques.every((v) => checked.has(v))

  const toggle = (value: string) => {
    touchedRef.current = true
    setChecked((prev) => {
      const next = new Set(prev)
      if (next.has(value)) next.delete(value)
      else next.add(value)
      return next
    })
  }

  const closeAndRestoreFocus = () => {
    setOpen(false)
    btnRef.current?.focus()
  }

  const apply = () => {
    // Untouched condition filter: preserve it exactly (a values-list
    // snapshot would stop tracking new data, and allSelected used to delete
    // the condition outright). Touched: the checklist conversion is the
    // user's explicit choice.
    const existing = activeFilters.find((f) => f.column === col)
    if (existing?.condition != null && !touchedRef.current) {
      closeAndRestoreFocus()
      return
    }
    const others = activeFilters.filter((f) => f.column !== col)
    if (allSelected) {
      setFilters(others)
    } else {
      const values = [...checked].filter((v) => v !== '')
      const includeBlank = checked.has('')
      setFilters([...others, {
        column: col,
        values,
        includeBlank: includeBlank || undefined,
      }])
    }
    closeAndRestoreFocus()
  }

  const clearFilter = () => {
    setFilters(activeFilters.filter((f) => f.column !== col))
    closeAndRestoreFocus()
  }

  return (
    <>
      {/* Shown only while the sheet's filter is on, pinned to the header's right edge (clear of the
          resize handle) like Excel and Sheets, so a press on the column letter still selects it. */}
      <button
        ref={btnRef}
        type="button"
        title={isFiltered ? `Column ${colToLetter(col)} is filtered` : 'Filter / sort column'}
        aria-label={`Filter column ${colToLetter(col)}${isFiltered ? ' (filtered)' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-filter-button={col}
        className={`absolute right-2 top-1/2 -translate-y-1/2 z-20 flex items-center justify-center w-4 h-4 rounded border focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500 ${
          isFiltered
            ? 'text-amber-700 bg-amber-100 border-amber-300 hover:bg-amber-200'
            : 'text-gray-500 bg-white/80 border-gray-300 hover:bg-gray-200'
        }`}
        onClick={(e) => {
          e.stopPropagation()
          setOpen((v) => !v)
        }}
      >
        {isFiltered ? <Filter size={10} aria-hidden="true" /> : <ChevronDown size={11} aria-hidden="true" />}
      </button>
      <AnchoredPanel
        open={open}
        onClose={() => setOpen(false)}
        anchorRef={btnRef}
        width={220}
        maxHeight={320}
        align="end"
        aria-label="Column filter"
        className="rounded-lg shadow-xl border border-gray-200 text-xs z-50"
        style={{ background: 'var(--surface-panel)', color: 'var(--ink-primary)' }}
      >
        <div className="py-1">
          <button
            type="button"
            className="w-full text-left px-3 py-1.5 hover:bg-gray-100"
            onClick={() => { sortByColumn(col, 'asc'); closeAndRestoreFocus() }}
          >
            Sort A to Z
          </button>
          <button
            type="button"
            className="w-full text-left px-3 py-1.5 hover:bg-gray-100"
            onClick={() => { sortByColumn(col, 'desc'); closeAndRestoreFocus() }}
          >
            Sort Z to A
          </button>
          <div className="border-t border-gray-200 my-1" />
          <div className="flex gap-2 px-3 py-1">
            <button
              type="button"
              className="text-blue-600 hover:underline"
              onClick={() => { touchedRef.current = true; setChecked(new Set(uniques)) }}
            >
              Select All
            </button>
            <button
              type="button"
              className="text-blue-600 hover:underline"
              onClick={() => { touchedRef.current = true; setChecked(new Set()) }}
            >
              Clear
            </button>
          </div>
          <div className="max-h-40 overflow-y-auto border-t border-b border-gray-100 px-1 py-1">
            {uniques.length === 0 ? (
              <p className="px-2 py-1 text-gray-400">No values</p>
            ) : (
              uniques.map((v) => (
                <label
                  key={v === '' ? '__blank__' : v}
                  className="flex items-center gap-2 px-2 py-1 hover:bg-gray-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked.has(v)}
                    onChange={() => toggle(v)}
                  />
                  <span className="truncate">{v === '' ? '(blank)' : v}</span>
                </label>
              ))
            )}
          </div>
          <div className="flex justify-between gap-2 px-3 py-2">
            <button type="button" className="text-gray-500 hover:underline" onClick={clearFilter}>
              Clear filter
            </button>
            <button
              type="button"
              className="px-2 py-1 rounded bg-blue-600 text-white hover:bg-blue-700"
              onClick={apply}
            >
              Apply
            </button>
          </div>
        </div>
      </AnchoredPanel>
    </>
  )
}
