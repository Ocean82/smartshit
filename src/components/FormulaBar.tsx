/**
 * FormulaBar — Dedicated formula/cell reference bar above the spreadsheet grid.
 *
 * Pattern inspired by Univer's FormulaBar: cell name box + formula editor.
 * Shows:
 * - Cell reference (e.g., "A1") or range (e.g., "A1:C3") on the left
 * - Formula/value content on the right (editable)
 * - Cancel (X) and Confirm (✓) buttons when editing
 */
import React, { useCallback, useRef, useState } from 'react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { colToLetter, refToCell, cellToRef } from '@/engine/spreadsheet';
import { X, Check, FunctionSquare } from 'lucide-react';
import { commitActiveEdit } from '@/components/grid/EditingController';
import { MAX_ROWS, MAX_COLS } from '@/components/grid/GridViewport';
import { toggleAbsoluteAtCaret } from '@/lib/formulaPoint';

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
  const inputRef = useRef<HTMLInputElement>(null);
  const nameBoxRef = useRef<HTMLInputElement>(null);
  const [nameBoxValue, setNameBoxValue] = useState('');
  const [nameBoxEditing, setNameBoxEditing] = useState(false);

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
    if (cellData?.formula) return cellData.formula;
    if (cellData?.value != null) return String(cellData.value);
    return '';
  })();

  const isEditing = !!editingCell;

  // Focusing the bar input starts editing the selected cell (if not already editing).
  const handleFocus = useCallback(() => {
    if (!selection || editingCell) return;
    const cellId = refToCell(selection.startRow, selection.startCol);
    const cellData = sheet.cells[cellId];
    setEditingCell(cellId);
    setEditValue(cellData?.formula || String(cellData?.value ?? ''));
  }, [selection, editingCell, sheet.cells, setEditingCell, setEditValue]);

  const focusGrid = () => document.querySelector<HTMLElement>('[data-spreadsheet-grid]')?.focus({ preventScroll: true });

  // Moving focus within the bar or to the in-cell editor keeps the edit open;
  // anywhere else commits (same as the in-cell editor).
  const handleBlur = useCallback((e: React.FocusEvent) => {
    const next = e.relatedTarget;
    if (next instanceof Element && next.closest('[data-formula-bar-input], [data-cell-editor]')) return;
    commitActiveEdit();
  }, []);

  // Cancel the edit
  const cancelEdit = useCallback(() => {
    setEditingCell(null);
    setEditValue('');
  }, [setEditingCell, setEditValue]);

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
    } else if (e.key === 'F4' && e.target instanceof HTMLInputElement) {
      e.preventDefault();
      toggleAbsoluteAtCaret(e.target);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEdit();
      focusGrid();
    }
  }, [editingCell, cancelEdit, setSelection]);
  // Name box: Go to Cell
  const handleNameBoxSubmit = useCallback(() => {
    const val = nameBoxValue.trim().toUpperCase();
    if (!val) {
      setNameBoxEditing(false);
      return;
    }
    // Parse cell reference like "A1" or "B10"
    const match = val.match(/^([A-Z]+)(\d+)$/);
    if (match) {
      const ref = cellToRef(val);
      setSelection({ startRow: ref.row, startCol: ref.col, endRow: ref.row, endCol: ref.col });
      // The grid scrolls with its real row heights, column widths and frozen panes.
      useStore.getState().revealCell(ref.row, ref.col);
    }
    setNameBoxEditing(false);
  }, [nameBoxValue, setSelection]);

  const handleNameBoxKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleNameBoxSubmit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setNameBoxEditing(false);
    }
  }, [handleNameBoxSubmit]);

  return (
    <div className="flex h-9 md:h-7 border-b items-center gap-0 shrink-0" style={{ background: 'var(--surface-panel)', borderColor: 'var(--neutral-200)' }}>
      {/* Cell name box (Go to Cell) */}
      <div className="w-[80px] h-full border-r flex items-center" style={{ borderColor: 'var(--neutral-200)' }}>
        {nameBoxEditing ? (
          <input
            ref={nameBoxRef}
            className="w-full h-full px-2 text-xs font-mono text-center outline-none border-none"
            style={{ background: 'var(--accent-50)', color: 'var(--accent-700)' }}
            value={nameBoxValue}
            onChange={(e) => setNameBoxValue(e.target.value.toUpperCase())}
            onBlur={handleNameBoxSubmit}
            onKeyDown={handleNameBoxKeyDown}
            autoFocus
            aria-label="Cell reference (Go to cell)"
          />
        ) : (
          <button
            type="button"
            className="w-full h-full px-2 text-xs font-mono text-center transition-colors cursor-text"
            style={{ color: 'var(--ink-secondary)' }}
            onClick={() => {
              setNameBoxEditing(true);
              setNameBoxValue(cellRef);
            }}
            title="Name Box — click to go to a cell (e.g. A1, B10)"
          >
            {cellRef || 'A1'}
          </button>
        )}
      </div>

      {/* Action buttons (show when editing) */}
      <div className="flex items-center gap-0.5 px-1 border-r h-full" style={{ borderColor: 'var(--neutral-200)' }}>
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
        <span className="p-1" style={{ color: 'var(--neutral-400)' }} title="Function">
          <FunctionSquare size={13} />
        </span>
      </div>

      {/* Formula/value editor area */}
      <div className="flex-1 h-full flex items-center overflow-hidden">
        <input
          ref={inputRef}
          data-formula-bar-input
          className="w-full h-full px-2 text-[13px] font-mono outline-none border-none truncate"
          style={{ color: 'var(--ink-primary)', background: 'var(--surface-panel)' }}
          value={cellContent}
          readOnly={!isEditing}
          placeholder="Empty"
          title={cellContent || 'Click to edit'}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Formula"
        />
      </div>
    </div>
  );
}
