/**
 * InsertFunctionDialog — the fx button's "Insert Function" dialog.
 *
 * Layout follows Excel's: search box, category dropdown, function list, and a
 * description pane with syntax. Search also matches plain-language tasks
 * ("remove duplicates") and offers a ready-to-use example for each.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { X, Search } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { useFocusTrap } from '@/hooks/useFocusTrap'
import { CORE_FUNCTIONS, EXTENDED_FUNCTIONS, mergeFunctionSources, type FunctionInfo } from '@/engine/functionCatalog'
import { localizeFormula } from '@/lib/formulaLocale'
import { localFunctionName } from '@/lib/functionNames'
import { FORMULA_TASKS, searchTasks, fillExample, type FormulaTask } from '@/lib/formulaTasks'

interface Props {
  open: boolean
  onClose: () => void
  /** Text to place in the active cell. A full formula (starts with "=") or a function opener such as "=SUM(". */
  onInsert: (text: string, kind: 'function' | 'example') => void
  /** Current selection as A1 text, used to fill examples. */
  selectionRef: string
}

type Item = { kind: 'task'; task: FormulaTask } | { kind: 'fn'; fn: FunctionInfo }

const ALL = '__all'
const TASKS = '__tasks'

export function InsertFunctionDialog({ open, onClose, onInsert, selectionRef }: Props) {
  const engine = useStore((s) => s.engine)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(TASKS)
  const [index, setIndex] = useState(0)
  const searchRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const containerRef = useFocusTrap<HTMLDivElement>(open, onClose)

  const functions = useMemo<FunctionInfo[]>(
    () => engine?.getFunctionList() ?? mergeFunctionSources(CORE_FUNCTIONS, EXTENDED_FUNCTIONS),
    [engine],
  )
  const byName = useMemo(() => new Map(functions.map((f) => [f.name.toUpperCase(), f])), [functions])
  const categories = useMemo(() => [...new Set(functions.map((f) => f.category))].sort(), [functions])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setCategory(TASKS)
    setIndex(0)
    setTimeout(() => searchRef.current?.focus(), 50)
  }, [open])

  const items = useMemo<Item[]>(() => {
    const q = query.trim().toLowerCase()
    const tasks: Item[] = (q ? searchTasks(q).map((m) => m.task) : FORMULA_TASKS).map((task) => ({ kind: 'task', task }))
    const fns: Item[] = functions
      .filter((f) => !q || f.name.toLowerCase().includes(q) || localFunctionName(f.name).toLowerCase().includes(q) || f.description.toLowerCase().includes(q))
      .sort((a, b) => {
        const ap = q && a.name.toLowerCase().startsWith(q) ? 0 : 1
        const bp = q && b.name.toLowerCase().startsWith(q) ? 0 : 1
        return ap - bp || a.name.localeCompare(b.name)
      })
      .map((fn) => ({ kind: 'fn', fn }))
    if (category === TASKS) return q ? [...tasks, ...fns] : tasks
    if (category === ALL) return q ? [...tasks, ...fns] : fns
    return fns.filter((i) => i.kind === 'fn' && i.fn.category === category)
  }, [query, category, functions])

  useEffect(() => { setIndex(0) }, [items.length, query, category])
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [index])

  const selected = items[index]
  const selectedFn = selected && (selected.kind === 'fn' ? selected.fn : byName.get(selected.task.fn.toUpperCase()))

  const insertFunction = () => {
    if (!selectedFn) return
    onInsert(`=${localFunctionName(selectedFn.name)}(`, 'function')
    onClose()
  }
  const insertExample = () => {
    if (selected?.kind !== 'task') return
    onInsert(localizeFormula(fillExample(selected.task.example, selectionRef)), 'example')
    onClose()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => Math.min(items.length - 1, i + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => Math.max(0, i - 1)) }
    else if (e.key === 'Enter') {
      if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLSelectElement) return
      e.preventDefault()
      if (selected?.kind === 'task') insertExample()
      else insertFunction()
    }
  }

  if (!open) return null
  const border = { borderColor: 'var(--neutral-200)' }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-4">
      <div className="absolute inset-0" style={{ background: 'oklch(0.1 0.02 250 / 0.4)', backdropFilter: 'blur(2px)' }} onClick={onClose} />
      <div
        ref={containerRef}
        data-insert-fn-dialog
        role="dialog"
        aria-modal="true"
        aria-labelledby="insert-fn-title"
        onKeyDown={onKeyDown}
        className="relative flex flex-col w-full md:w-[640px] max-w-full h-[85vh] md:h-[480px] rounded-t-2xl md:rounded-xl border shadow-2xl animate-slide-up"
        style={{ background: 'var(--surface-panel)', ...border }}
      >
        <div className="flex items-center justify-between px-4 pt-3 pb-2">
          <h3 id="insert-fn-title" className="text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>Insert Function</h3>
          <button type="button" onClick={onClose} className="p-2 rounded-lg" style={{ color: 'var(--neutral-400)' }} aria-label="Close">
            <X size={14} />
          </button>
        </div>

        <div className="px-4 space-y-2">
          <label className="block text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }} htmlFor="insert-fn-search">
            Search for a function or describe what you want to do
          </label>
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--neutral-400)' }} />
            <input
              id="insert-fn-search"
              ref={searchRef}
              data-focus-on-open
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='e.g. "count cells that match" or VLOOKUP'
              className="w-full pl-8 pr-3 py-2 text-sm border rounded-lg outline-none focus:ring-2"
              style={{ ...border, color: 'var(--ink-primary)' }}
              autoComplete="off"
              role="combobox"
              aria-expanded="true"
              aria-controls="insert-fn-list"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }} htmlFor="insert-fn-cat">Or select a category:</label>
            <select
              id="insert-fn-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-2 py-1 text-xs border rounded-lg"
              style={{ ...border, color: 'var(--ink-primary)', background: 'var(--surface-panel)' }}
            >
              <option value={TASKS}>Common tasks</option>
              <option value={ALL}>All</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-3 px-4 py-3">
          <div
            id="insert-fn-list"
            ref={listRef}
            role="listbox"
            aria-label="Functions"
            className="md:w-[45%] flex-1 md:flex-none min-h-0 overflow-y-auto border rounded-lg"
            style={border}
          >
            {items.length === 0 && (
              <p className="p-3 text-xs" style={{ color: 'var(--ink-secondary)' }}>
                Nothing matches "{query}". Try a simpler word, like "sum", "date" or "text".
              </p>
            )}
            {items.map((item, i) => {
              const active = i === index
              const label = item.kind === 'task' ? item.task.goal : localFunctionName(item.fn.name)
              return (
                <div
                  key={item.kind === 'task' ? `t:${item.task.goal}` : `f:${item.fn.name}`}
                  role="option"
                  aria-selected={active}
                  onClick={() => setIndex(i)}
                  onDoubleClick={() => (item.kind === 'task' ? insertExample() : insertFunction())}
                  className="px-3 py-1.5 text-xs cursor-pointer"
                  style={active
                    ? { background: 'var(--accent-600)', color: 'white' }
                    : { color: 'var(--ink-primary)' }}
                >
                  {item.kind === 'fn' ? <span className="font-mono">{label}</span> : label}
                </div>
              )
            })}
          </div>

          <div className="md:flex-1 min-h-0 overflow-y-auto text-xs space-y-2" style={{ color: 'var(--ink-primary)' }} aria-live="polite">
            {selected?.kind === 'task' && (
              <>
                <p className="font-semibold">{selected.task.goal}</p>
                <p style={{ color: 'var(--ink-secondary)' }}>Use <span className="font-mono font-semibold">{localFunctionName(selected.task.fn)}</span></p>
                <div className="font-mono text-[11px] p-2 rounded-lg border break-all" style={{ ...border, background: 'var(--neutral-50, transparent)' }}>
                  {localizeFormula(fillExample(selected.task.example, selectionRef))}
                </div>
                {selected.task.note && <p style={{ color: 'var(--ink-secondary)' }}>{selected.task.note}</p>}
              </>
            )}
            {selectedFn && (
              <div className="space-y-1">
                {selected?.kind === 'fn' && <p className="font-semibold font-mono">{localFunctionName(selectedFn.name)}</p>}
                <p className="font-mono text-[11px] break-all">{localizeFormula(selectedFn.syntax)}</p>
                <p style={{ color: 'var(--ink-secondary)' }}>{selectedFn.description}</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 px-4 pb-3">
          <button type="button" onClick={onClose} className="px-3 py-1.5 text-xs rounded-lg border" style={{ ...border, color: 'var(--ink-secondary)' }}>
            Cancel
          </button>
          {selected?.kind === 'task' && (
            <button type="button" onClick={insertExample} className="px-3 py-1.5 text-xs rounded-lg border" style={{ ...border, color: 'var(--ink-primary)' }}>
              Insert example
            </button>
          )}
          <button
            type="button"
            onClick={insertFunction}
            disabled={!selectedFn}
            className="px-3 py-1.5 text-xs text-white rounded-lg font-medium disabled:opacity-50"
            style={{ background: 'var(--accent-600)' }}
          >
            {selected?.kind === 'task' ? 'Insert function' : 'OK'}
          </button>
        </div>
      </div>
    </div>
  )
}
