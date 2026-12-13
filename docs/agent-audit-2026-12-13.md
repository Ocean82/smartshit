# Agent Audit — 2026-12-13

**Scope:** `src/agent/` (`parser.ts`, `formulaPatterns.ts`, `executor.ts`,
`toolHandlers/*`) against the product problems in `README.md:17-36` /
`PRODUCT.md:11-27`.
**Method:** read every handler and the full parser; checked dispatch coverage
registry-vs-handlers-vs-templates programmatically; probed suspected defects by
executing handlers/parser before changing anything (probe tests, since deleted);
baseline 309 agent tests green before edits, 328 after, full suite 3619 green.

Items marked ✅ DONE are complete in this change — do not redo them.
Items marked ⬜ OPEN are deliberately not done, with reasons and touchpoints.

---

## 1. Role of this folder

`src/agent` is the **Tier-1 instant path plus the shared execution engine for
every other path** (goal router, Tier-2 capabilities, macro planner, LLM Apply
all end up in `executeTool`/`executeToolAsync`):

- `parser.ts` (1073 lines) — regex NL→tool calls, no LLM. Safety wrapper:
  non-command/question/compound guards defer to macro-planner/LLM; destructive
  tools vetoed from question phrasings. Exact-phrase coverage is completed by
  Tier-2 paraphrases (`docs/capabilities-audit-2026-12-13.md`) and the
  first-session corpus (`shared/firstSessionCorpus.ts`, tested in
  `firstSessionCorpus.test.ts`).
- `formulaPatterns.ts` — advanced-formula requests (COUNTIF/SUMIF/IF/VLOOKUP/
  aggregates) and weighted average, requiring explicit destination + operands.
- `executor.ts` — never-throws dispatch: alias normalization, template routing,
  sandbox `execute_script`. `tools.ts` re-exports the canonical
  `shared/toolRegistry.ts` (single source of truth, also server prompt/allowlist).
- `toolHandlers/*` — 32 tool handlers (cell/column/sheet/query/format/layout/
  misc/join/navigation), typed-value reading (`parseTypedValue`) so assistant
  writes land like typed input, range-gap protection for `apply_formula`
  (`formulaGapRisk`), summary-row exclusion in read paths.

Dispatch coverage audit (programmatic): every canonical registry tool resolves
to a handler, a template, or a documented upstream special case
(`execute_macro` in `aiExecution`, `analyze_data` stub in templates,
`execute_script` in the executor) — **except `save_preference`** (G5 below).

## 2. Adequacy verdict

Structurally sound and well-tested (309 pre-existing tests, incl. false-positive
and non-command suites). The defects are in handler contracts and a few parser
regexes — several silently wrote to the wrong place while reporting success,
which is exactly the trust failure this product exists to prevent.

---

## 3. Findings and changes

### ✅ DONE G1 — `add_row` with `afterRow` overwrote that row instead of inserting

Probe: `{values:['NEW'], afterRow:1}` wrote `A2='NEW'` over existing data, no
insert. Registry contract (`shared/toolRegistry.ts:302`): *"Insert after this
row (0-indexed)"*. Fix (`cellOps.ts:76-100`): validate `afterRow` (non-negative
integer), `ctx.insertRow(afterRow)`, write at `afterRow+1` — the store's
`insertRow` already shifts cells/charts/merges/named ranges and rewrites
formula refs (`workbookSlice.ts:1455`). The typed-values test that encoded the
bug (expected `B11`) is corrected to the contract (`B12`) with a comment.
Related parser gap fixed in G7.

### ✅ DONE G2 — `modify_column` destroyed formula totals and misread percents

Probe: multiply B×2 over `12%`, `50`, `=SUM(B2:B3)` total → writes `24`, `100`,
`124` — the SUM cell became a static number (formula lost via bulk write), and
the percent cell became value `24` (displays 2400%). Fix
(`columnOps.ts:30-75`): skip summary rows (`findSummaryRowIndexes`, same
exclusion queryOps/goals use) and formula cells; parse with
`parseNumericDisplay` so `12%` is `0.12`. Existing AA/header tests unaffected.

### ✅ DONE G3 — `filter` dropped `value2` and accepted any condition string

Probe: `{condition:'between', value:'1', value2:'10'}` → filter config with no
`value2` (lower bound only), success reported. `{condition:'greaterThan'}` →
passed through as a bogus condition, success reported. Fix
(`miscOps.ts:17-70`): case-insensitive allowlist of `FilterConditionType`
values (+ legacy `eq`/`not_empty` aliases existing callers emit), reject
unknown conditions, require `value`/`value2` where the condition needs them,
and pass `value2` through (`FilterConfig.value2`, `types/domain.ts:177`).

