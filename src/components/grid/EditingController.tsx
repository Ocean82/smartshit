/**
 * EditingController - Handles inline cell editing state and logic.
 * Extracted from SpreadsheetGrid to isolate editing concerns.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { useStore } from '@/store/useStore';
import { cellToRef } from '@/engine/spreadsheet';
import { replaceActiveToken } from '@/lib/formulaParse';
import { MAX_ROWS, MAX_COLS } from './GridViewport';
import { toggleAbsoluteAtCaret, tryPointArrow } from '@/lib/formulaPoint';
import { buildMergeIndex } from '@/lib/merge';
import { canonicalizeFormula } from '@/lib/formulaLocale';
import { cellEditText, inferFormulaFormat, inheritFormulaFormat, resolveTypedInput } from '@/lib/parseTypedValue';

interface EditingControllerConfig {
  setEditingCell: (id: string | null) => void;
  setEditValue: (val: string) => void;
  setSelection: (sel: { startRow: number; startCol: number; endRow: number; endCol: number }) => void;
  focusGrid: () => void;
}

/**
 * Single commit path shared by the in-cell editor and the formula bar.
 * Reads the store (authoritative; React closures may be stale) and applies
 * value/formula write, validation and ends the edit.
 */
export function commitActiveEdit() {
  const storeState = useStore.getState();
  const currentEditingCell = storeState.editingCell;
  const currentEditValue = storeState.editValue;
  if (!currentEditingCell) return;

  // Writes target the active sheet, so come back from any sheet visited while pointing first
  // (this also makes the undo snapshot below open on the edited sheet).
  returnToEditingSheet();
  storeState.pushHistory('Edit cell ' + currentEditingCell);
  // A formula is typed in the user's notation (1,5 and ;) or the English one; it is stored in the English one.
  const val = currentEditValue.startsWith('=') ? canonicalizeFormula(currentEditValue) : currentEditValue;
  let cellVal: string | number | boolean | null = null;
  if (val.startsWith('=')) {
    storeState.setCellValue(currentEditingCell, null, val);
    // =TODAY(), =DATE(...) and the like show as dates, as in Excel, unless the cell already has a format.
    const sheetCells = storeState.getActiveSheet().cells;
    const formulaFormat = inferFormulaFormat(val) ?? inheritFormulaFormat(val, (id) => sheetCells[id]?.format?.numberFormat);
    if (formulaFormat && !sheetCells[currentEditingCell]?.format?.numberFormat) {
      storeState.setCellFormat(currentEditingCell, { numberFormat: formulaFormat });
    }
  } else {
    // Same reading of typed text as paste: 1,200 / $5 / 12% / 1/15/2024 become values with a format.
    const existingFormat = storeState.getActiveSheet().cells[currentEditingCell]?.format?.numberFormat;
    const typed = resolveTypedInput(val, existingFormat);
    storeState.setCellValue(currentEditingCell, typed.value);
    if (typed.numberFormat) storeState.setCellFormat(currentEditingCell, { numberFormat: typed.numberFormat });
    cellVal = typed.value;
  }
  // Validate cell value
  const result = storeState.validateCellValue(currentEditingCell, typeof cellVal === 'boolean' ? (cellVal ? 'TRUE' : 'FALSE') : cellVal);
  storeState.setCellValidationError(currentEditingCell, result.valid ? undefined : result.message);
  storeState.setEditingCell(null);
  storeState.setEditValue('');
}

/** Switch back to the sheet the edit started on, keeping the edit open. */
function returnToEditingSheet() {
  const st = useStore.getState();
  if (st.editingSheetId && st.editingSheetId !== st.activeSheetId) st.setActiveSheet(st.editingSheetId, { keepEdit: true });
}

