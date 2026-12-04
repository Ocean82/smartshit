/**
 * Point mode: while typing a formula, clicking/dragging cells or headers, or pressing arrow
 * keys in the cell editor, inserts references at the caret.
 * Clicking another sheet's tab mid-formula keeps the edit and inserts sheet-qualified refs.
 */
import { useStore } from '@/store/useStore';
import { userLocale, decimalMarkOf } from '@/lib/userLocale';
import { cellToRef, colToLetter, refToCell } from '@/engine/spreadsheet';
import { getMergeAt, type MergeIndex } from '@/lib/merge';
import { quoteSheetName } from '@/lib/namedRanges';
import { extractFormulaRefs, refContains, refIsOnSheet, type FormulaRef } from '@/lib/formulaRefs';

export interface PointSpan { start: number; end: number }

/** Caret follows an operator, "(", "," (or ";", where the decimal is a comma) or "=": a reference is expected here. */
const EXPECTS_REF = /[=(,;+\-*/^&<>]\s*$/;

/**
 * Compute the edit value after inserting `text` at the caret. When the caret sits at the end of
 * the previously inserted reference (`last`), that reference is replaced instead (re-pointing/dragging).
 * Returns null when a reference isn't expected at the caret.
 */
export function insertPointRef(
  value: string,
  caret: number,
  last: PointSpan | null,
  text: string,
): { value: string; span: PointSpan } | null {
  if (!value.startsWith('=')) return null;
  const replacing = last && caret === last.end && last.end <= value.length ? last : null;
  if (!replacing && !EXPECTS_REF.test(value.slice(0, caret))) return null;
  const start = replacing ? replacing.start : caret;
  const end = replacing ? replacing.end : caret;
  return { value: value.slice(0, start) + text + value.slice(end), span: { start, end: start + text.length } };
}

const REF_COLORS = ['#2563eb', '#dc2626', '#059669', '#9333ea', '#d97706', '#0891b2'];
const refKey = (r: FormulaRef) => r.text.replace(/\$/g, '').toUpperCase();

/** One colour per distinct reference, in order of first appearance. Shared by grid outlines and editor text. */
function refColorMap(refs: FormulaRef[]): Map<string, string> {
  const colorOf = new Map<string, string>();
  for (const r of refs) {
    const key = refKey(r);
    if (!colorOf.has(key)) colorOf.set(key, REF_COLORS[colorOf.size % REF_COLORS.length]);
  }
  return colorOf;
}

/** Split a formula into runs; reference runs carry the colour used on the grid. */
export function colorSegments(value: string): { text: string; color?: string }[] {
  const refs = extractFormulaRefs(value);
  const colorOf = refColorMap(refs);
  const out: { text: string; color?: string }[] = [];
  let at = 0;
  for (const r of refs) {
    if (r.textStart > at) out.push({ text: value.slice(at, r.textStart) });
    out.push({ text: r.text, color: colorOf.get(refKey(r)) });
    at = r.textStart + r.text.length;
  }
  if (at < value.length) out.push({ text: value.slice(at) });
  return out;
}

/**
 * Inset box-shadow that tints a cell and outlines the edges of every referenced range
 * it belongs to (colour per distinct reference, like Excel). Empty string when uncovered.
 */
export function refHighlightShadow(
  refs: FormulaRef[],
  row: number,
  col: number,
  sheetName?: string,
  /** Sheet the formula lives on; unqualified refs point there (defaults to `sheetName`). */
  homeSheetName?: string,
): string {
  const colorOf = refColorMap(refs);
  const parts: string[] = [];
  const shownIsHome = !homeSheetName || !sheetName || homeSheetName.toLowerCase() === sheetName.toLowerCase();
  for (const r of refs) {
    // Outline only refs into the sheet on screen; others are coloured in the text only.
    if (sheetName && (r.sheet === null ? !shownIsHome : !refIsOnSheet(r, sheetName))) continue;
    if (!refContains(r, row, col)) continue;
    const c = colorOf.get(refKey(r))!;
    parts.push(`inset 0 0 0 999px ${c}1a`);
    if (row === r.startRow) parts.push(`inset 0 2px 0 0 ${c}`);
    if (row === r.endRow) parts.push(`inset 0 -2px 0 0 ${c}`);
    if (col === r.startCol) parts.push(`inset 2px 0 0 0 ${c}`);
    if (col === r.endCol) parts.push(`inset -2px 0 0 0 ${c}`);
  }
  return parts.join(', ');
}

const CELL_PART = /^(\$?)([A-Za-z]{1,3})(\$?)(\d+)$/;

/**
 * F4: cycle the `$` markers of the reference at the caret
 * (A1 -> $A$1 -> A$1 -> $A1 -> A1). Both ends of a range move together.
 */
export function cycleRefAbsolute(value: string, caret: number): { value: string; span: PointSpan } | null {
  const ref = extractFormulaRefs(value).find((r) => caret >= r.textStart && caret <= r.textStart + r.text.length);
  const parts = ref?.text.split(':');
  if (!ref || !parts || !parts.every((p) => CELL_PART.test(p))) return null; // skips whole row/column refs
  // [col$, row$]: none -> both -> row only -> col only -> none
  const state = (p: string) => [p.startsWith('$'), /[A-Za-z]\$/.test(p)] as const;
  const [colAbs, rowAbs] = state(parts[0]);
  const [nc, nr] = colAbs && rowAbs ? [false, true] : !colAbs && rowAbs ? [true, false] : colAbs ? [false, false] : [true, true];
  const text = parts.map((p) => {
    const m = p.match(CELL_PART)!;
    return `${nc ? '$' : ''}${m[2]}${nr ? '$' : ''}${m[4]}`;
  }).join(':');
  return {
    value: value.slice(0, ref.textStart) + text + value.slice(ref.textStart + ref.text.length),
    span: { start: ref.textStart, end: ref.textStart + text.length },
  };
}

/**
 * Whether the character at `i` separates arguments. `;` always does. Where the decimal is a comma,
 * `,` between two digits is a decimal mark (`1,5`); elsewhere it separates.
 */
function isArgSeparator(text: string, i: number, commaDecimal: boolean): boolean {
  if (text[i] === ';') return commaDecimal;
  if (text[i] !== ',') return false;
  return !(commaDecimal && /\d/.test(text[i - 1] ?? '') && /\d/.test(text[i + 1] ?? ''));
}

/** The innermost named function call open at the end of `value`, and which argument is being typed. */
export function activeCall(value: string): { name: string; argIndex: number } | null {
  const commaDecimal = decimalMarkOf(userLocale()) === ',';
  const stack: { name: string; arg: number }[] = [];
  let inStr = false;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '"') inStr = !inStr;
    else if (inStr) continue;
    else if (ch === '(') stack.push({ name: value.slice(0, i).match(/([\p{L}_][\p{L}\p{N}_.]*)$/u)?.[1].toUpperCase() ?? '', arg: 0 });
    else if (ch === ')') stack.pop();
    else if (stack.length && isArgSeparator(value, i, commaDecimal)) stack[stack.length - 1].arg++;
  }
  for (let i = stack.length - 1; i >= 0; i--) if (stack[i].name) return { name: stack[i].name, argIndex: stack[i].arg };
  return null;
}

