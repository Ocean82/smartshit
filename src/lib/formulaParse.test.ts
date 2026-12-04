import { describe, it, expect } from 'vitest';
import { extractActiveToken, replaceActiveToken } from './formulaParse';

describe('replaceActiveToken', () => {
  it('replaces only the trailing function token, keeping the prefix', () => {
    expect(replaceActiveToken('=SUM(A1)+IF', 'IFERROR')).toBe('=SUM(A1)+IFERROR(');
    expect(replaceActiveToken('=SUM(A1, av', 'AVERAGE')).toBe('=SUM(A1, AVERAGE(');
    expect(replaceActiveToken('=SUM(A1; av', 'AVERAGE')).toBe('=SUM(A1; AVERAGE(');
    expect(replaceActiveToken('=su', 'SUM')).toBe('=SUM(');
  });

  it('falls back to =NAME( when there is no active token', () => {
    expect(replaceActiveToken('=', 'SUM')).toBe('=SUM(');
    expect(replaceActiveToken('=SUM(', 'IF')).toBe('=SUM(IF(');
  });
});

describe('extractActiveToken with non-English names', () => {
  it('reads a name written in another alphabet', () => {
    expect(extractActiveToken('=СУМ')).toBe('СУМ');
    expect(extractActiveToken('=SUMME(A1;ŚRED')).toBe('ŚRED');
    expect(replaceActiveToken('=ЕСЛИ(A1;СУМ', 'СУММ')).toBe('=ЕСЛИ(A1;СУММ(');
  });
});