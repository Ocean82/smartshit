# Analysis Audit — 2026-12-13

**Scope:** `src/ai/analysis/` (`budget.ts`, `cleaning.ts`, `reporting.ts` + tests)
against the product problems in `README.md:17-36` / `PRODUCT.md:11-27`.
**Method:** read the three modules, their tests, and every consumer
(`deterministicDispatcher`, legacy `brain.ts`, offline fallback
`store/aiExecution.ts:40-120`, `templates/handlers.ts` executor,
`previewBuilders`, intent routing in `shared/intentParser.ts`); probed behaviour
by executing the functions before changing anything (probe test, since deleted);
baseline 5 tests green in-folder before edits, 19 after, full suite 3600 green.

Items marked ✅ DONE are complete in this change — do not redo them.
Items marked ⬜ OPEN are deliberately not done, with reasons and touchpoints.

---

## 1. Role of this folder in the product

These are the **deterministic local skills** behind three chat intents
(`clean` / `budget` / `report`, `shared/intentParser.ts:13-15`), dispatched by
`DeterministicDispatcher` (`src/ai/pipeline/stages/deterministicDispatcher.ts:194-243`),
also used by the legacy `brain.ts` handlers and the server-offline fallback
`processAICommand` (`src/store/aiExecution.ts:71-99`). Inputs are precomputed
elsewhere: `SheetProfile` (`sheetProfile.ts`) and `SheetInsights`
(`sheetInsights.ts`: totals, top expenses, negative variances, outliers).

| File | Export | Trigger | Output |
|---|---|---|---|
| `budget.ts` | `analyzeBudget`, `savingsRecommendation`, `budgetAnalysisToToolResult` | budget/advise intents, budget-explain queries | overspending list, savings rate, 50/30/20 guide — text only, never mutates |
| `cleaning.ts` | `previewCleaning`, `applyCleaningChanges`, `runCleaningSkill` | `clean` intent; `clean_sheet_data` template tool | preview-first Apply action: trim whitespace, collapse header whitespace, delete duplicate rows |
| `reporting.ts` | `generateReport` | `report` intent | markdown summary (profile + insights + recommendations), text only |

Safety posture is right: budget/reporting are read-only; cleaning is preview-gated
(`clean_sheet_data` is in `chatSlice` high-impact tools), its executor
(`templates/handlers.ts:31`) **recomputes** the preview at Apply time instead of
trusting action params, and the action is scope-bound/stale-checked
(`chatSlice.ts:461`), so recomputation cannot diverge from what was previewed.

## 2. Adequacy verdict

Adequate as deterministic skills, with real correctness defects in the details
(below). The folder is small (112 + 130 + 44 lines) and focused; no barrel
`index.ts` — consumers deep-import, consistent with the capabilities audit's
finding, cosmetic only. `reporting.ts` had **no tests at all** before this audit.

---

## 3. Findings and changes

### ✅ DONE A1 — Budget: savings rate claimed 100% when expenses unknown

Probe: income $5,000, `totalExpenses: undefined` → `savingsRate: 100`,
summary "Current savings rate: 100.0%". `monthlyExpenses ?? 0` invented $0 spend.
Fix (`budget.ts:29-45`): rate only when income **and** expense total are known;
otherwise an explicit assumption line. The income-based 50/30/20 guide is kept.

### ✅ DONE A2 — Budget: deficit understated in savings advice

Probe: $5,000 in, $6,000 out → *"Reduce spending by about $1,000"* — that only
breaks even; hitting the 20% target needs a $2,000 cut. Cause:
`gap = target − max(leftover, 0)` floored the deficit away. Fix
(`budget.ts:86`): `gap = targetSavings − leftover`. Also (same function,
`budget.ts:97`): when no expense total is detected the old code claimed *"you're
meeting the 20% savings target"* against invented $0 expenses; it now says the
target and that spending could not be read. Callers already guard
`monthlyIncome > 0` (dispatcher, `aiExecution`, `brain`); `monthlyIncome` itself
comes from explicit `$/per month` phrasing (`intentParser.ts:90-94`) or the
sheet income total (see A7).

