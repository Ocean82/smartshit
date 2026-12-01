/**
 * Coloured rendering of a formula, layered under a transparent-text input/textarea so the
 * native caret, selection and IME keep working. Typography and padding come from `className`
 * and must match the field it mirrors.
 * ponytail: relies on matching box metrics; a contenteditable editor would remove the mirror.
 */
import { useLayoutEffect, useMemo, useRef, type Ref } from 'react';
import { colorSegments } from '@/lib/formulaPoint';

interface Props {
  value: string;
  fieldRef?: Ref<HTMLInputElement | HTMLTextAreaElement>;
  className: string;
}

export function FormulaTextMirror({ value, fieldRef, className }: Props) {
  const mirrorRef = useRef<HTMLDivElement>(null);
  const segments = useMemo(() => colorSegments(value), [value]);

  // Keep the mirror scrolled with the field (long single-line formulas, tall wrapped ones).
  useLayoutEffect(() => {
    const field = fieldRef && typeof fieldRef === 'object' ? fieldRef.current : null;
    const sync = () => {
      const m = mirrorRef.current;
      if (field && m) { m.scrollLeft = field.scrollLeft; m.scrollTop = field.scrollTop; }
    };
    sync();
    field?.addEventListener('scroll', sync);
    return () => field?.removeEventListener('scroll', sync);
  });

  return (
    <div ref={mirrorRef} aria-hidden="true" data-formula-mirror className={`pointer-events-none overflow-hidden ${className}`}>
      {/* One inline run, so a flex/centering root never turns the segments into separate flex items. */}
      <div>
        {segments.map((s, i) => (
          <span key={i} style={s.color ? { color: s.color } : undefined}>{s.text}</span>
        ))}
        {/* trailing newline would collapse otherwise */}
        {value.endsWith('\n') ? '\u200b' : null}
      </div>
    </div>
  );
}