### ✅ DONE G4 — `set_checkbox` wrote unvalidated refs; `set_range` succeeded on empty input

Probes: `{cell:'banana'}` → wrote cell `BANANA`, success. Reversed range
`C10:C2` → "Set 0 checkbox cell(s)" success. `{values: []}` →
"Filled 0 cells" success (after pushing a no-op history entry). Fixes:
checkbox validates via `requireCellRef` and normalizes range endpoints
(`miscOps.ts:124-160`); `set_range` builds updates first and fails before
`pushHistory` when nothing is writable (`cellOps.ts:38-70`).

### ✅ DONE G5 — `save_preference` had no handler (executor leaked "Unknown tool")

Dispatch audit: the only registry tool with no handler/template/special-case.
It is hidden+mutate, so it sits in the server parse allowlist; its only emitter
was the deprecated `brain.ts` "remember that…" handler, and no preference
storage exists anywhere in the store. Fix (`miscOps.ts:273`, registered in
`toolHandlers/index.ts`): explicit handler returning an honest failure
("Saving preferences is not available yet — I have not saved anything")
instead of the internal `Unknown tool: save_preference`. Real persistence is
A9 below — deliberately not half-built here.

### ✅ DONE G6 — Query handlers: `formula_analyzer` echoed instead of explaining; `$-` formatting

Probe: analyzer returned only `Formula in C2: =IF(...)` while the registry
promises *"Debug and explain a complex formula. Breaks down the logic…"*.
Fix (`queryOps.ts:13-40`): append `explainFormula()` (the same explainer the
cell inspector uses) with header-row names as context. Also `find_max/min`
formatted negatives as `$-50` → now `-$50` (`queryOps.ts:145-148`), matching
the budget fix in `docs/analysis-audit-2026-12-13.md` A3.

### ✅ DONE G7 — Parser: wrong-row delete target, garbage columns, and missed forms

All reproduced by executing `parseMessage`:

1. **Critical:** `remove the row containing Netflix` parsed to
   `delete_row {match: 'the'}` — the optional `(?:the\s+)?` backtracked so the
   capture was the word "the", i.e. delete a row containing "the". Fix
   (`parser.ts`): dedicated `containing` pattern claimed first (with the same
   if/when conditional-defer guard as numeric deletes), `'the'/'a'/'an'` added
   to `VAGUE_MATCH_RE`, and `removeSimple` rejects leftover
   `row containing …` captures instead of matching them literally.
2. `average of Amount` without profile columns parsed to
   `apply_formula {cell: 'OF'}` (regex backtracking: "Amo" fails `\b`, so the
   token became "of"). Same class in count-formula. Fix: stopword tokens are
   not columns — resolve via profile or clarify which column (patterns the
   sort/% blocks already use). With a profile the mentioned header still wins.
3. `put 500 in AA12` and `AA1234 = 500` not understood (single-letter,
   ≤3-digit refs). Widened to `{1,3}` letters / `{1,7}` digits, matching
   `requireCellRef`.
4. `rename column Amount to Total` not understood (single-letter only).
   Added the explicit-`column` named form; it cannot steal find-and-replace
   (`change Rent to Housing` still routes there — tested).
5. `highlight negatives in blue` → red fill (Tier-1 runs before Tier-2, so the
   capabilities fix never saw it). Now honours the colour word like every
   other highlight path.
6. `insert a row at row 3 with X, 5` wrote the literal label
   `"at row 3 with x"` into an appended row. Positional phrasing
   (`at/in/on row N`, `after row N`, leading position only) now emits
   `afterRow` per the G1 contract and strips the phrase from values.

### ✅ DONE G8 — `multi_sheet_join` validated nothing about `columnsToCopy`

Probes: `columnsToCopy: ['ZZZ']` → success "Joined 1 data points", wrote a
`Src ZZZ` header and an `undefined` data value. `columnsToCopy: 'B'` (string)
→ raw `colsToCopy.forEach is not a function` surfaced via the executor's
catch-all. Fix (`joinOps.ts:22-48`): require a non-empty array, resolve every
column in the source sheet up front, fail listing unresolved ones before any
write. Also aligned data loops/header writes to `findHeaderRow` instead of
hard-coded row 0 (headers were appended on row 0 even when the target's header
row was elsewhere). This handler previously had no tests; join cases are in
`executor.test.ts`.

### ✅ DONE G9 — Malformed formulas accepted as success