/** Apply F4 to the formula input that has focus; keeps the caret on the toggled reference. */
export function toggleAbsoluteAtCaret(input: HTMLInputElement | HTMLTextAreaElement): void {
  const st = useStore.getState();
  const res = cycleRefAbsolute(st.editValue, input.selectionEnd ?? st.editValue.length);
  if (!res) return;
  // F4 right after pointing keeps the pointed reference live, so the next click still re-points it.
  const live = st.editingCell ? liveSession(st.editingCell, st.editValue, input.selectionEnd ?? st.editValue.length) : null;
  if (live && live.span.start === res.span.start) session = { ...live, span: res.span, text: res.value.slice(res.span.start, res.span.end) };
  st.setEditValue(res.value);
  requestAnimationFrame(() => input.setSelectionRange(res.span.end, res.span.end));
}

// ─── Pointing session ─────────────────────────────────────────────────────────
// One module-level session per edit: the span of the reference last inserted by
// pointing, the text inserted, and the anchor/head targets it was built from.
// A session is only "live" while the editor text at the span still equals what we
// inserted and the caret sits right after it; anything else starts a fresh insert.

export type PointTarget =
  | { kind: 'cell'; row: number; col: number }
  | { kind: 'col'; col: number }
  | { kind: 'row'; row: number };

interface PointSession {
  editingCell: string;
  span: PointSpan;
  text: string;
  anchor: PointTarget;
  head: PointTarget;
}

let session: PointSession | null = null;

/** Grow a cell rectangle until no merged range straddles its edge. */
function coverMerges(r0: number, c0: number, r1: number, c1: number, merges?: MergeIndex) {
  if (!merges || merges.anchors.size === 0) return { r0, c0, r1, c1 };
  for (let changed = true; changed;) {
    changed = false;
    for (const m of merges.anchors.values()) {
      const overlaps = m.startRow <= r1 && m.endRow >= r0 && m.startCol <= c1 && m.endCol >= c0;
      if (!overlaps) continue;
      if (m.startRow < r0 || m.endRow > r1 || m.startCol < c0 || m.endCol > c1) {
        r0 = Math.min(r0, m.startRow); r1 = Math.max(r1, m.endRow);
        c0 = Math.min(c0, m.startCol); c1 = Math.max(c1, m.endCol);
        changed = true;
      }
    }
  }
  return { r0, c0, r1, c1 };
}

