import { useState, useEffect, useRef, useMemo } from 'react';
import type { ReactNode } from 'react';
import { useStore } from '@/store/useStore';
import { extractActiveToken } from '@/lib/formulaParse';
import { activeCall } from '@/lib/formulaPoint';
import { clampFixedPopup, resolveViewportBounds, sameChartBounds } from '@/lib/chartLayout';
import { localizeFormula } from '@/lib/formulaLocale';
import { userLocale, decimalMarkOf } from '@/lib/userLocale';
import { englishFunctionName, localFunctionName } from '@/lib/functionNames';

interface Props {
  visible: boolean;
  editValue: string;
  onSelect: (functionName: string) => void;
  position: { top: number; left: number };
}

interface FunctionEntry {
  /** The name in the user's language (the English one where there is no translation). */
  name: string;
  /** The English name, which is what is stored. */
  english: string;
  description: string;
  category: string;
  syntax: string;
}


/**
 * Score a function name against the typed token.
 * Prefix match scores highest, then substring match.
 */
function scoreMatch(name: string, token: string): number {
  if (name === token) return 0; // exact — exclude (already complete)
  if (name.startsWith(token)) return 1; // prefix
  if (name.includes(token)) return 2;   // substring
  return -1; // no match
}

export function FormulaAutocomplete({ visible, editValue, onSelect, position }: Props) {
  const engine = useStore((s) => s.engine);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [viewport, setViewport] = useState(() =>
    resolveViewportBounds(window.visualViewport, { width: window.innerWidth, height: window.innerHeight }),
  );
  const listRef = useRef<HTMLDivElement>(null);

  const allFunctions = useMemo<FunctionEntry[]>(
    () => (engine?.getFunctionList() ?? []).map((fn) => ({ ...fn, english: fn.name, name: localFunctionName(fn.name) })),
    [engine],
  );

  const { token, filtered } = useMemo(() => {
    const tok = extractActiveToken(editValue);
    if (!tok) return { token: '', filtered: [] };

    const scored = allFunctions
      // Match the name in the user's language, or the English one (so SUM still finds SUMME).
      .map((fn) => {
        const local = scoreMatch(fn.name, tok);
        return { fn, score: local >= 0 ? local : scoreMatch(fn.english.toUpperCase(), tok) };
      })
      .filter(({ score }) => score >= 0)
      .sort((a, b) => a.score - b.score || a.fn.name.localeCompare(b.fn.name))
      .slice(0, 12)
      .map(({ fn }) => fn);

    return { token: tok, filtered: scored };
  }, [editValue, allFunctions]);

  // Reset selection when the list changes
  useEffect(() => { setSelectedIndex(0); }, [filtered.length]);

  useEffect(() => {
    if (!visible) return;
    const sync = () => {
      const next = resolveViewportBounds(
        window.visualViewport,
        { width: window.innerWidth, height: window.innerHeight },
      );
      setViewport((prev) => (sameChartBounds(prev, next) ? prev : next));
    };
    sync();
    window.visualViewport?.addEventListener('resize', sync);
    window.visualViewport?.addEventListener('scroll', sync);
    window.addEventListener('resize', sync);
    return () => {
      window.visualViewport?.removeEventListener('resize', sync);
      window.visualViewport?.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, [visible]);

  // Keyboard navigation — capture phase so we intercept before the grid
  useEffect(() => {
    if (!visible || filtered.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          setSelectedIndex((i) => Math.min(i + 1, filtered.length - 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setSelectedIndex((i) => Math.max(i - 1, 0));
          break;
        case 'Tab':
        case 'Enter':
          e.preventDefault();
          e.stopPropagation();
          onSelect(filtered[selectedIndex].name);
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [visible, filtered, selectedIndex, onSelect]);

  // Scroll selected item into view
  useEffect(() => {
    if (!listRef.current) return;
    const item = listRef.current.children[selectedIndex] as HTMLElement | undefined;
    item?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  // No name being typed: show the signature of the function call the caret is inside.
  const hint = useMemo(() => {
    if (!visible || filtered.length > 0) return null;
    const call = activeCall(editValue);
    const english = call ? englishFunctionName(call.name) : '';
    const fn = call && allFunctions.find((f) => f.english.toUpperCase() === english);
    return call && fn ? { fn, argIndex: call.argIndex } : null;
  }, [visible, filtered.length, editValue, allFunctions]);
  if (hint) {
    const open = hint.fn.syntax.indexOf('(');
    const args = splitSyntaxArgs(hint.fn.syntax.slice(open + 1, hint.fn.syntax.lastIndexOf(')')));
    const active = Math.min(hint.argIndex, args.length - 1);
    return (
      <div
        className="fixed bg-white border border-gray-200 rounded-lg shadow-lg z-50 px-3 py-1.5 font-mono text-[12px] text-gray-500"
        style={{ top: position.top, left: position.left }}
        role="tooltip"
      >
        {hint.fn.name}(
        {args.map((a, i) => (
          <span key={i}>
            {i > 0 && (decimalMarkOf(userLocale()) === ',' ? '; ' : ', ')}
            <span className={i === active ? 'font-bold text-gray-900' : ''}>{a}</span>
          </span>
        ))}
        )
      </div>
    );
  }
  if (!visible || filtered.length === 0) return null;

  const selectedFn = filtered[selectedIndex];
  const frame = clampFixedPopup(
    position,
    { width: 360, height: 320 },
    viewport,
  );

  return (
    <div
      className="fixed bg-white border border-gray-200 rounded-xl shadow-2xl z-50 overflow-hidden"
      style={{ top: frame.top, left: frame.left, width: frame.width, maxHeight: frame.height }}
    >
      {/* Header */}
      <div className="text-[10px] text-gray-400 px-3 py-1.5 border-b border-gray-100 bg-gray-50 uppercase tracking-wide font-medium flex items-center justify-between">
        <span>Functions</span>
        <span className="text-gray-300 normal-case tracking-normal">Tab or Enter to insert</span>
      </div>

      {/* List */}
      <div ref={listRef} className="overflow-y-auto" style={{ maxHeight: 200 }}>
        {filtered.map((fn, i) => {
          const isAI = fn.category.startsWith('AI');
          const isSelected = i === selectedIndex;
          // Highlight the matching prefix/substring in the name
          const nameDisplay = highlightMatch(fn.name, token);

          return (
            <div
              key={fn.name}
              className={`px-3 py-2 cursor-pointer flex items-start gap-3 text-sm transition-colors ${
                isSelected ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-50 text-gray-700'
              }`}
              onMouseDown={(e) => { e.preventDefault(); onSelect(fn.name); }}
              onMouseEnter={() => setSelectedIndex(i)}
            >
              <span className={`font-mono font-semibold text-xs px-1.5 py-0.5 rounded shrink-0 ${
                isAI ? 'bg-purple-100/70 text-purple-600' : 'bg-blue-100/60 text-blue-600'
              }`}>
                {nameDisplay}
              </span>
              <div className="min-w-0">
                <div className="text-[11px] text-gray-500 truncate">{fn.description}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Argument hint for selected function */}
      {selectedFn && (
        <div className="border-t border-gray-100 bg-slate-50 px-3 py-2">
          <code className="text-[11px] text-slate-600 font-mono leading-relaxed break-all">
            {localizeFormula(selectedFn.syntax)}
          </code>
        </div>
      )}
    </div>
  );
}

/** Split "a, [b, c], ..." on top-level commas (brackets group optional args). */
function splitSyntaxArgs(inner: string): string[] {
  const out: string[] = [];
  let depth = 0, cur = '';
  for (const ch of inner) {
    if (ch === '[') depth++;
    if (ch === ']') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  return [...out, cur.trim()].filter(Boolean);
}
/** Wrap the matched portion of a function name in a <strong> for visual emphasis. */
function highlightMatch(name: string, token: string): ReactNode {
  if (!token) return name;
  const idx = name.indexOf(token);
  if (idx === -1) return name;
  return (
    <>
      {name.slice(0, idx)}
      <strong>{name.slice(idx, idx + token.length)}</strong>
      {name.slice(idx + token.length)}
    </>
  );
}
