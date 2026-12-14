/**
 * FormulaBar — Dedicated formula/cell reference bar above the spreadsheet grid.
 *
 * Pattern inspired by Univer's FormulaBar: cell name box + formula editor.
 * Shows:
 * - Cell reference (e.g., "A1") or range (e.g., "A1:C3") on the left
 * - Formula/value content on the right (editable)
 * - Cancel (X) and Confirm (âœ“) buttons when editing
 */
import React, { lazy, Suspense, useCallback, useRef, useState } from 'react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { colToLetter, refToCell, cellToRef } from '@/engine/spreadsheet';
import { resolveNameBoxInput } from '@/lib/namedRanges';
import { X, Check, FunctionSquare, ChevronDown, ChevronUp } from 'lucide-react';
import { cancelActiveEdit, commitActiveEdit } from '@/components/grid/EditingController';
import { MAX_ROWS, MAX_COLS } from '@/components/grid/GridViewport';
import { toggleAbsoluteAtCaret } from '@/lib/formulaPoint';
import { replaceActiveToken } from '@/lib/formulaParse';
import { FormulaTextMirror } from '@/components/grid/FormulaTextMirror';
import { BAR_EDITOR_TYPE } from '@/components/grid/editorMetrics';
import { cellEditText } from '@/lib/parseTypedValue';

const InsertFunctionDialog = lazy(() => import('@/components/InsertFunctionDialog').then((m) => ({ default: m.InsertFunctionDialog })));

