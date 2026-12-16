# Auditor & Formula Recalculation Edge-Case Audit — 2026-12-16

**Scope:** `src/auditor/` and `src/engine/`, plus the shared helpers/callers
needed to trace three questions: false positives on typed-over formulas,
off-by-one/boundary errors in SUM range-gap detection, and silent failures when
importing Excel formulas with unsupported or volatile functions.
**Method:** code traced end-to-end, then each candidate reproduced by execution
(throwaway Vitest probes under the default and `vitest.integration.config.ts`
real-WASM tiers). Probe files were deleted after recording the outputs. The
original audit changed no production code; Section 2 fixes were applied later
on 2026-12-16 (marked FIXED below).

✅ DONE = probe confirmed the defect (or confirmed a hypothesis wrong).
✅ FIXED = defect addressed with regression tests (see Sections 5 and 6).
⬜ OPEN = still not fixed.

---

## 1. False positives on typed-over formulas

### ✅ DONE A1 — a deliberately typed input referenced by every surrounding formula is flagged as "overwritten" (high severity)

Predicate: `src/auditor/rules/overwrittenFormulas.ts:44-73`.
- `:46-47` requires ≥ 3 formula cells; `:49-50` requires ≥ 70% formulas;
  `:52-57` requires ≥ 70% formula-pattern agreement; `:59-63` flags **every
  numeric cell whose position lies strictly between the first and last formula**
  — there is no before/after snapshot, no check that a formula ever existed,
  and crucially no check that the number is *referenced* by those formulas.
- `src/auditor/utils.ts:101-113` (`classifyCellType` classifies solely on
  `cell.formula`), `:245-266` (`normalizeFormula`), `:324-343`
  (`splitIntoBlocks`, `BLOCK_GAP = 3` at `:327`).
- Severity `high` at `overwrittenFormulas.ts:67`, registered at
  `src/auditor/rules/index.ts:40`; high findings are **never diluted** by
  `src/auditor/score.ts:24-35`.

Probe (`=A2*$B$4`, `=A3*$B$4`, `B4 = 0.2`, `=A5*$B$4`, `=A6*$B$4`):
`['B4']` with message
`B4 holds the number 0.2 but the cells around it in column B are formulas. A formula was probably overwritten…`
— i.e. the app flags the tax-rate input that all four formulas deliberately
reference. The rule's own suggestion ("or confirm the number is intentional",
`:71`) acknowledges the ambiguity; `src/auditor/report.ts:176` states findings
are possible issues, not confirmed errors.

### ✅ DONE A2 — hypothesized "two tables separated by one blank row" FP did **not** reproduce

Probe: formulas `=A1*2..=A3*2` in `B1:B3`, typed `B5 = 42`, formulas
`=C6*2..=C8*2` in `B6:B8` → `[]`. Pattern normalization splits them into two
groups, so this scenario is **not** a confirmed FP. Do not re-report it.

### ⬜ OPEN A3 — related suppression, not a false positive

The dismissal snapshot `src/auditor/utils.ts:45-49` uses `String(value)` for
non-formula cells, so `runAudit` at `src/auditor/index.ts:174-190` treats `1`
and `"1"` as unchanged and keeps a dismissed finding hidden. Undo/redo
restoring the original value re-matches the snapshot. These are false
*negatives*, not typed-over FPs; they are not addressed here.

---

## 2. SUM range gaps — off-by-one and boundary asymmetries

There are **two** detectors: the pre-write guard
`src/lib/formulaGapRisk.ts:36-70` (used by `src/agent/toolHandlers/columnOps.ts:139,156`
and `src/lib/previewBuilders.ts:384-392`) and the post-hoc auditor rule
`src/auditor/rules/rangeGaps.ts:60-169`.

### ✅ DONE B1 — no arithmetic off-by-one in the ±1 neighbour calculation

`src/lib/formulaGapRisk.ts:54-67` uses `cellToRef` (0-based row,
`src/lib/cellRef.ts:25`) and `Math.min/max` then `min-1`/`max+1`;
`refToCell` re-adds 1 at `src/lib/cellRef.ts:34-36`. Canonical range expansion
is inclusive at `src/engine/spreadsheet.ts:593-616` and
`src/lib/formatCellsTool.ts:51-81`. The auditor's
`src/auditor/rules/rangeGaps.ts:32-43` (`linePositions`, `distance ±`) uses the
same convention. Reversed ranges (`A5:A2`) are normalized in
`src/lib/formulaRefs.ts:73-76`. **Not a defect.**