### ✅ DONE A3 — Negative money formatted `$-1,500`

Probe: summary showed `Net cashflow: $-1,500`. Fixed the sign placement in
`budget.ts:4` (`formatCurrency`) and in the shared `formatMoney`
(`responseBuilder.ts:10`) that `reporting.ts` renders through `formatInsights`.
Remaining inline `$${…}` sites (dispatcher/brain data-awareness lines,
`aiExecution` fallback) only print guarded-positive totals or the same
cosmetic flaw — see A8.

### ✅ DONE A4 — `budgetAnalysisToToolResult` mutated its caller's array

`.sort()` in place reordered `analysis.overspendingCategories` for every holder
(probe: `B,A -> A,B`). Fix (`budget.ts:112`): sort a copy.

### ✅ DONE A5 — Cleaning: rows differing only by formula were deleted as "duplicates" (data loss)

Probe: rows `x, =SUM(C2:C3)` and `x, =SUM(C3:C9)` → second row flagged duplicate.
Formula cells store `value: null` + `formula` text (`io/xlsx.ts:83`,
`workbookSlice.ts:539-540`), and `rowSignature` used values only — so Apply
deleted a distinct formula row. This is the most serious finding in this audit.
Fix (`cleaning.ts:17-38`): signature includes formula text, is JSON-encoded
(also kills separator collisions: probe `["a|b","c"]` vs `["a","b|c"]` was
flagged duplicate), trims but is **case-sensitive** (probe: `Alice`/`alice`
were duplicates; deletion is destructive, preview shows only row numbers, so
exact-after-trim is the safe definition — behaviour change, intentional).
Exact-after-trim duplicates are still flagged (tested).

### ✅ DONE A6 — Cleaning: header cells double-counted; formula cells defensively excluded

Probe: header `␣␣First␣␣␣Name␣` produced **two** changes for `A1` (trim, then
collapse) — double-counted in the preview and in `estimateActionChangeCount`
(`aiExecution.ts:200-205`), and shown as two preview rows for one cell.
Fix (`cleaning.ts:39-93`): one change per cell (trim overwrite by normalized
header value, Map-ordered); `trimmedCells` counts unique cells. Formula cells
are skipped in both loops, and `applyCleaningChanges` (`cleaning.ts:96-114`)
now preserves an existing `formula` in updates (type extended) because
`bulkSetCells` assigns `formula` from the update (`workbookSlice.ts:1563`) —
a value-only update on a formula cell would have wiped it. `rowsToDelete`
remains descending for safe deletion order in `handlers.cleanSheetData`.

### ✅ DONE A7 — Reporting: generic sheets told "Data looks balanced"; outliers ignored

Probe: no income/expense/budget signals at all → *"Data looks balanced.
Consider setting a monthly savings target."* Same false assurance when a 5σ
outlier was listed directly above the recommendations. Fix
(`reporting.ts:24-55`): outliers present → explicit "review the unusual
values" recommendation; the balanced line now requires financial evidence
(net cashflow or income/expense/top-expense totals), otherwise the report says
no totals were detected and how to enable a balance check. New
`reporting.test.ts` (4 tests) — this file previously had none.

### Verified-safe / deliberately unchanged

- **Header row = row 0** in cleaning (`cleaning.ts` header loop, duplicate scan
  starts at row 1) matches `buildSheetProfile`'s hard-coded `headerRow = 0`
  (`sheetProfile.ts:117`), though `sheetInsights.detectHeaderRow` scans 5 rows.
  Changing cleaning alone would diverge from the profile the rest of the app
  uses; see A10.
- **Budget/reporting never mutate** and cleaning stays preview-only — posture
  unchanged. Executor recomputes cleaning at Apply (above) — kept.
