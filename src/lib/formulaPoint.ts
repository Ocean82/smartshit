/**
 * Point mode: clicking/dragging grid cells while typing a formula inserts references.
 * ponytail: mouse only, same-sheet refs only. Arrow-key pointing and sheet-tab
 * pointing are the upgrade path.
 */
import { useStore } from '@/store/useStore';
import { cellToRef, refToCell } from '@/engine/spreadsheet';
import { extractFormulaRefs, refContains, refIsOnSheet, type FormulaRef } from '@/lib/formulaRefs';

export interface PointSpan { start: number; end: number }

/** Caret follows an operator, "(", "," or "=": a reference is expected here. */
const EXPECTS_REF = /[=(,+\-*/^&<>]\s*$/;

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
export function refHighlightShadow(refs: FormulaRef[], row: number, col: number, sheetName?: string): string {
  const colorOf = refColorMap(refs);
  const parts: string[] = [];
  for (const r of refs) {
    if (sheetName && !refIsOnSheet(r, sheetName)) continue; // other-sheet refs are coloured in the text only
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

/** The innermost named function call open at the end of `value`, and which argument is being typed. */
export function activeCall(value: string): { name: string; argIndex: number } | null {
  const stack: { name: string; arg: number }[] = [];
  let inStr = false;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch === '"') inStr = !inStr;
    else if (inStr) continue;
    else if (ch === '(') stack.push({ name: value.slice(0, i).match(/([A-Za-z_][A-Za-z0-9_.]*)$/)?.[1].toUpperCase() ?? '', arg: 0 });
    else if (ch === ')') stack.pop();
    else if (ch === ',' && stack.length) stack[stack.length - 1].arg++;
  }
  for (let i = stack.length - 1; i >= 0; i--) if (stack[i].name) return { name: stack[i].name, argIndex: stack[i].arg };
  return null;
}

/** Apply F4 to the formula input that has focus; keeps the caret on the toggled reference. */
export function toggleAbsoluteAtCaret(input: HTMLInputElement | HTMLTextAreaElement): void {
  const st = useStore.getState();
  const res = cycleRefAbsolute(st.editValue, input.selectionEnd ?? st.editValue.length);
  if (!res) return;
  st.setEditValue(res.value);
  requestAnimationFrame(() => input.setSelectionRange(res.span.end, res.span.end));
}

let lastSpan: PointSpan | null = null;
let lastCell: string | null = null;

const cellUnder = (x: number, y: number) => {
  const id = document.elementFromPoint(x, y)?.closest('[data-cell-id]')?.getAttribute('data-cell-id');
  return id ? cellToRef(id) : null;
};

/**
 * Call from a grid cell mousedown. Returns true when the click was consumed as a reference
 * insertion (the caller must then skip normal selection handling). Focus stays in the editor.
 */
export function tryStartPoint(row: number, col: number, e: { target: EventTarget; preventDefault(): void; shiftKey: boolean; ctrlKey: boolean; metaKey: boolean }): boolean {
  const st = useStore.getState();
  if (!st.editingCell || !st.editValue.startsWith('=')) return false;
  if (e.target instanceof Element && e.target.closest('[data-cell-editor]')) return false;
  const input = document.activeElement;
  if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement) || !input.matches('[data-cell-editor], [data-formula-bar-input]')) return false;

  const apply = (r: number, c: number) => {
    const text = r === row && c === col
      ? refToCell(row, col)
      : `${refToCell(Math.min(row, r), Math.min(col, c))}:${refToCell(Math.max(row, r), Math.max(col, c))}`;
    const cur = useStore.getState();
    const caret = lastSpan ? lastSpan.end : (input.selectionEnd ?? cur.editValue.length);
    const res = insertPointRef(cur.editValue, caret, lastSpan, text);
    if (!res) return false;
    lastSpan = res.span;
    cur.setEditValue(res.value);
    requestAnimationFrame(() => input.setSelectionRange(res.span.end, res.span.end));
    return true;
  };

  // Only re-point the previous reference while the caret is still at its end, in the same edit.
  if (lastSpan && (lastCell !== st.editingCell || input.selectionEnd !== lastSpan.end || st.editValue.length < lastSpan.end)) lastSpan = null;
  if (!insertPointRef(st.editValue, lastSpan ? lastSpan.end : (input.selectionEnd ?? st.editValue.length), lastSpan, 'A1')) return false;
  e.preventDefault(); // keep focus (and the edit) in the editor
  lastCell = st.editingCell;
  apply(row, col);

  const onMove = (ev: MouseEvent) => {
    if ((ev.buttons & 1) === 0) return onUp();
    const t = cellUnder(ev.clientX, ev.clientY);
    if (t) apply(t.row, t.col);
  };
  const onUp = () => {
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', onUp);
  };
  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', onUp);
  return true;
}