### ✅ DONE B2 (FIXED 2026-12-16) — real off-by-one at the caller: bare-column Apply lands on the summary row

`src/agent/toolHandlers/columnOps.ts:133` computes
`targetRow = bounds.lastRow + 1`; `getColumnDataRows` returns
`excludedRows: summaryRows` at `src/lib/sheetRows.ts:126`, but the caller
ignores it. Probe: `A1="Amount"`, `A2:A4` data, `A5="Total"`, `B5=SUM(A2:A4)`;
`handleApplyFormula({column:'A',formula:'SUM'})` **overwrote A5** with
`=SUM(A2:A4)` (no gap warning, because the detector skips the formula's own
cell at `src/lib/formulaGapRisk.ts:48`). Mirror logic:
`src/lib/previewBuilders.ts:117-153`.

**Fix:** added `getNextDataRow(bounds)` in `src/lib/sheetRows.ts` (advances past
`excludedRows`) and used it in `src/agent/toolHandlers/columnOps.ts` and
`src/lib/previewBuilders.ts`. Regression tests:
`src/agent/toolHandlers/columnOps.test.ts` ("never overwrites an existing Total
row…") and `src/lib/previewBuilders.test.ts` ("skips an existing Total row…").

### ✅ DONE B3 (FIXED 2026-12-16) — false positives at the detector boundary

- **Year/header neighbour:** `A1=2024`, data `A2:A4`, formula `=SUM(A2:A4)`
  → guard returned `Range A2:A4 leaves out the neighboring value in A1 (2024).`
  (`src/lib/formulaGapRisk.ts:49,59`). The auditor rule suppresses year headers
  at `src/auditor/rules/rangeGaps.ts:56-58,95` — the two paths disagreed.
  **Fixed:** `formulaGapRisk.ts` now treats an integer 1900–2100 above/left of
  the range as a header.
- **Adjacent total:** `A4` holds `=SUM(A1:A3)` with computed `"60"`; a second
  formula `=SUM(A1:A3)` → guard flagged `A4 (60)`. The auditor excludes
  aggregate neighbours at `src/auditor/rules/rangeGaps.ts:97`.
  **Fixed:** `formulaGapRisk.ts` skips neighboring aggregate formula cells.
- **Contiguous multi-area:** `=SUM(A1:A3,A4:A6)` with `A1:A6` numeric → guard
  flagged `A4` (start of the second area); the auditor reported **two** findings
  (`A4` excluded from `A1:A3`, and `A3` excluded from `A4:A6`). With a blank
  row (`=SUM(A1:A3,A5:A7)`) the auditor still flagged both boundaries:
  `coveredByOther` at `src/auditor/rules/rangeGaps.ts:88-90` only counted ranges
  owned by a *different* cell and was only consulted in the `distance === 2`
  branch at `:124-125`.
  **Fixed:** `rangeGaps.ts` now uses `coveredByAnyRange` (includes the same
  owner's other areas) and consults it for both distance 1 and distance 2.
  `formulaGapRisk.ts` skips neighbours already inside any area of the same
  formula. Tests: `rangeGaps.test.ts` ("does not flag contiguous multi-area…",
  "does not flag multi-area ranges spanning one empty row") and
  `formulaGapRisk.test.ts`.

### ✅ DONE B4 — false negatives caused by coverage gaps in `formulaGapRisk`

Probe results (`null` = no warning):
- **2-D range:** `=SUM(B2:D4)` with `E2:E4` numeric → `null`. Both branches at
  `src/lib/formulaGapRisk.ts:56,62` require a single column/row, so a 2-D range
  is never checked. **⬜ OPEN** — not in the 2026-12-16 fix scope.
- **Anchored range:** `=SUM($A$2:$A$3)` with `A4` numeric → `null`.
  `extractRangeRefs` at `src/auditor/utils.ts:221-228` filtered out any ref
  containing `$`. **Fixed:** `extractRangeRefs` now accepts `$` anchors and
  strips them from `start`/`end` while keeping the original text in `range`.
  Tests: `formulaGapRisk.test.ts` ("parses absolute ($) anchors…") and updated
  `src/auditor/__tests__/references.test.ts`.
- **One empty row:** `=SUM(A1:A3)`, `A4` empty, `A5=50` → `null`; the guard
  only checked distance 1, whereas the auditor looks across one empty line at
  `src/auditor/rules/rangeGaps.ts:120-128`. **Fixed:** `formulaGapRisk.ts` now
  checks distance 2 when the immediate neighbour is empty (vertical and
  horizontal). Tests: `formulaGapRisk.test.ts` ("flags a numeric cell one empty
  row below…", "…one empty column to the right…").
- Cross-sheet and whole-column/row refs remain skipped by both detectors
  (intentional). Test coverage: new `src/lib/formulaGapRisk.test.ts`; updated
  `columnOps.test.ts`, `previewBuilders.test.ts`, `rangeGaps.test.ts`, and
  `references.test.ts`.

---

## 3. Silent failures on imported Excel formulas

### ✅ DONE → ✅ FIXED C1 — volatile/unsupported formulas with **no cached value** are reported as "kept" but actually recalculate live

`src/io/xlsx.ts:349-352` stores `{value:null, formula:'=TODAY()'}` for a cell
with no saved value (CSV always produces `{value:null, formula}` at
`src/io/xlsx.ts:82-83`). `src/engine/importReconcile.ts:124` counts it as
`kept.volatile` and `continue`s, so it never enters the candidate list. But
`src/engine/spreadsheet.ts:135-144` loads any `value: null` formula via
`setFormula` — i.e. live.
Probe (real WASM): report
`{"live":0,"kept":{"volatile":1,…}}`, note
`"1 formula kept Excel's saved value (1 volatile); it will not recalculate until you edit it…"`,
stored cell `{value:null,formula:'=TODAY()'}`; after `loadWorkbook`,
`getCellValue` returned a `Date`. **The note is factually wrong.**

**✅ FIXED 2026-12-16:** the null/undefined value check now runs before the
volatile check in `reconcileImportedFormulas` (`src/engine/importReconcile.ts`),
so a null-cached volatile formula is counted as `live` (it still runs live in
`loadSheet`), while a volatile formula with a saved value stays `kept.volatile`.
Tests: `importReconcile.test.ts` (null-cached volatile → live; cached volatile →
kept) and `importReconcile.realengine.test.ts` (real WASM returns a `Date` for
the live cell and reports `live: 1`).

### ✅ DONE → ✅ FIXED C2 — unsupported detection is a single error-string heuristic

`src/engine/importReconcile.ts:154` classifies only `#NAME?` as `unsupported`;
`engineError` at `:71-78` maps any other `#…` string/object to `'#ERROR!'` and
therefore `mismatch`. Probe: engine result `'#N/IMPL!'` for `=MADEUP(1)` →
`{"unsupported":0,"mismatch":1}` and the generic note
`"… (1 different result); it will not recalculate…"` — no function name, no
cell id. `src/engine/gapFunctions.ts:3,145-155` documents `#N/IMPL!` for
missing functions, and `src/engine/functionCatalog.ts:69-74,91-92` advertises
`FILTER/SORT/UNIQUE/XLOOKUP/INDIRECT/OFFSET/RAND/RANDBETWEEN` while
`docs/formualizer-gaps.md:69-95` lists array/dynamic, `_xlfn.`, implicit
intersection and locale gaps. There is **no import-time supported-function
allowlist**. Also `src/lib/formulaLocale.ts:93-103` (`canonicalizeFormula`) is
never called from the import path (`src/io/xlsx.ts:345-346` only prepends `=`),
so a stored `=SUMME(A1;2,5)`/semicolon formula is misclassified.

**✅ FIXED 2026-12-16:**
- `#N/IMPL!` is now an engine error (`ENGINE_ERROR_RE`) treated like `#NAME?`
  as `unsupported` (`UNSUPPORTED_ERRORS` in `src/engine/importReconcile.ts`);
  saved Excel error values (`ERROR_TEXT_RE`) are unchanged.
- The report gains `unsupportedCells` (`sheetName`, `cellId`, `functions`),
  populated from the formula's function calls, and `describeImportReport`
  appends `Unsupported: Sheet1!B2 (MADEUP), ...` (first 3 then `and N more`).
- New `canonicalizeImportedFormula` in `src/lib/formulaLocale.ts` is called in
  the `src/io/xlsx.ts` import path for both cell and CSV formulas. It only
  converts when a `;` separator outside quotes or a genuinely translated
  function name (`SUMME`, not `MAX`) is present, so a canonical OOXML
  `=SUM(1,5)` is not rewritten in a comma locale. CSV formula text stored in
  `rawCell.v` is treated as no cached value, so CSV formulas go live.
- Tests: `importReconcile.test.ts`, `importReconcile.realengine.test.ts`
  (`#N/IMPL!` → unsupported, `Sheet1!A1 (MADEUP)` diagnostics),
  `formulaLocale.test.ts`, and `xlsx.test.ts` (localized XLSX/CSV formulas,
  canonical formula left alone under de-DE).

**⬜ OPEN:** no import-time supported-function allowlist was added; detection
remains engine-result based.

### ✅ DONE → ✅ FIXED C3 — array/spill followers lose their formula with no warning

`src/io/xlsx.ts:345` reads only `rawCell.f`. SheetJS marks array-range
followers with `F` and **no** `f` (verified with `XLSX.write`/`XLSX.read` on a
synthetic `A1:A2` array formula: `A2 = {t:'n', v:2, F:'A1:A2'}`). Probe through
`importWorkbookFromFileWithMeta`: `A1 = {value:1, formula:'=SUM(B1:B2)'}`,
`A2 = {value:2}` with **no formula**, and `meta.warnings = []`. The warning
list at `src/io/xlsx.ts:554-571` only covers sheet truncation, "no cached
value", and styles — there is no "formula dropped" category.

**✅ FIXED 2026-12-16:** `src/io/xlsx.ts` detects `rawCell.F` without
`rawCell.f`, counts followers and distinct ranges, and adds a warning such as
`1 cell from 1 array/spill formula was imported as a static value; only the
top-left cell keeps the formula, so editing it will not update the rest.`
Test: `src/io/xlsx.test.ts` ("warns when array/spill followers are flattened to
static values").

### ✅ FIXED (partial) C4 — the only user-facing warning is a count, and it is absent from previews/telemetry

- `src/store/useStore.ts:352-377` appends `describeImportReport` notes to
  `meta.warnings` **after** parsing; `src/store/importOrchestration.ts:65-71`
  puts all notes in the chat message, but `:90-95` shows **only the first** in
  the warning toast. **✅ FIXED 2026-12-16:** the warning toast now joins every
  note (truncated at 240 chars); test in `importOrchestration.test.ts`.
- `src/ai/filePreview.ts:10,19` uses the *pre-reconcile* `meta.warnings`, so
  attachment previews never mention unsupported/volatile formulas
  (`src/components/ChatPanel.tsx:751-757,864-898`). **✅ FIXED 2026-12-16:**
  `buildFilePreview` appends `describeImportReport` notes from a dedicated lazy
  `SpreadsheetEngine` singleton; the preview workbook stays unreconciled so
  stored values still feed the context. Test: `src/ai/filePreview.test.ts`.
- `src/engine/importReconcile.ts:107` (cap 50,000, `:29`) and `:145-168`
  (rejudge only ≤500 failures) freeze formulas without per-cell diagnostics.
  **⬜ OPEN.**
- The note says "Open the Auditor to see which cells"
  (`src/engine/importReconcile.ts:217`), but `src/components/panels/AuditPanelContent.tsx:185-194`
  returns early when the auditor is off, and the only rule listing these cells
  is `src/auditor/rules/savedValueFormulas.ts:14-34` at **info** severity.
  **⬜ OPEN.**
- Swallowed errors with no user message or telemetry:
  `src/engine/spreadsheet.ts:140-144` (`setFormula` catch → blank cell),
  `:173-177` (`getCellValue` → `null`), `:191-193`, `:331-336`
  (`console.error` only), `src/store/importOrchestration.ts:138-140`
  (empty `catch {}`). Telemetry at
  `src/store/useWorkbookFileImport.tsx:80` checks the original `meta.warnings`,
  not the reconcile notes appended later.
  **✅ FIXED 2026-12-16:** `loadSheet`'s `setFormula` catch, `getCellValue`, and
  `evaluateCells` per-cell catch now log with sheet/cell context
  (`src/engine/spreadsheet.ts`); `importOrchestration.ts` logs background audit
  failures with `console.error`; `useWorkbookFileImport.tsx` reads
  `lastImportNotes` (when the workbook IDs match) so post-reconcile warnings
  count toward telemetry.
  **⬜ OPEN:** rejected per-cell formulas are logged but not surfaced to the
  user as a warning.

---

## 4. Verification

Probes were executed (then removed) in both Vitest tiers:
- default tier: typed-over FP (`['B4']`), two-table non-repro (`[]`),
  gap FP/FN matrix (year `A1 (2024)`, total `A4 (60)`, multi-area `A4`,
  `null` for 2-D/anchored/empty-row), multi-area auditor double finding,
  array-formula follower (`A2` no formula, `meta.warnings = []`),
  unsupported classification (`mismatch: 1`).
- `vitest.integration.config.ts` (real WASM): volatile `=TODAY()` note says
  "kept … will not recalculate" but `getCellValue` returns a `Date`.

No production files were modified during the initial audit.

## 5. Section 2 fixes applied — 2026-12-16

| Area | Change | Files |
|---|---|---|
| B2 summary-row overwrite | `getNextDataRow(bounds)` skips `excludedRows`; used by column apply + preview | `src/lib/sheetRows.ts`, `src/agent/toolHandlers/columnOps.ts`, `src/lib/previewBuilders.ts` |
| B4 anchored ranges | `extractRangeRefs` accepts `$` anchors, strips `$` from `start`/`end` | `src/auditor/utils.ts` |
| B3 year header + adjacent total | `formulaGapRisk` ignores year headers above/left and aggregate-formula neighbours | `src/lib/formulaGapRisk.ts` |
| B3 contiguous multi-area | `formulaGapRisk` skips neighbours inside any area of the same formula; `rangeGaps` uses `coveredByAnyRange` at distances 1 and 2 | `src/lib/formulaGapRisk.ts`, `src/auditor/rules/rangeGaps.ts` |
| B4 one empty row/column | `formulaGapRisk` checks distance 2 when the immediate neighbour is empty | `src/lib/formulaGapRisk.ts` |

Tests: new `src/lib/formulaGapRisk.test.ts`; updated
`src/agent/toolHandlers/columnOps.test.ts`, `src/lib/previewBuilders.test.ts`,
`src/auditor/rules/rangeGaps.test.ts`, `src/auditor/__tests__/references.test.ts`.

Verification: client unit suite 3680 passed (261 files); real-WASM integration
suite 111 passed, 2 skipped (8 files, 1 skipped); `tsc --noEmit` clean;
`eslint . --max-warnings=0` clean.

## 6. Section 3 fixes applied — 2026-12-16

| Area | Change | Files |
|---|---|---|
| C1 null-cached volatile | Null/undefined saved value checked before volatile; counted `live` because it runs live | `src/engine/importReconcile.ts` |
| C2 unsupported `#N/IMPL!` | Added `ENGINE_ERROR_RE` + `UNSUPPORTED_ERRORS` (`#NAME?`, `#N/IMPL!`); saved `ERROR_TEXT_RE` unchanged | `src/engine/importReconcile.ts` |
| C2 unsupported diagnostics | `unsupportedCells` with sheet, cell ID, function names; `describeImportReport` adds `Unsupported: Sheet!B2 (MADEUP)...` (max 3 + count) | `src/engine/importReconcile.ts` |
| C2 locale on import | New `canonicalizeImportedFormula` (only for `;` outside quotes or genuinely translated names); used for cell + CSV formulas; CSV formula text treated as no cached value | `src/lib/formulaLocale.ts`, `src/io/xlsx.ts` |
| C3 array/spill followers | Detect `rawCell.F` without `rawCell.f`; count cells/ranges; add explicit static-value flatten warning | `src/io/xlsx.ts` |
| C4 toast | Warning toast joins all import notes (truncated at 240 chars) | `src/store/importOrchestration.ts` |
| C4 preview | Append post-reconcile reconcile notes using a dedicated lazy `SpreadsheetEngine`; preview workbook stays unreconciled | `src/ai/filePreview.ts` |
| C4 logging/telemetry | Log engine formula/read/evaluate catches with sheet/cell context; log background audit failure; telemetry reads `lastImportNotes` when workbook IDs match | `src/engine/spreadsheet.ts`, `src/store/importOrchestration.ts`, `src/hooks/useWorkbookFileImport.tsx` |

Tests: new `src/ai/filePreview.test.ts`; updated
`src/engine/importReconcile.test.ts`,
`src/engine/importReconcile.realengine.test.ts`, `src/io/xlsx.test.ts`,
`src/lib/formulaLocale.test.ts`,
`src/store/__tests__/importOrchestration.test.ts`.

Verification: client unit suite 3694 passed (262 files); real-WASM integration
suite 113 passed, 2 skipped (8 files passed, 1 skipped); `tsc --noEmit` clean;
`eslint . --max-warnings=0` clean.

Remaining ⬜ OPEN from Section 3: per-cell diagnostics for the 50k formula cap
and ≤500 rejudge limit; "Open the Auditor" guidance when the auditor is off /
info-severity-only rule; no user-facing warning for per-cell engine-rejected
formulas (now logged). No import-time supported-function allowlist added.
