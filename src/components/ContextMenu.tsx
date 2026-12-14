import { useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useStore } from '@/store/useStore'
import { cellToRef } from '@/engine/spreadsheet'
import { getCellNotesService } from '@/lib/cellNotes'
import { AnchoredPanel } from '@/components/AnchoredPanel'
import {
  Copy, Scissors, ClipboardPaste, Trash2, Plus,
  ArrowDown, ArrowRight, Bold, Italic, Strikethrough, WrapText, Shield, StickyNote, X, Check,
  TableCellsMerge, TableCellsSplit, Eraser, EyeOff, Eye, Link, Unlink,
} from 'lucide-react'
import { indicesInSpan, resolveUnhideIndices } from '@/lib/rowColVisibility'

interface ContextAction {
  icon: ReactNode
  label: string
  shortcut?: string
  action: () => void
}

export function ContextMenu() {
  const {
    contextMenu,
    setContextMenu,
    copy,
    cut,
    paste,
    pushHistory,
    insertRow,
    insertColumn,
    deleteRow,
    deleteColumn,
    setRangeFormat,
    setCellValue,
    mergeSelection,
    unmergeSelection,
    clearRangeFormat,
    setSelection,
    selection,
    activeSheetId,
    hideRows,
    hideCols,
    unhideRows,
    unhideCols,
    getActiveSheet,
  } = useStore(useShallow((s) => ({
    contextMenu: s.contextMenu,
    setContextMenu: s.setContextMenu,
    copy: s.copy,
    cut: s.cut,
    paste: s.paste,
    pushHistory: s.pushHistory,
    insertRow: s.insertRow,
    insertColumn: s.insertColumn,
    deleteRow: s.deleteRow,
    deleteColumn: s.deleteColumn,
    setRangeFormat: s.setRangeFormat,
    setCellValue: s.setCellValue,
    mergeSelection: s.mergeSelection,
    unmergeSelection: s.unmergeSelection,
    clearRangeFormat: s.clearRangeFormat,
    setSelection: s.setSelection,
    selection: s.selection,
    activeSheetId: s.activeSheetId,
    hideRows: s.hideRows,
    hideCols: s.hideCols,
    unhideRows: s.unhideRows,
    unhideCols: s.unhideCols,
    getActiveSheet: s.getActiveSheet,
  })))

  const [noteMode, setNoteMode] = useState<'idle' | 'editing'>('idle')
  const [noteText, setNoteText] = useState('')
  const noteRef = useRef<HTMLTextAreaElement>(null)

  const close = useCallback(() => setContextMenu(null), [setContextMenu])

  useEffect(() => {
    setNoteMode('idle')
    setNoteText('')
  }, [contextMenu?.cell])

  useEffect(() => {
    if (noteMode === 'editing') {
      requestAnimationFrame(() => noteRef.current?.focus())
    }
  }, [noteMode])

  const listRef = useRef<HTMLDivElement>(null)

  // Keyboard entry: focus the first action when the menu opens (the fill /
  // textarea path keeps its own autofocus). AnchoredPanel restores focus to
  // the grid on close via its prev-focus capture.
  useEffect(() => {
    if (!contextMenu || noteMode !== 'idle') return
    const raf = requestAnimationFrame(() => {
      listRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
    })
    return () => cancelAnimationFrame(raf)
  }, [contextMenu, noteMode])

  const handleListKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    const buttons = [...(listRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])]
    if (buttons.length === 0) return
    e.preventDefault()
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement)
    let next: number
    if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = buttons.length - 1
    else if (e.key === 'ArrowDown') next = current < 0 ? 0 : (current + 1) % buttons.length
    else next = current < 0 ? buttons.length - 1 : (current - 1 + buttons.length) % buttons.length
    buttons[next]?.focus()
  }

  if (!contextMenu) return null

  const ref = cellToRef(contextMenu.cell)
  const notesService = getCellNotesService()
  const sheetId = activeSheetId
  const existingNote = notesService.getNote(sheetId, contextMenu.cell)

  const openNoteEditor = () => {
    setNoteText(existingNote?.text ?? '')
    setNoteMode('editing')
  }

  const commitNote = () => {
    const trimmed = noteText.trim()
    if (trimmed) {
      notesService.setNote(sheetId, contextMenu.cell, trimmed)
    } else if (existingNote) {
      notesService.removeNote(sheetId, contextMenu.cell)
    }
    close()
  }

  const handleNoteKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      commitNote()
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
    }
    e.stopPropagation()
  }

  const runAndClose = (action: () => void) => {
    action()
    close()
  }

  const menuItems: Array<ContextAction | null> = [
    { icon: <Copy size={13} />, label: 'Copy', shortcut: 'Ctrl+C', action: () => runAndClose(copy) },
    { icon: <Scissors size={13} />, label: 'Cut', shortcut: 'Ctrl+X', action: () => runAndClose(cut) },
    { icon: <ClipboardPaste size={13} />, label: 'Paste', shortcut: 'Ctrl+V', action: () => runAndClose(paste) },
    {
      icon: <ClipboardPaste size={13} />,
      label: 'Paste Transpose',
      action: () => runAndClose(() => useStore.getState().pasteTranspose()),
    },
    null,
    {
      icon: <Plus size={13} />,
      label: 'Insert Row Below',
      action: () => runAndClose(() => { pushHistory('Insert row'); insertRow(ref.row) }),
    },
    {
      icon: <ArrowDown size={13} />,
      label: 'Insert Column Right',
      action: () => runAndClose(() => { pushHistory('Insert column'); insertColumn(ref.col) }),
    },
    null,
    {
      icon: <Trash2 size={13} />,
      label: 'Delete Row',
      action: () => runAndClose(() => { pushHistory('Delete row'); deleteRow(ref.row) }),
    },
    {
      icon: <ArrowRight size={13} />,
      label: 'Delete Column',
      action: () => runAndClose(() => { pushHistory('Delete column'); deleteColumn(ref.col) }),
    },
    null,
    {
      icon: <EyeOff size={13} />,
      label: 'Hide Rows',
      action: () => runAndClose(() => {
        const sel = selection ?? { startRow: ref.row, startCol: ref.col, endRow: ref.row, endCol: ref.col }
        pushHistory('Hide rows')
        hideRows(indicesInSpan(sel.startRow, sel.endRow))
      }),
    },
    {
      icon: <Eye size={13} />,
      label: 'Unhide Rows',
      action: () => runAndClose(() => {
        const sel = selection ?? { startRow: ref.row, startCol: ref.col, endRow: ref.row, endCol: ref.col }
        const rows = resolveUnhideIndices(getActiveSheet().hiddenRows, sel.startRow, sel.endRow)
        if (rows.length === 0) return
        pushHistory('Unhide rows')
        unhideRows(rows)
      }),
    },
    {
      icon: <EyeOff size={13} />,
      label: 'Hide Columns',
      action: () => runAndClose(() => {
        const sel = selection ?? { startRow: ref.row, startCol: ref.col, endRow: ref.row, endCol: ref.col }
        pushHistory('Hide columns')
        hideCols(indicesInSpan(sel.startCol, sel.endCol))
      }),
    },
    {
      icon: <Eye size={13} />,
      label: 'Unhide Columns',
      action: () => runAndClose(() => {
        const sel = selection ?? { startRow: ref.row, startCol: ref.col, endRow: ref.row, endCol: ref.col }
        const cols = resolveUnhideIndices(getActiveSheet().hiddenCols, sel.startCol, sel.endCol)
        if (cols.length === 0) return
        pushHistory('Unhide columns')
        unhideCols(cols)
      }),
    },
    null,
    {
      icon: <Bold size={13} />,
      label: 'Bold',
      shortcut: 'Ctrl+B',
      action: () => runAndClose(() => setRangeFormat({ bold: true })),
    },
    {
      icon: <Italic size={13} />,
      label: 'Italic',
      shortcut: 'Ctrl+I',
      action: () => runAndClose(() => setRangeFormat({ italic: true })),
    },
    {
      icon: <Strikethrough size={13} />,
      label: 'Strikethrough',
      shortcut: 'Ctrl+5',
      action: () => runAndClose(() => setRangeFormat({ strikethrough: true })),
    },
    {
      icon: <WrapText size={13} />,
      label: 'Wrap Text',
      action: () => runAndClose(() => setRangeFormat({ textWrap: true })),
    },
    null,
    {
      icon: <Trash2 size={13} />,
      label: 'Clear Cell',
      action: () => runAndClose(() => { pushHistory('Clear'); setCellValue(contextMenu.cell, null) }),
    },
    {
      icon: <Eraser size={13} />,
      label: 'Clear Formatting',
      action: () => runAndClose(() => {
        const ref = cellToRef(contextMenu.cell)
        const inSelection = selection &&
          ref.row >= Math.min(selection.startRow, selection.endRow) &&
          ref.row <= Math.max(selection.startRow, selection.endRow) &&
          ref.col >= Math.min(selection.startCol, selection.endCol) &&
          ref.col <= Math.max(selection.startCol, selection.endCol)
        if (!inSelection) {
          setSelection({ startRow: ref.row, startCol: ref.col, endRow: ref.row, endCol: ref.col })
        }
        clearRangeFormat()
      }),
    },
    ...(selection ? [
      null,
      {
        icon: <TableCellsMerge size={13} />,
        label: 'Merge Cells',
        action: () => runAndClose(() => { pushHistory('Merge cells'); mergeSelection() }),
      },
      {
        icon: <TableCellsSplit size={13} />,
        label: 'Unmerge Cells',
        action: () => runAndClose(() => { pushHistory('Unmerge cells'); unmergeSelection() }),
      },
    ] : []),
    null,
    {
      icon: <Shield size={13} />,
      label: 'Data Validation',
      action: () => runAndClose(() => useStore.getState().setShowValidationDialog(true)),
    },
    null,
    {
      icon: <Link size={13} />,
      label: getActiveSheet().cells[contextMenu.cell]?.hyperlink ? 'Edit Link' : 'Insert Link',
      action: () => runAndClose(() => {
        setSelection({ startRow: ref.row, startCol: ref.col, endRow: ref.row, endCol: ref.col })
        useStore.getState().setShowHyperlinkDialog(true)
      }),
    },
    ...(getActiveSheet().cells[contextMenu.cell]?.hyperlink ? [{
      icon: <Unlink size={13} />,
      label: 'Remove Link',
      action: () => runAndClose(() => {
        pushHistory('Remove link')
        useStore.getState().setCellHyperlink(contextMenu.cell, null)
      }),
    }] : []),
    null,
    {
      icon: <StickyNote size={13} />,
      label: existingNote ? 'Edit Note' : 'Add Note',
      action: openNoteEditor,
    },
    ...(existingNote ? [{
      icon: <Trash2 size={13} />,
      label: 'Remove Note',
      action: () => runAndClose(() => notesService.removeNote(sheetId, contextMenu.cell)),
    }] : []),
  ]

  return (
    <AnchoredPanel
      open
      onClose={close}
      anchorPoint={{ x: contextMenu.x, y: contextMenu.y }}
      width={220}
      maxHeight={noteMode === 'editing' ? 260 : 420}
      aria-label={`Cell actions for ${contextMenu.cell}`}
      className="rounded-xl border py-1.5 shadow-xl"
      style={{ background: 'var(--surface-panel)', borderColor: 'var(--neutral-200)' }}
    >
      <div className="px-3 py-1 text-[10px] font-mono select-none" style={{ color: 'var(--ink-muted)' }}>
        {contextMenu.cell}
      </div>

      {noteMode === 'editing' ? (
        <div className="px-3 pb-3 space-y-2">
          <p className="text-[11px] font-medium" style={{ color: 'var(--ink-secondary)' }}>
            {existingNote ? 'Edit note' : 'Add note'}
          </p>
          <textarea
            ref={noteRef}
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            onKeyDown={handleNoteKeyDown}
            rows={3}
            placeholder="Type a note… (Ctrl+Enter to save)"
            className="w-full resize-none rounded-lg border px-2.5 py-2 text-xs outline-none transition-colors focus:ring-2"
            style={{ borderColor: 'var(--neutral-200)', color: 'var(--ink-primary)' }}
          />
          <div className="flex gap-1.5 justify-end">
            <button
              type="button"
              onClick={close}
              className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] rounded-lg border transition-colors"
              style={{ borderColor: 'var(--neutral-200)', color: 'var(--ink-secondary)' }}
            >
              <X size={11} /> Cancel
            </button>
            <button
              type="button"
              onClick={commitNote}
              className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] rounded-lg text-white transition-colors"
              style={{ background: 'var(--accent-600)' }}
            >
              <Check size={11} /> Save
            </button>
          </div>
        </div>
      ) : (
        <div ref={listRef} onKeyDown={handleListKeyDown}>
        {menuItems.map((item, i) => {
          if (!item) {
            return <div key={i} className="my-1" style={{ borderTop: '1px solid var(--neutral-100)' }} />
          }
          return (
            <button
              key={i}
              type="button"
              className="w-full flex items-center gap-2.5 px-3 py-2.5 sm:py-1.5 text-sm sm:text-xs transition-colors"
              style={{ color: 'var(--ink-primary)' }}
              onMouseOver={(e) => {
                e.currentTarget.style.background = 'var(--accent-50)'
                e.currentTarget.style.color = 'var(--accent-700)'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.background = 'transparent'
                e.currentTarget.style.color = 'var(--ink-primary)'
              }}
              onClick={item.action}
            >
              <span style={{ color: 'var(--neutral-400)' }}>{item.icon}</span>
              <span className="flex-1 text-left">{item.label}</span>
              {item.shortcut && (
                <span className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>{item.shortcut}</span>
              )}
            </button>
          )
        })}
        </div>
      )}
    </AnchoredPanel>
  )
}