export function FormulaBar() {
  // Re-render only on selection / edit-state / active-sheet changes, not on
  // every unrelated store mutation. `sheet` is selected as the active sheet
  // object so cell edits (which produce a new sheet ref) still refresh the
  // displayed cell content. Action fns are stable references.
  const {
    selection,
    editingCell,
    editValue,
    sheet,
    setEditingCell,
    setEditValue,
    setSelection,
  } = useStore(
    useShallow((s) => ({
      selection: s.selection,
      editingCell: s.editingCell,
      editValue: s.editValue,
      sheet: s.getActiveSheet(),
      setEditingCell: s.setEditingCell,
      setEditValue: s.setEditValue,
      setSelection: s.setSelection,
    })),
  );
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const nameBoxRef = useRef<HTMLInputElement>(null);
  const [nameBoxValue, setNameBoxValue] = useState('');
  const [nameBoxEditing, setNameBoxEditing] = useState(false);
  const [nameBoxError, setNameBoxError] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showInsertFn, setShowInsertFn] = useState(false);

  // Derive the cell reference label
  const cellRef = (() => {
    if (!selection) return '';
    const { startRow, startCol, endRow, endCol } = selection;
    const start = `${colToLetter(startCol)}${startRow + 1}`;
    if (startRow === endRow && startCol === endCol) return start;
    const end = `${colToLetter(endCol)}${endRow + 1}`;
    return `${start}:${end}`;
  })();

  // Get current cell content for display
  const cellContent = (() => {
    if (editingCell) return editValue;
    if (!selection) return '';
    const cellId = refToCell(selection.startRow, selection.startCol);
    const cellData = sheet.cells[cellId];
    if (cellData) return cellEditText(cellData);
    return '';
  })();

  const isEditing = !!editingCell;
  const colored = isEditing && cellContent.startsWith('=');

  // Focusing the bar input starts editing the selected cell (if not already editing).
  const handleFocus = useCallback(() => {
    if (!selection || editingCell) return;
    const cellId = refToCell(selection.startRow, selection.startCol);
    const cellData = sheet.cells[cellId];
    setEditingCell(cellId);
    setEditValue(cellEditText(cellData));
  }, [selection, editingCell, sheet.cells, setEditingCell, setEditValue]);

  const focusGrid = () => document.querySelector<HTMLElement>('[data-spreadsheet-grid]')?.focus({ preventScroll: true });

  // Moving focus within the bar or to the in-cell editor keeps the edit open;
  // anywhere else commits (same as the in-cell editor).
  const handleBlur = useCallback((e: React.FocusEvent) => {
    const next = e.relatedTarget;
    if (next instanceof Element && next.closest('[data-formula-bar-input], [data-cell-editor], [data-insert-fn-dialog]')) return;
    commitActiveEdit();
  }, []);

  // Cancel the edit
  const cancelEdit = cancelActiveEdit;

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!editingCell) return;
    if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      commitActiveEdit();
      const ref = cellToRef(editingCell);
      const row = e.key === 'Enter' ? Math.min(MAX_ROWS - 1, ref.row + 1) : ref.row;
      const col = e.key === 'Enter' ? ref.col : (e.shiftKey ? Math.max(0, ref.col - 1) : Math.min(MAX_COLS - 1, ref.col + 1));
      setSelection({ startRow: row, startCol: col, endRow: row, endCol: col });
      focusGrid();
    } else if (e.key === 'F4' && e.target instanceof HTMLTextAreaElement) {
      e.preventDefault();
      toggleAbsoluteAtCaret(e.target);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEdit();
      focusGrid();
    }
  }, [editingCell, cancelEdit, setSelection]);
  // Name box: Go to Cell
  const handleNameBoxSubmit = useCallback((fromEnter = false) => {
    const st = useStore.getState();
    const target = resolveNameBoxInput(nameBoxValue, st.workbook.namedRanges ?? []);
    if (!target) {
      // Enter on unrecognised text keeps the box open and flags it; blur just closes.
      if (nameBoxValue.trim() && fromEnter) { setNameBoxError(true); return; }
      setNameBoxEditing(false);
      return;
    }
    if (target.sheetId && target.sheetId !== st.getActiveSheet().id) st.setActiveSheet(target.sheetId);
    setSelection(target.sel);
    // The grid scrolls with its real row heights, column widths and frozen panes.
    st.revealCell(target.sel.startRow, target.sel.startCol);
    setNameBoxEditing(false);
    // Enter-driven navigation: the input unmounts on close, so hand focus
    // back to the grid or keyboard navigation dies at <body>. Blur-driven
    // submits (fromEnter=false) deliberately do not steal focus.
    if (fromEnter) focusGrid();
  }, [nameBoxValue, setSelection]);

  const handleNameBoxKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleNameBoxSubmit(true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setNameBoxEditing(false);
      focusGrid();
    }
  }, [handleNameBoxSubmit]);

  // Remember the caret of the editor that had focus, so the insert lands where the user was typing.
  const insertCaretRef = useRef<number | null>(null);
  const openInsertFn = useCallback(() => {
    const a = document.activeElement;
    const inEditor = (a instanceof HTMLTextAreaElement || a instanceof HTMLInputElement)
      && a.matches('[data-formula-bar-input], [data-cell-editor]');
    insertCaretRef.current = inEditor ? a.selectionStart : null;
    setShowInsertFn(true);
  }, []);

  // Shift+F3 opens Insert Function (Excel's shortcut).
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F3' && e.shiftKey) { e.preventDefault(); openInsertFn(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openInsertFn]);

  // Put a function opener (at the caret) or a full example (replacing the cell text) into the
  // selected cell and keep editing it.
  const handleInsertFunction = useCallback((text: string, kind: 'function' | 'example') => {
    const st = useStore.getState();
    const sel = st.selection;
    if (!sel) return;
    const current = st.editingCell ? st.editValue : '';
    if (!st.editingCell) st.setEditingCell(refToCell(sel.startRow, sel.startCol));
    let next = text;
    let caret = text.length;
    if (kind === 'function' && current.startsWith('=')) {
      const at = Math.min(insertCaretRef.current ?? current.length, current.length);
      // Completes a half-typed name ("=SU" + SUM -> "=SUM("), otherwise inserts at the caret.
      const head = replaceActiveToken(current.slice(0, at), text.slice(1, -1));
      next = head + current.slice(at);
      caret = head.length;
    }
    st.setEditValue(next);
    setTimeout(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(caret, caret);
    }, 0);
  }, []);
  return (
    <div className={`flex ${expanded ? 'h-24' : 'h-9 md:h-7'} border-b items-start gap-0 shrink-0`} style={{ background: 'var(--surface-panel)', borderColor: 'var(--neutral-200)' }}>
      {/* Cell name box (Go to Cell) */}
      <div className="w-[80px] h-9 md:h-7 border-r flex items-center" style={{ borderColor: 'var(--neutral-200)' }}>
        {nameBoxEditing ? (
          <input
            ref={nameBoxRef}
            className="w-full h-full px-2 text-xs font-mono text-center outline-none border-none"
            style={nameBoxError ? { background: 'var(--error-50, #fef2f2)', color: 'var(--error)' } : { background: 'var(--accent-50)', color: 'var(--accent-700)' }}
            value={nameBoxValue}
            onChange={(e) => { setNameBoxError(false); setNameBoxValue(e.target.value.toUpperCase()); }}
            onFocus={(e) => e.target.select()}
            onBlur={() => handleNameBoxSubmit()}
            onKeyDown={handleNameBoxKeyDown}
            autoFocus
            aria-invalid={nameBoxError}
            title={nameBoxError ? 'Not a cell, range or named range' : undefined}
            aria-label="Cell reference (Go to cell)"
          />
        ) : (
          <button
            type="button"
            className="w-full h-full px-2 text-xs font-mono text-center transition-colors cursor-text"
            style={{ color: 'var(--ink-secondary)' }}
            onClick={() => {
              setNameBoxError(false);
              setNameBoxEditing(true);
              setNameBoxValue(cellRef);
            }}
            title="Name Box — go to a cell, range or named range (e.g. B10, A1:C3, Sales)"
          >
            {cellRef || 'A1'}
          </button>
        )}
      </div>

      {/* Action buttons (show when editing) */}
      <div className="flex items-center gap-0.5 px-1 border-r h-9 md:h-7" style={{ borderColor: 'var(--neutral-200)' }}>
        {isEditing ? (
          <>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { cancelEdit(); focusGrid(); }}
              className="p-1 rounded transition-colors"
              style={{ color: 'var(--error)' }}
              title="Cancel (Esc)"
              aria-label="Cancel edit"
            >
              <X size={13} />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { commitActiveEdit(); focusGrid(); }}
              className="p-1 rounded transition-colors"
              style={{ color: 'var(--success)' }}
              title="Confirm (Enter)"
              aria-label="Confirm edit"
            >
              <Check size={13} />
            </button>
          </>
        ) : (
          <>
            <span className="p-1" style={{ color: 'var(--neutral-300)' }}><X size={13} /></span>
            <span className="p-1" style={{ color: 'var(--neutral-300)' }}><Check size={13} /></span>
          </>
        )}
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={openInsertFn}
          className="p-1 rounded transition-colors"
          style={{ color: 'var(--accent-600)' }}
          title="Insert function (Shift+F3)"
          aria-label="Insert function"
          aria-haspopup="dialog"
        >
          <FunctionSquare size={13} />
        </button>
      </div>

      {/* Formula/value editor area */}
      <div className="flex-1 h-full flex items-start overflow-hidden">
        <div className="relative flex-1 h-full min-w-0" style={{ background: 'var(--surface-panel)' }}>
        {colored && (
          <FormulaTextMirror
            value={cellContent}
            fieldRef={inputRef}
            className={`absolute inset-0 ${BAR_EDITOR_TYPE} ${
              expanded ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
            }`}
          />
        )}
        {/* A textarea (not an input) so line breaks in cell text survive and the bar can grow. */}
        <textarea
          ref={inputRef}
          data-formula-bar-input
          rows={1}
          wrap={expanded ? 'soft' : 'off'}
          className={`relative h-full w-full resize-none border-none bg-transparent outline-none ${BAR_EDITOR_TYPE} ${
            expanded ? 'whitespace-pre-wrap overflow-y-auto' : 'whitespace-nowrap overflow-hidden'
          }`}
          style={colored ? { color: 'transparent', caretColor: 'var(--ink-primary)' } : { color: 'var(--ink-primary)' }}
          value={cellContent}
          readOnly={!isEditing}
          placeholder="Empty"
          title={expanded ? undefined : (cellContent || 'Click to edit')}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Formula"
        />
        </div>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setExpanded((v) => !v)}
          className="shrink-0 h-9 md:h-7 px-1.5 transition-colors"
          style={{ color: 'var(--neutral-400)' }}
          title={expanded ? 'Collapse editor' : 'Expand editor'}
          aria-label={expanded ? 'Collapse editor' : 'Expand editor'}
          aria-expanded={expanded}
        >
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>
      {showInsertFn && (
        <Suspense fallback={null}>
          <InsertFunctionDialog open onClose={() => setShowInsertFn(false)} onInsert={handleInsertFunction} selectionRef={cellRef} />
        </Suspense>
      )}
    </div>
  );
}