- **`analyzeBudget` "overspending" fallback:** with no budget variances it
  lists top-3 expenses under `overspendingCategories`. The summary wording
  ("Top spending areas") is honest; only the internal field name overclaims.
  Renaming the field in `BudgetAnalysis` (`ai/types.ts:76`) is churn across
  dispatcher/brain consumers for no user-visible gain — left.

## 4. Open items

- ⬜ **A8 Inline `$-` formatting sites** outside the shared formatters:
  `deterministicDispatcher.ts` data-awareness (`Net: $…`),
  `brain.ts` duplicate, `aiExecution.ts:104-110` fallback. Same one-line sign
  fix each; cosmetic, negative net-cashflow only.
- ⬜ **A9 Currency is hard-coded `$`.** `budget.ts`/`responseBuilder` always `$`
  even for £/€ sheets, though `inferRole` recognises `£€¥` symbols
  (`sheetProfile.ts:17`). `ColumnProfile` doesn't retain which currency, so a
  fix threads symbol→profile→insights→formatters (types in `ai/types.ts`,
  `sheetProfile.ts`, `sheetInsights.ts`, both formatters). Real trust issue
  for non-USD budget users; medium size.
- ⬜ **A10 Period assumption (`monthly*`).** `analyzeBudget`/`savingsRecommendation`
  call sheet totals "monthly" with no date-column/period evidence; the
  dispatcher falls back to `insights.totalIncome` when the user gave no income
  (`deterministicDispatcher.ts:214`, same in `aiExecution`/`brain`). An annual
  sheet gets monthly advice. Fix options: detect a date column/period in
  insights, or soften wording to "income" when the source is the sheet total.
  Cross-file wording change — coordinate dispatcher + brain + aiExecution.
- ⬜ **A11 Cleaning depth (BACKLOG §7).** Only whitespace/headers/duplicates.
  `fill_missing` ("fill blanks with the value above" — the sandbox script path
  already does this) and `convert_types` (numbers/dates stored as text — the
  auditor flags these, `numbersAsText`/`datesAsText` rules, but cleaning does
  not fix them) remain unbuilt as preview steps. Each needs preview+Apply
  parity with `previewCleaning`/`applyCleaningChanges` and handler recompute.
- ⬜ **A12 Trend / month-over-month** (also `capabilities-audit-2026-12-13.md` F6):
  belongs in this layer when built (date+amount buckets, delta %), and the
  `contextualSuggestions` "revenue trends" chip should be wired to it or dropped.
- ⬜ **A13 Exportable audit/report.** `generateReport` returns chat text only;
  a copyable/exportable report (BACKLOG §5) would reuse its sections plus
  `auditor/report.ts`. Not built here.

## 5. Compatibility check (performed)

- Public signatures unchanged except `CleaningApplyResult.cellUpdates` gains
  optional `formula` (already accepted by `bulkSetCells`' type). Dispatcher,
  `brain.ts`, `aiExecution`, `templates/handlers` needed no changes; their
  mocked suites pass unmodified.
- Duplicate-definition change (case-sensitive, formula-aware) can only flag
  *fewer* rows than before — no previously-clean sheet gains deletions.
- Message-text changes are additive/conditional (unknown-expenses and
  no-evidence branches only fire where the old text was wrong); existing
  substring assertions (`5,000`, `already clean`, previewChanges shape) pass.

## 6. Verification

- Baseline: `vitest run src/ai/analysis` → 5 passed (pre-fix, after probes).
- Post-fix: analysis → **19 passed** (14 new: budget 5, cleaning 5, reporting 4);
  related suites (responseBuilder, deterministicDispatcher, brain, templates)
  → 42 passed; `tsc --noEmit` clean; ESLint clean on touched files;
  **full client suite → 3600 passed (257 files)**.
- Files changed: `src/ai/analysis/budget.ts`, `cleaning.ts`, `reporting.ts`,
  `budget.test.ts`, `cleaning.test.ts`, new `reporting.test.ts`,
  `src/ai/responseBuilder.ts` (one-line `formatMoney` sign fix), this doc.