/** Single cancel path (Esc / ✗ in the cell editor or the formula bar): discard and go home. */
export function cancelActiveEdit() {
  returnToEditingSheet();
  const st = useStore.getState();
  st.setEditingCell(null);
  st.setEditValue('');
}
export function useEditingController(config: EditingControllerConfig) {
  const {
    setEditingCell,
    setEditValue,
    setSelection,
    focusGrid,
  } = config;

  const inputRef = useRef<HTMLInputElement>(null);
  const editContainerRef = useRef<HTMLDivElement>(null);
  const [autocompletePos, setAutocompletePos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const editingCell = useStore(s => s.editingCell);
  const editValue = useStore(s => s.editValue);

  // Focus input when editing starts
  useEffect(() => {
    // Skip when the formula bar already owns focus (edit started from the bar).
    if (editingCell && inputRef.current && !document.activeElement?.hasAttribute('data-formula-bar-input')) {
      inputRef.current.focus();
      const len = inputRef.current.value.length;
      inputRef.current.setSelectionRange(len, len);
    }
  }, [editingCell]);

  // Anchor the formula autocomplete popup under the active edit input.
  useEffect(() => {
    // Anchor to the formula bar when it holds focus, else the in-cell input.
    const active = document.activeElement;
    const el = active instanceof HTMLElement && active.hasAttribute('data-formula-bar-input') ? active : inputRef.current;
    if (!editingCell || !el) return;
    const r = el.getBoundingClientRect();
    setAutocompletePos((prev) => (prev.top === r.bottom + 2 && prev.left === r.left ? prev : { top: r.bottom + 2, left: r.left }));
  }, [editingCell, editValue]);
  const commitEdit = commitActiveEdit;

  // Moving focus between the in-cell editor and the formula bar keeps the edit open.
  const handleEditBlur = useCallback((e?: { relatedTarget?: EventTarget | null }) => {
    const next = e?.relatedTarget;
    if (next instanceof Element && next.closest('[data-formula-bar-input]')) return;
    commitEdit();
  }, [commitEdit]);

  const cancelEdit = cancelActiveEdit;

  // After a keyboard-driven edit ends, return focus to the grid so the user can
  // immediately continue navigating with the arrow keys. Focus synchronously,
  // in the same keydown that ends the edit (commit/cancel has already nulled
  // editingCell, so the input's blur-commit is a no-op): a deferred
  // setTimeout(0) left a window where the grid was unfocused and the next
  // keypress (e.g. ArrowDown right after Esc) was silently lost — the
  // keyboard-and-status e2e flake. Focusing before React unmounts the input
  // is safe: focus is already on the grid when the input is removed.
  const focusGridAfterEdit = useCallback(() => {
    focusGrid();
  }, [focusGrid]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!editingCell) return;
    
    if (e.key === 'Enter') {
      e.preventDefault();
      commitEdit();
      const ref = cellToRef(editingCell);
      const nextRow = Math.min(MAX_ROWS - 1, ref.row + 1);
      setSelection({ startRow: nextRow, startCol: ref.col, endRow: nextRow, endCol: ref.col });
      focusGridAfterEdit();
    } else if (e.key === 'F4' && e.target instanceof HTMLInputElement) {
      e.preventDefault();
      toggleAbsoluteAtCaret(e.target);
    } else if (
      e.key.startsWith('Arrow') &&
      !e.defaultPrevented && // the autocomplete list already used it
      !e.altKey && !e.ctrlKey && !e.metaKey &&
      e.target instanceof HTMLInputElement && e.target.hasAttribute('data-cell-editor')
    ) {
      const merges = buildMergeIndex(useStore.getState().getActiveSheet().mergedCells);
      if (tryPointArrow(e.key, e.shiftKey, e.target, { rows: MAX_ROWS, cols: MAX_COLS }, merges)) e.preventDefault();
    } else if (e.key === 'Escape') {
      cancelActiveEdit();
      focusGridAfterEdit();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      commitEdit();
      const ref = cellToRef(editingCell);
      const newCol = e.shiftKey ? Math.max(0, ref.col - 1) : Math.min(MAX_COLS - 1, ref.col + 1);
      setSelection({ startRow: ref.row, startCol: newCol, endRow: ref.row, endCol: newCol });
      focusGridAfterEdit();
    }
  }, [editingCell, commitEdit, setSelection, focusGridAfterEdit]);

  const handleAutocompleteSelect = useCallback((functionName: string) => {
    if (!functionName) return;
    setEditValue(replaceActiveToken(useStore.getState().editValue, functionName));
  }, [setEditValue]);

  const startEdit = useCallback((cellId: string) => {
    const sheet = useStore.getState().getActiveSheet();
    const cellData = sheet.cells[cellId];
    setEditingCell(cellId);
    setEditValue(cellEditText(cellData));
    setSelection({ startRow: cellToRef(cellId).row, startCol: cellToRef(cellId).col, endRow: cellToRef(cellId).row, endCol: cellToRef(cellId).col });
    requestAnimationFrame(() => {
      if (editContainerRef.current) {
        editContainerRef.current.getBoundingClientRect();
        // Autocomplete position will be set by parent
      }
    });
  }, [setEditingCell, setEditValue, setSelection]);

  return {
    inputRef,
    editContainerRef,
    autocompletePos,
    setAutocompletePos,
    editingCell,
    editValue,
    setEditValue,
    commitEdit,
    handleEditBlur,
    cancelEdit,
    handleKeyDown,
    handleAutocompleteSelect,
    startEdit,
  };
}