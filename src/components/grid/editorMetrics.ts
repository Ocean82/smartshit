/**
 * Typography + box metrics shared by a formula field and its coloured mirror
 * (see FormulaTextMirror). Both layers must use the SAME string or the coloured text
 * drifts away from the caret. Keep these as literal class strings so Tailwind sees them.
 */

/** In-cell editor (single line, proportional font). */
export const CELL_EDITOR_TYPE = 'px-1.5 text-[13px] font-sans';

/** Formula bar editor (monospace, fixed line height so wrapped lines line up). */
export const BAR_EDITOR_TYPE =
  'px-2 text-[13px] leading-[18px] font-mono py-[9px] md:py-[5px] [scrollbar-gutter:stable]';
