# Cell entry and date arithmetic plan

**Status: implemented.** Item 3 changed during the work: `TEXT` is overridden with SheetJS's formatter (`src/engine/textFunction.ts`); `TIME` (returned text) and `AGGREGATE` (missing) are overridden in `src/engine/gapFunctions.ts`. Formulas such as `=A1+30` also inherit the date format of `A1` on entry. Known limit: the engine gives custom functions no way to return a real error value, so an error from an override shows its code as text and `IFERROR` cannot catch it.

Source: investigation of how typed and pasted values and date formulas behave. Conventions: Vitest only, no new dependencies, failing test first. Run `npx vitest run src/lib src/store src/auditor src/components scripts`, plus `npx vitest run --config vitest.integration.config.ts src/engine` for the engine changes, then `npx tsc --noEmit` and `npx eslint src`.

## 1. One parser for typed and pasted text
Today typing uses `Number(val)` (`EditingController.tsx`) and paste uses `coerceValue` (`workbookSlice.ts`). They disagree, and both leave `$5`, `1,200`, `12%` and dates as text.

New `src/lib/parseTypedValue.ts` returns `{ value, numberFormat? }`, used by both paths.
- Blank stays null. Whitespace-only stays text (not 0). A leading apostrophe forces text, as in Excel.
- `TRUE`/`FALSE` (any case) become booleans.
- Plain decimals and exponents become numbers. Hex (`0x1F`), `Infinity` and similar stay text.
- Thousands (`1,200`), currency (`$5`, `-$5`, `($5)`, `£`, `€`, `¥`), percent (`12%` is stored as 0.12), and parentheses negatives (`(30)`) become numbers with a matching format (`number`, `currency*`, `percent*`).
- Dates become Excel serials with a date format: `1/15/2024` (US month/day, but day-first when the first part is above 12), `2024-01-15`, `Jan 15, 2024`, `15-Jan-2024`. Two-digit years follow Excel (00-29 is 2000s). Impossible dates (`2/30/2024`) and year-less forms (`3/4`, `1-2`) stay text.
- Times (`3:45 PM`, `15:45`) become day fractions with a time format.
- The format is applied only when the cell has no number format yet. A cell formatted as Text keeps the raw string.
- Serial math moves to `src/lib/dateSerial.ts`, shared with `src/io/csvDates.ts`.

## 2. Date values from formulas
`TODAY()+30`, `DATE(...)+30`, `NOW()+1` and `DATEVALUE(...)` return a JS Date, which `computedValueToString` turns into `#ERROR!`. Convert a Date to its Excel serial there. Update the pinned test in `knownGaps.realengine.test.ts` and the #312 import warning in `engineKnownIssues.ts`.

## 3. TEXT month and day names, TIME
`TEXT(date,"mmm d, yyyy")` gives `01m d, 2024`. `TIME()` returns a string, not a day fraction. Check how custom functions are registered (the ONNX and AI functions do it) and override `TEXT` for date and time pictures only, falling through to the engine otherwise. If no hook exists, record it as an upstream gap with a pinned test and stop.

## 4. Date-as-text audit rule
After 1: `CellInfo` gets `numberFormat`, and a rule `dates-as-text` flags text that parses as a date inside a column of cells formatted as dates. Medium, no auto-fix. Landing page updated.

## Risks
Item 1 changes what gets stored for typed input, so existing habits change (`1,200` becomes a number). Month/day order defaults to US, with day-first inferred only when unambiguous.

## Locale (added later)
Numbers, dates, currencies and formulas follow the browser locale (`src/lib/userLocale.ts`). Where the decimal is a comma: typed numbers (`1,5`, `1.234,56`, `5 €`) and dotted dates are read (`parseTypedValue`); values are shown with the locale's marks (`formatCellValue`); the editor, formula bar and copy write numbers and formulas the way that user writes them; and formulas are accepted in either notation, `=ROUND(A1*1,5; 0)` or `=ROUND(A1*1.5,0)` (`src/lib/formulaLocale.ts`). The stored formula is always the English form, so the engine, the assistant and shared files never see the local one. Not done: translated function names (`SUMME`, `RUNDEN`), localized format-menu labels, array-constant separators.