Probe: `=SUM(B2:B3`, `=SUM(`, `=FOO BAR(1)` all returned success and wrote the
formula (engine then shows an error cell). Fix (`types.ts:165`
`formulaHasBalancedParens`, string-literal-aware; enforced in
`apply_formula` `columnOps.ts:88` and `set_cell` `cellOps.ts:18`, the latter
validated before `pushHistory` so rejections leave no undo entry). Preview
posture already showed the formula text, so this is defence-in-depth for
auto-apply and macro paths, not a behaviour change for valid input.

### ✅ DONE G10 — Sort direction case-sensitivity

Probe: `sort_sheet {direction: 'DESC'}` sorted ascending (`desc` compared
case-sensitively). Fixed in `sort_sheet` and `multi_sort` rules
(`sheetOps.ts`), lowercasing before comparison. Parser already emits lowercase.

### Verified-safe / deliberately unchanged

- **`execute_macro` has no executor handler by design** — `aiExecution`
  special-cases it (one undo group, format-only preview), and the Tier-2
  router defers recipe caps precisely to avoid a steps-less `execute_macro`
  reaching the executor. Registering it here would bypass that. Unchanged.
- **`clear_sheet` empties cells only** — that is its documented contract
  (preview builder: "every cell that actually holds content would be emptied",
  `previewBuilders.ts:127`); charts/filters are sheet furniture, not cells.
  Unchanged.
- **`find_and_replace` skips formula cells** and counts only those whose
  stored value contains the find text — conservative and correct; formula
  *results* are not searched, matching the preview-first posture. Unchanged.
- **Typed-value reading** (`applyBulkTyped`/`resolveAiValue`) — assistant
  writes read like typed input, existing formats preserved. Verified by
  `executor.typedValues.test.ts`. Unchanged.
- **Parser safety wrapper** (non-command, compound, question/destructive
  vetoes, judgment deferral) — extensive false-positive suites pass unchanged.

## 4. Open items

- ⬜ **A9 Real `save_preference`** (see G5): needs a store home
  (`ExecutionContext.savePreference?` hook + composed-store implementation +
  persistence) and prompt injection where `userPreferences` is consumed
  (legacy `brain.ts` input). Until then the honest-failure handler stands.
- ⬜ **A10 Positional add-row edges:** `insert a row at row 1 …` (no valid
  `afterRow ≥ 0` — would need handler support for insert-before-first) and
  trailing positional phrasing (`add X, 5 at row 3`) are not parsed; both
  defer to LLM/append today. Leading `at/after row N` (N≥2 / N≥1) is done.
- ⬜ **A11 Bulk formula validation:** `set_range`/`add_row` formula strings go
  through `applyBulkTyped` unvalidated (G9 covers single-cell paths). A
  malformed formula inside a range becomes an error cell; the preview shows
  it. Validate per-cell in `applyBulkTyped` if error-cell reports appear.
- ⬜ **A12 `multi_sheet_join` semantics:** duplicate source keys last-wins,
  case-sensitive exact key match, appended columns always go after the last
  data column. Reasonable defaults, but undocumented in the registry
  description — worth a registry copy update when next touched. No join e2e.
- ⬜ **A13 Parser/output case:** the parser works on the lowercased message,
  so written labels/matches are lowercase (`add a row: X` writes `x`).
  Pre-existing, consistent, and row matching is case-insensitive — noted
  here so nobody "fixes" one site. Changing it means threading original-case
  captures through every block.

## 5. Compatibility check (performed)

- No `shared/toolRegistry.ts` changes: all fixes make handlers honour the
  existing registry contracts (`afterRow`, `FilterConfig.value2`, condition
  names). Server prompt/allowlist and Modelfiles untouched.
- Pipeline consumers (`agentParser` stage, semantic router, macro executor,
  `aiExecution`) needed no changes; pipeline/service suites pass (169 tests).
- Behaviour tightenings only reject previously-garbage inputs (bad refs,
  unknown conditions, unbalanced formulas, unresolved join columns) or stop
  overwriting formulas/summary rows — no valid call changes result. The one
  intentional output change is `add_row` position (G1) and updated
  typed-values expectation (`B11`→`B12`).
- Test harness extension in `executor.test.ts` is additive (optional
  `computed`/`sheets` opts; capture arrays).

## 6. Verification

- Baseline: `vitest run src/agent` → 309 passed (pre-fix).
- Post-fix: agent → **328 passed** (19 new: executor audit describe 12,
  parser gaps 6, typed-values expectation corrected); pipeline+services →
  169 passed; `tsc --noEmit` clean; ESLint clean on `src/agent`;
  **full client suite → 3619 passed (257 files)**.
- Files changed: `parser.ts`, `toolHandlers/{cellOps,columnOps,sheetOps,
  miscOps,queryOps,joinOps,types,index}.ts`, `executor.test.ts`,
  `executor.typedValues.test.ts`, `parser.gaps.test.ts`, this doc.
