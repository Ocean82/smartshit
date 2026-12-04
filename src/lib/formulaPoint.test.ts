import { afterEach, describe, expect, it } from 'vitest';
import { extractFormulaRefs } from './formulaRefs';
import { setUserLocale } from './userLocale';
import { activeCall, colorSegments, cycleRefAbsolute, insertPointRef, refHighlightShadow } from './formulaPoint';

describe('colorSegments', () => {
  it('colours references, keeps text intact and reuses a colour for a repeated ref', () => {
    const segs = colorSegments('=SUM(A1:B2)+C1+C1');
    expect(segs.map((s) => s.text).join('')).toBe('=SUM(A1:B2)+C1+C1');
    const colored = segs.filter((s) => s.color);
    expect(colored.map((s) => s.text)).toEqual(['A1:B2', 'C1', 'C1']);
    expect(colored[1].color).toBe(colored[2].color);
    expect(colored[0].color).not.toBe(colored[1].color);
  });
  it('matches grid outline colours even with a cross-sheet ref first', () => {
    const f = '=Other!A1+B2';
    const b2 = colorSegments(f).find((s) => s.text === 'B2')!.color!;
    expect(refHighlightShadow(extractFormulaRefs(f), 1, 1, 'Sheet1')).toContain(b2);
    expect(refHighlightShadow(extractFormulaRefs(f), 0, 0, 'Sheet1')).toBe(''); // A1 on Sheet1 is not referenced
  });
  it('resolves unqualified refs against the formula home sheet while another sheet is shown', () => {
    const refs = extractFormulaRefs('=B2+Other!A1');
    // Showing "Other" while editing a Sheet1 formula: Other!A1 is outlined, bare B2 is not.
    expect(refHighlightShadow(refs, 0, 0, 'Other', 'Sheet1')).not.toBe('');
    expect(refHighlightShadow(refs, 1, 1, 'Other', 'Sheet1')).toBe('');
    // Back on the home sheet: B2 is outlined.
    expect(refHighlightShadow(refs, 1, 1, 'Sheet1', 'Sheet1')).not.toBe('');
  });
});

describe('cycleRefAbsolute', () => {
  const cycle = (v: string, caret: number) => cycleRefAbsolute(v, caret)?.value;
  it('cycles A1 -> $A$1 -> A$1 -> $A1 -> A1', () => {
    expect(cycle('=A1+B1', 3)).toBe('=$A$1+B1');
    expect(cycle('=$A$1+B1', 3)).toBe('=A$1+B1');
    expect(cycle('=A$1+B1', 3)).toBe('=$A1+B1');
    expect(cycle('=$A1+B1', 3)).toBe('=A1+B1');
  });
  it('moves both ends of a range and ignores non-refs', () => {
    expect(cycle('=SUM(A1:B2)', 8)).toBe('=SUM($A$1:$B$2)');
    expect(cycleRefAbsolute('=SUM(A1)', 2)).toBeNull();
    expect(cycleRefAbsolute('=SUM(A:B)', 6)).toBeNull();
  });
});

describe('activeCall', () => {
  it('finds the innermost open call and argument index', () => {
    expect(activeCall('=SUM(A1, ')).toEqual({ name: 'SUM', argIndex: 1 });
    expect(activeCall('=IF(SUM(A1,B1)>1, ')).toEqual({ name: 'IF', argIndex: 1 });
    expect(activeCall('=IF(A1, "a,b", ')).toEqual({ name: 'IF', argIndex: 2 });
    expect(activeCall('=SUM(A1)+')).toBeNull();
  });
});

describe('refHighlightShadow', () => {
  const refs = extractFormulaRefs('=SUM(A1:B2)+C1+C1');
  it('outlines range edges and tints inside', () => {
    expect(refHighlightShadow(refs, 0, 0)).toContain('inset 0 2px 0 0 #2563eb');
    expect(refHighlightShadow(refs, 0, 0)).toContain('inset 2px 0 0 0 #2563eb');
    expect(refHighlightShadow(refs, 1, 1)).toContain('inset -2px 0 0 0 #2563eb');
  });
  it('uses one colour per distinct reference and nothing outside', () => {
    expect(refHighlightShadow(refs, 0, 2)).toContain('#dc2626');
    expect(refHighlightShadow(refs, 5, 5)).toBe('');
  });
});

describe('insertPointRef', () => {
  it('inserts after =, (, comma and operators', () => {
    expect(insertPointRef('=', 1, null, 'A1')?.value).toBe('=A1');
    expect(insertPointRef('=SUM(', 5, null, 'A1:B2')?.value).toBe('=SUM(A1:B2');
    expect(insertPointRef('=A1+', 4, null, 'B1')?.value).toBe('=A1+B1');
    expect(insertPointRef('=IF(A1, ', 8, null, 'C1')?.value).toBe('=IF(A1, C1');
  });
  it('declines when a reference is not expected or not a formula', () => {
    expect(insertPointRef('=A1', 3, null, 'B1')).toBeNull();
    expect(insertPointRef('=SUM', 4, null, 'B1')).toBeNull();
    expect(insertPointRef('abc+', 4, null, 'B1')).toBeNull();
  });
  it('replaces the previous reference while the caret is at its end', () => {
    const first = insertPointRef('=SUM(', 5, null, 'A1')!;
    expect(first.span).toEqual({ start: 5, end: 7 });
    const second = insertPointRef(first.value, 7, first.span, 'A1:A3')!;
    expect(second.value).toBe('=SUM(A1:A3');
  });
  it('keeps text after the caret', () => {
    expect(insertPointRef('=SUM()', 5, null, 'A1')?.value).toBe('=SUM(A1)');
  });
});

describe('activeCall and insertPointRef where the decimal is a comma', () => {
  afterEach(() => setUserLocale(null));

  it('counts ; as the argument separator and reads 1,5 as one number', () => {
    setUserLocale('de-DE');
    expect(activeCall('=SUM(A1;B1; ')).toEqual({ name: 'SUM', argIndex: 2 });
    expect(activeCall('=SUM(1,5; ')).toEqual({ name: 'SUM', argIndex: 1 });
    expect(activeCall('=SUM(A1,B1, ')).toEqual({ name: 'SUM', argIndex: 2 });
    expect(activeCall('=IF(A1>0,5; "a;b"; ')).toEqual({ name: 'IF', argIndex: 2 });
  });

  it('expects a reference after a semicolon', () => {
    setUserLocale('de-DE');
    expect(insertPointRef('=SUM(A1;', 8, null, 'B2')?.value).toBe('=SUM(A1;B2');
  });

  it('keeps counting a comma between digits as a separator in an English locale', () => {
    expect(activeCall('=SUM(1,5')).toEqual({ name: 'SUM', argIndex: 1 });
    expect(activeCall('=SUM(A1;')).toEqual({ name: 'SUM', argIndex: 0 });
  });
});

describe('function names in other alphabets', () => {
  afterEach(() => setUserLocale(null));

  it('finds the open call by a Cyrillic or accented name', () => {
    setUserLocale('ru-RU');
    expect(activeCall('=СУММ(A1;')).toEqual({ name: 'СУММ', argIndex: 1 });
    expect(activeCall('=ŚREDNIA(A1;B1;')).toEqual({ name: 'ŚREDNIA', argIndex: 2 });
  });
});