/**
 * Reference text for the span anchor..head. The anchor's kind wins (dragging from a column
 * header into the grid still yields a column range). A single click on a merged cell gives its
 * top-left cell, like Excel and Sheets; a dragged range is widened to cover any merges it cuts.
 */
export function pointRefText(anchor: PointTarget, head: PointTarget, merges?: MergeIndex): string {
  if (anchor.kind === 'col') {
    const hc = head.kind === 'row' ? anchor.col : head.col;
    return `${colToLetter(Math.min(anchor.col, hc))}:${colToLetter(Math.max(anchor.col, hc))}`;
  }
  if (anchor.kind === 'row') {
    const hr = head.kind === 'col' ? anchor.row : head.row;
    return `${Math.min(anchor.row, hr) + 1}:${Math.max(anchor.row, hr) + 1}`;
  }
  const hr = head.kind === 'col' ? anchor.row : head.row;
  const hc = head.kind === 'row' ? anchor.col : head.col;
  if (hr === anchor.row && hc === anchor.col) {
    const m = merges ? getMergeAt(merges, anchor.row, anchor.col) : null;
    return refToCell(m ? m.startRow : anchor.row, m ? m.startCol : anchor.col);
  }
  const box = coverMerges(Math.min(anchor.row, hr), Math.min(anchor.col, hc), Math.max(anchor.row, hr), Math.max(anchor.col, hc), merges);
  return `${refToCell(box.r0, box.c0)}:${refToCell(box.r1, box.c1)}`;
}

/** The live session for this edit and caret, or null (and the stale session is dropped). */
function liveSession(editingCell: string, value: string, caret: number): PointSession | null {
  const s = session;
  if (s && s.editingCell === editingCell && caret === s.span.end && value.slice(s.span.start, s.span.end) === s.text) return s;
  session = null;
  return null;
}

type FormulaField = HTMLInputElement | HTMLTextAreaElement;

function focusedFormulaField(): FormulaField | null {
  const el = document.activeElement;
  return (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) && el.matches('[data-cell-editor], [data-formula-bar-input]')
    ? el
    : null;
}

/** Insert (or re-point) the reference for anchor..head at the caret. False when no reference fits here. */
function applyPoint(field: FormulaField, anchor: PointTarget, head: PointTarget, merges?: MergeIndex): boolean {
  const st = useStore.getState();
  if (!st.editingCell) return false;
  const caret = field.selectionEnd ?? st.editValue.length;
  const live = liveSession(st.editingCell, st.editValue, caret);
  // Pointing while another sheet is shown yields a sheet-qualified reference (Sheet2!A1).
  const onOtherSheet = st.editingSheetId != null && st.editingSheetId !== st.activeSheetId;
  const text = (onOtherSheet ? `${quoteSheetName(st.getActiveSheet().name)}!` : '') + pointRefText(anchor, head, merges);
  const res = insertPointRef(st.editValue, caret, live?.span ?? null, text);
  if (!res) return false;
  session = { editingCell: st.editingCell, span: res.span, text, anchor, head };
  st.setEditValue(res.value);
  // React re-renders the controlled field with the new value; put the caret back after the ref.
  field.setSelectionRange(res.span.end, res.span.end);
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => field.setSelectionRange(res.span.end, res.span.end));
  return true;
}

/** Whether a mousedown on a grid cell/header should be consumed as pointing right now. */
function canPoint(target: EventTarget): FormulaField | null {
  const st = useStore.getState();
  if (!st.editingCell || !st.editValue.startsWith('=')) return null;
  if (target instanceof Element && target.closest('[data-cell-editor]')) return null;
  const field = focusedFormulaField();
  if (!field) return null;
  const caret = field.selectionEnd ?? st.editValue.length;
  const live = liveSession(st.editingCell, st.editValue, caret);
  return insertPointRef(st.editValue, caret, live?.span ?? null, 'A1') ? field : null;
}

/** Default drag hit-test: headers by data attribute, cells by data-cell-id. */
export function targetAtPoint(x: number, y: number): PointTarget | null {
  const el = document.elementFromPoint(x, y);
  const colHead = el?.closest('[data-col-header]')?.getAttribute('data-col-header');
  if (colHead != null) return { kind: 'col', col: Number(colHead) };
  const rowHead = el?.closest('[data-row-header]')?.getAttribute('data-row-header');
  if (rowHead != null) return { kind: 'row', row: Number(rowHead) };
  const id = el?.closest('[data-cell-id]')?.getAttribute('data-cell-id');
  return id ? { kind: 'cell', ...cellToRef(id) } : null;
}

export interface PointOptions {
  /** Hit-test used while dragging (defaults to {@link targetAtPoint}). */
  resolveAt?: (x: number, y: number) => PointTarget | null;
  merges?: MergeIndex;
}

