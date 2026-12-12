# Formualizer Gaps & Issues for SmartSht

> Compiled from: GitHub issues, source analysis, SmartSht integration behavior, and formualizer.dev docs.
> SmartSht uses `@ocean8219/formualizer@^0.9.3` (aligned with upstream 0.9.3 as of 2026-09-11).
> Last doc refresh: 2026-09-25.

---

## 1. Version Status (current: 0.9.3)

SmartSht is on **0.9.3**. The earlier 0.7.2 → 0.8.4 upgrade path is complete.

Notable 0.8.x–0.9.x gains already in tree:

- Structural edit / dependency-graph hardening from 0.7.3–0.8.4
- 0.9.0 circular-cell fixed-point retention (large recalc wins for converged cycles)
- 0.9.2 cache-only XLSX recalc APIs (opt-in; SmartSht does not use these yet)
- 0.9.3 broader date/time text parsing (partial #290), COUNTIF/COUNTBLANK blank arithmetic (partial #285), bulk-ingest dependency fixes, formula-assignment failure reporting

**Recommendation:** Stay on `^0.9.3` for now. Do not blind-upgrade further until golden-set tests and import-honesty warnings are green in CI. Re-evaluate when upstream closes remaining P0 issues below.

---

## 2. Remaining Risks — Open Upstream Issues (Affecting SmartSht Import/Eval)

These are open issues on GitHub that directly impact SmartSht's uploaded worksheet behavior:

### Critical for Imported Workbooks

| Issue | Impact on SmartSht |
|-------|-------------------|
| [#312](https://github.com/psu3d0/formualizer/issues/312) — binary +/- preserve a Date type that Excel doesn't have | The engine still returns a Date object for `DATE(...)+30`; the grid converts it to Excel's serial number (`computedValueToString`), so users see the right value. Pinned in `knownGaps.realengine.test.ts`. |
| [#291](https://github.com/psu3d0/formualizer/issues/291) — date text in ordering comparisons and COUNTIF/SUMIF diverges from Excel | COUNTIF/SUMIF with date criteria produce wrong counts |
| [#290](https://github.com/psu3d0/formualizer/issues/290) — additional date/time text forms rejected that Excel accepts | Single-digit year, 24:00, fractional seconds, month-year formats fail to parse |
| [#319](https://github.com/psu3d0/formualizer/issues/319) — MATCH exact-match coerces blank cell to 0 | **Not reproducible on 0.9.3** — pinned as a regression guard |
| [#285](https://github.com/psu3d0/formualizer/issues/285) — COUNTBLANK/COUNTIF over never-written blank ranges | **Not reproducible on 0.9.3** — pinned as a regression guard |
| [#283](https://github.com/psu3d0/formualizer/issues/283) — VLOOKUP/HLOOKUP approximate mode has no sortedness guard | Approximate lookups return `#N/A` on unsorted data even when the key exists; exact match (`FALSE`) is correct |
| [#295](https://github.com/psu3d0/formualizer/issues/295) — wildcard matchers ignore ~ escapes, leak SQL LIKE metacharacters | `*` and `?` work; `~` escapes are dropped and `_` / `%` act as wildcards |

**External workbook references (2026-12-12):** the engine cannot read other workbooks. Import now detects `[Book.xlsx]Sheet!A1` links, keeps Excel's saved value for those formulas, and reports them with the `external-workbook-link` auditor rule instead of `missing-sheet-reference`.

**Verified against 0.9.3 (2026-11-15)** — characterisation tests in
`src/engine/knownGaps.realengine.test.ts`. The import card (`#182`,
`src/lib/engineKnownIssues.ts`) warns only for the three patterns that actually
diverge (#312, #283, #295); the two fixed issues stay as regression guards so a
future upgrade is caught in CI rather than in a user's workbook.

### Structural Edit Bugs (Affect Row/Column Insert During Use)

| Issue | Impact |
|-------|--------|
| [#313](https://github.com/psu3d0/formualizer/issues/313) — row/column insert doesn't invalidate position-sensitive open-range readers | After inserting rows, MATCH/INDEX formulas serve stale values |
| [#314](https://github.com/psu3d0/formualizer/issues/314) — structural-delete invalidation ignores cross-axis interval | Up to 12.8x unnecessary recalculation on deletion |
| [#304](https://github.com/psu3d0/formualizer/issues/304) — default-sheet insert publishes name/table vertices into cell index | Named ranges silently destroyed, stale values served |
| [#303](https://github.com/psu3d0/formualizer/issues/303) — undo of logged row insert leaves data unrestored | Wrong values after undo |
| [#302](https://github.com/psu3d0/formualizer/issues/302) — structural edit on unrelated sheet drops formula→name edges | Silent stale values across sheets |
| [#301](https://github.com/psu3d0/formualizer/issues/301) — undo of value write to referenced empty cell drops dependent formula edge | Silent stale values after undo |

### Other Eval Issues

| Issue | Impact |
|-------|--------|
| [#333](https://github.com/psu3d0/formualizer/issues/333) — CELL("contents") on blank cell and CELL("address") off-sheet | CELL() function returns wrong values |
| [#265](https://github.com/psu3d0/formualizer/issues/265) — reference-returning selections inherit false compressed-range self-cycles | Circular reference false positives |
| [#288](https://github.com/psu3d0/formualizer/issues/288) — legacy .xls (BIFF) ingest lacks formula fidelity | 33% formula load failure rate on .xls files |

---

## 3. Features/Functions NOT Supported

Based on the documented categories and what's commonly used in Excel but NOT listed:

### Missing/Incomplete Function Categories

| Category | What's Missing | Common Usage |
|----------|---------------|-------------|
| **Array/Dynamic** | `SEQUENCE`, `RANDARRAY`, `LET` (available in LET/LAMBDA category but may have edge cases) | Modern Excel 365 formulas |
| **Cube Functions** | `CUBEVALUE`, `CUBEMEMBER`, `CUBESET`, etc. | Power Pivot/OLAP workbooks |
| **Web Functions** | `WEBSERVICE`, `ENCODEURL`, `FILTERXML` | Web-connected spreadsheets |
| **External References** | `[Book2.xlsx]Sheet1!A1` cross-workbook references | Multi-file linked workbooks |
| **User-Defined Functions (VBA)** | Any VBA/macro-based custom functions | Macro-enabled workbooks (.xlsm) |
| **Power Query** | `_xlfn.` prefixed functions from newer Excel | Excel 365-specific calculations |

### Known Behavioral Gaps vs. Excel

| Feature | Formualizer Behavior | Excel Behavior |
|---------|---------------------|----------------|
| **Implicit intersection** (`@` operator) | Likely not fully supported | Excel 365 uses `@` for implicit intersection in dynamic arrays |
| **Structured references** | Supported via `addTable()` but may have edge cases | `Table1[Column]` syntax in formulas |
| **Named ranges** | Supported but has edge-drop bugs (#302, #304) | Critical for complex workbooks |
| **R1C1-style references** | Unknown support level | Some exported formulas use R1C1 |
| **Array formulas (CSE)** | `{=FORMULA}` legacy array entry | Ctrl+Shift+Enter formulas in older Excel |
| **Error propagation** | Generally correct but COUNTIF/SUMIF edge cases | Strict Excel error semantics |
| **Locale-aware parsing** | Limited — uses `FormulaDialect.Excel` | Semicolons as arg separators in EU locales |
| **1904 date system** | Unknown | Mac Excel uses 1904 date system |

---

## 4. Date/Time Specific Issues

SmartSht works around #312 (Date to serial in the grid) and overrides three engine functions: `TEXT` with SheetJS's Excel formatter (`src/engine/textFunction.ts`), because the engine mishandled most date pictures, and `TIME` (returned text) and `AGGREGATE` (missing) in `src/engine/gapFunctions.ts`.

Dates remain a high-risk area for SmartSht imports, with partial relief in 0.9.3:

1. **Serial number interpretation** — Formualizer handles Excel serial dates (1900 system) but:
   - Issue #312: Date arithmetic (+/-) preserves a Date type Excel doesn't have (**still open**)
   - Issue #290: Partially addressed in 0.9.3 (#398) for single-digit years, `24:00`, truncated fractional seconds, month-year forms; remaining cases tracked in #416
   - Issue #291: Date text comparisons in COUNTIF/SUMIF diverge (**still open**)

2. **Date text forms** — 0.9.3 accepts more Excel-compatible text; still verify DATEVALUE/TIMEVALUE routing and `"24:00"`-as-full-day arithmetic (#416).

3. **Time functions with dates** — When a cell contains a datetime serial like `45488.75`, functions like HOUR/MINUTE/SECOND should extract the fractional part, but the Date type preservation bug (#312) may cause incorrect extraction.

---

## 5. Lookup Function Issues

| Function | Issue |
|----------|-------|
| VLOOKUP (approx mode) | No sortedness validation (#283) — returns garbage on unsorted ranges instead of #N/A |
| MATCH (exact mode) | Blank→0 coercion (#319) — matches empty cells when searching for 0 |
| XLOOKUP | Should work (listed in docs) but verify edge cases with wildcards |
| INDEX/MATCH combo | Works for basic cases; may fail after row inserts (#313) |
| INDIRECT | May not resolve cross-sheet references correctly given named-range bugs |

---

## 6. Conditional/Criteria Function Issues

All functions using criteria matching (wildcards, comparisons) are affected by #295:

- `COUNTIF` / `COUNTIFS`
- `SUMIF` / `SUMIFS`  
- `AVERAGEIF` / `AVERAGEIFS`
- `DCOUNT` / `DSUM` / `DAVERAGE` etc.

**Specific problems:**
- `~` escape for literal `*` and `?` is ignored
- SQL LIKE metacharacters may leak through
- Exponential regex behavior on certain patterns (potential DoS)
- Date text in criteria diverges from Excel (#291)

---

## 7. What to Fix in Formualizer (Priority Order)

### P0 — Blocking SmartSht core functionality

1. **Date arithmetic type preservation** (#312) — Causes formula results to be Date objects instead of numbers
2. **VLOOKUP/HLOOKUP approximate mode sortedness** (#283) — Returns garbage data
3. **Date text parsing residual gaps** (#290 / #416) — Partial fix in 0.9.3; remaining DATEVALUE/TIMEVALUE / full-day `24:00` cases
4. **Wildcard/criteria matching** (#295) — COUNTIF/SUMIF wrong results and perf issues

### P1 — Causes incorrect data after user edits

5. **MATCH blank→0 coercion** (#319)
6. **COUNTBLANK on sparse ranges** (#285) — Partial arithmetic blank counting in 0.9.3; not all semantics
7. **Date text in COUNTIF/SUMIF criteria** (#291)
8. **Row insert invalidation for MATCH/INDEX** (#313)

### P2 — Structural integrity

9. **Named range edge drops on structural edits** (#302, #304)
10. **Undo bugs** (#301, #303)
11. **Cross-axis invalidation waste** (#314)

### P3 — Import fidelity

12. **.xls BIFF formula load failures** (#288) — 33% failure rate
13. **CELL() function divergence** (#333)

---

## 8. SmartSht-Specific Workaround Applied

In the meantime (until Formualizer fixes land), SmartSht now:

- **Stores Excel's pre-computed values** during import instead of re-evaluating formulas through Formualizer
- **Uses store values as display source of truth** for non-formula cells
- **Falls back to stored values** when Formualizer evaluation produces empty/error results for formula cells
- **Only sends formulas to Formualizer for evaluation** when the user explicitly edits a formula cell

This means imported worksheets display correctly, but editing an imported formula cell will use Formualizer's evaluation — which may produce different results for the affected functions above.

---

## 9. Upgrade Path

Current pin:

```bash
# already in package.json
"@ocean8219/formualizer": "^0.9.3"
```

Before any further upgrade:

1. Run `npm run test:realengine` (golden set in `formualizer.realengine.test.ts`)
2. Re-check import honesty warnings on a styled workbook with formulas
3. Spot-check: date arithmetic (#312), approx VLOOKUP (#283), COUNTIF wildcards (#295)

Do **not** upgrade past 0.9.3 solely because a newer tag exists — require golden-set green + known-risk review.