/**
 * Call from a cell or header mousedown. Returns true when the press was consumed as a reference
 * insertion; the caller must then skip its normal selection handling. Focus stays in the editor.
 */
export function tryStartPoint(
  target: PointTarget,
  e: { target: EventTarget; preventDefault(): void; button?: number },
  opts: PointOptions = {},
): boolean {
  if (e.button != null && e.button !== 0) return false;
  const field = canPoint(e.target);
  if (!field) return false;
  e.preventDefault(); // keep focus (and the edit) in the editor
  applyPoint(field, target, target, opts.merges);
  const resolveAt = opts.resolveAt ?? targetAtPoint;
  let last = target;
  const onMove = (ev: MouseEvent) => {
    if ((ev.buttons & 1) === 0) return stop();
    const head = resolveAt(ev.clientX, ev.clientY);
    if (!head || (head.kind === last.kind && JSON.stringify(head) === JSON.stringify(last))) return;
    last = head;
    applyPoint(field, target, head, opts.merges);
  };
  const stop = () => {
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', stop);
    window.removeEventListener('blur', stop);
  };
  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', stop);
  window.addEventListener('blur', stop);
  return true;
}

/**
 * Touch counterpart of {@link tryStartPoint}: a tap points at `head` (pass the same target as
 * `anchor`), a touch-drag re-points `anchor..head` as the finger moves. `touchTarget` is the
 * element the touch began on, so a tap on the editor itself still just places the caret.
 * Returns true when handled as pointing (the caller skips its selection handling).
 */
export function tryTouchPoint(anchor: PointTarget, head: PointTarget, touchTarget: EventTarget | null, merges?: MergeIndex): boolean {
  const field = canPoint(touchTarget ?? document.body);
  return field ? applyPoint(field, anchor, head, merges) : false;
}

/**
 * Call from a sheet-tab mousedown. While a formula is being edited, switch to that sheet without
 * ending the edit so its cells can be pointed at; editing continues in the formula bar (the
 * in-cell editor only exists on the edited sheet). Returns true when handled; the caller must
 * then ignore the click that follows.
 */
export function trySwitchSheetWhilePointing(sheetId: string, e: { preventDefault(): void; button?: number }): boolean {
  if (e.button != null && e.button !== 0) return false;
  const st = useStore.getState();
  if (!st.editingCell || !st.editValue.startsWith('=')) return false;
  const field = focusedFormulaField();
  const bar = document.querySelector<HTMLTextAreaElement>('[data-formula-bar-input]');
  if (!field || !bar) return false;
  e.preventDefault(); // keep focus where we put it
  if (field !== bar) {
    // Hand the caret to the bar before the in-cell editor unmounts with its sheet.
    const { selectionStart, selectionEnd } = field;
    bar.focus({ preventScroll: true });
    bar.setSelectionRange(selectionStart ?? st.editValue.length, selectionEnd ?? st.editValue.length);
  }
  if (sheetId !== st.activeSheetId) st.setActiveSheet(sheetId, { keepEdit: true });
  return true;
}

const ARROWS: Record<string, [number, number]> = {
  ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1],
};

/**
 * Arrow keys in the cell editor point at cells, Google Sheets style: when the caret expects a
 * reference (or follows one just pointed) an arrow inserts/moves it, Shift+arrow extends it.
 * Otherwise returns false and the arrow moves the caret as usual.
 * ponytail: steps one cell at a time; Ctrl+arrow jumps and merge-skipping are the upgrade path.
 */
export function tryPointArrow(
  key: string,
  shift: boolean,
  field: FormulaField,
  bounds: { rows: number; cols: number },
  merges?: MergeIndex,
): boolean {
  const step = ARROWS[key];
  const st = useStore.getState();
  if (!step || !st.editingCell || !st.editValue.startsWith('=')) return false;
  const caret = field.selectionEnd ?? st.editValue.length;
  if (field.selectionStart !== field.selectionEnd) return false;
  const live = liveSession(st.editingCell, st.editValue, caret);
  let anchor: PointTarget;
  let from: { row: number; col: number };
  if (live && live.head.kind === 'cell' && live.anchor.kind === 'cell') {
    anchor = live.anchor;
    from = live.head;
  } else {
    if (!insertPointRef(st.editValue, caret, null, 'A1')) return false;
    from = cellToRef(st.editingCell); // first arrow moves off the cell being edited
    anchor = { kind: 'cell', ...from };
  }
  const head: PointTarget = {
    kind: 'cell',
    row: Math.min(bounds.rows - 1, Math.max(0, from.row + step[0])),
    col: Math.min(bounds.cols - 1, Math.max(0, from.col + step[1])),
  };
  if (!applyPoint(field, shift ? anchor : head, head, merges)) return false;
  st.revealCell(head.row, head.col);
  return true;
}
