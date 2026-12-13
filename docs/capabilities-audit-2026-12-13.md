# Capabilities Audit — 2026-12-13

**Scope:** product purpose vs. `src/ai/capabilities/` (and the catalog it resolves
against in `shared/capabilities.js`), whether the files are adequate, and what was
changed. **Method:** read README/PRODUCT/ROADMAP/BACKLOG, the full pipeline
(`chatService` stage order), Tier-1 parser, goals, deterministic skills, auditor
layout, and tool registry; probed `resolveCapabilityParams` behaviour by executing
it before changing anything; baseline test run before edits (39 passed in
capabilities + semantic-router suites), full suite after (3586 passed).

Items marked ✅ DONE are complete in this change — do not redo them.
Items marked ⬜ OPEN are deliberately not done, with the reason and exact touchpoints.

---

## 1. What the app is trying to solve

Evidence: `README.md:17-36`, `PRODUCT.md:11-27`, `docs/ROADMAP.md`.

- **Problem:** someone receives or must sign off a spreadsheet (budget, expense
  report, financial model) full of formulas they did not write. They cannot tell
  what it tracks, whether the numbers are right, or what is safe to change.
  Silent accounting errors (a SUM skipping a cell, one inconsistent formula in a
  column) compound before anyone notices.
- **Product answer (auditor-first, AI optional):** import `.xlsx/.xls/.csv` →
  auto-insights (totals, structure, outliers) + a local rule-based auditor
  (`src/auditor/`, 24 rule files) flags possible formula issues in plain English →
  chat answers questions about *this* data and applies everyday edits
  ("bold the headers", "sort by amount", "add a row") with preview/undo.
  Excel/Sheets stay the editing home; smartsh!t is the second look.
- **Success:** user trusts the numbers, catches the error before it ships,
  understands the sheet without learning formula syntax.

## 2. How chat answers today (why capabilities are only one layer)

Stage order in `src/services/chatService.ts` (`buildStages`, first claim wins):

1. IntentClassifier (mode/intent; never mutates)
2. Navigation (`find rent`, `go to C5` — read-only select/scroll, any mode)
3. GoalRouter (`total` / `by_category` / `by_month` goals, preview-gated)
4. AgentParser — Tier-1 regex (`src/agent/parser.ts`, ~1073 lines): sort,
   multi-sort, filter, add/delete row, set cell, average/count/weighted formulas,
   layout, number formats, format-as-table, style recipes, professionalize
   makeover, export, find max/min, count, find & replace, rename, %-tweaks
5. TemplateResolver (gallery templates)
6. **SemanticCapabilityRouter — Tier 2** (MiniLM paraphrase fallback, Act/Chat only)
7. MacroPlanner (multi-clause → `execute_macro` preview)
8. DeterministicDispatcher (budget analysis, query engine, clean/report/compare,
   outlier follow-ups, data-awareness)
9. LLMGateway (server LLM, terminal)

`src/ai/capabilities/` contains only Tier-2 support: `clarifyChips.ts`
(invisible pick/skip/mode prefixes that round-trip clarification chips through
chat) and `resolveParams.ts` (capability → tool call, using sheet profile +
shared phrase parsers). **The catalog itself lives in `shared/capabilities.js`**
(15 entries before this audit: 10 tool, 1 goal, 4 router-inert recipes), scored
by MiniLM embeddings (`src/ai/nlp/capabilityEmbeddings.ts`, hash-guarded
precomputed bin + runtime bootstrap fallback).

## 3. Adequacy verdict

| User problem | Covered by | Tier-2 capability gap? |
|---|---|---|
| "Is this sheet wrong?" (silent formula errors) | Auditor panel/rules, import insights, audit context to LLM | No — and Tier-2 must not claim here (explain mode passes by design) |
| "What is this tracking / where am I overspending?" | SheetInsights, budget analysis, query engine, LLM + localAnalysis | No — deterministic/LLM layers own questions |
| "Find rent / where is the total?" | Navigation stage + `select_cells` | No — read-only, already any-mode |
| "Totals by category/month", sums | GoalRouter regex + `by_category` capability | **Partial — `by_month` had no capability (F2)** |
| Everyday edits in own words (bold, sort, filter, format, highlight) | Tier-1 regex owns exact phrasing; Tier-2 owns paraphrases Tier-1 misses | **Partial — catalog thin and param resolution had defects (F3, F4)** |
| Create budget/invoice/etc. | TemplateResolver + 119 gallery templates | No |
| Multi-step ("sort then bold then chart") | MacroPlanner | Correctly excluded from Tier-2 (compound guard) |

The folder itself (2 helpers + tests) is the right size for its job. The gaps were
in the **catalog it serves** and in **param resolution**, not missing files.
A barrel `index.ts` was considered and rejected: every consumer deep-imports
consistently today, so it would be churn with no user benefit.

---

## 4. Findings and changes

### ✅ DONE F1 — Stale precomputed capability vectors (only 8 of 15 capabilities in the local bin)

Verified by executing: `public/models/minilm/capability-vectors.bin` header hash
`2957951210` ≠ catalog hash, and it contained only 8 capabilities
(`bold_headers` … `totals_by_category` minus the 7 added since — `format_percent`,
`highlight_numbers`, the 4 recipes, `fit_columns`). Effect: hash guard rejects the
bin, every session pays runtime MiniLM bootstrap for all phrases (capabilities have
no IndexedDB cache, unlike intents). Correct but slow; Tier-2 unavailable until ready.
Note the bin is **gitignored** (`public/models/**`) and generated at deploy time by
`scripts/deploy.sh` — but that step was gated on `DEPLOY_SERVER`, so a
frontend-only deploy (`npm run deploy:frontend`) shipped the stale local bin.

- Regenerated: `npm run model:precompute` → 26740 bytes, 17 capabilities,
  header hash now equals `capabilityPhrasesHash()` (verified by reading the bin).
- `scripts/deploy.sh:247` — precompute now also runs on frontend deploys
  (non-fatal via `run_model_step`); log/comment updated to name both vector files.
  Reproducible any time with `npm run model:precompute`.

### ✅ DONE F2 — Missing `totals_by_month` goal capability

`GOAL_REGISTRY` (`src/ai/goals/registry.ts:21`) has 3 goals and
`claimGoal` in `semanticCapabilityRouter.ts` already had a `by_month` canonical
utterance branch — unreachable from Tier-2 because the catalog only exposed
`totals_by_category`. Paraphrases missing the GoalRouter regex fell to the LLM.

- Added `totals_by_month` (`shared/capabilities.js:291`, `goalId: 'by_month'`,
  `paramStrategy: 'goal_by_month'`) with imperative monthly-totals examples.
  Deliberately **no "trend" examples**: the executor buckets sums per month; it
  does not compute month-over-month change (BACKLOG §7 trend item stays open, F6).
- A `grand_total`/`total` capability was considered and **rejected**: GoalRouter +
  Tier-1 already own "sum/add up/total column" phrasing, and a "grand total"
  entry would collide in embedding space with the `add_totals_row` recipe
  ("add a grand total row") and steal it to the wrong tool.

### ✅ DONE F3 — New `highlight_threshold` capability (over/under an amount)

Core overspend ask ("flag anything over $500") had no Tier-2 path: catalog had
only contains/numbers/negatives highlights, while `format_cells` conditions
`gt/gte/lt/lte` already exist end-to-end (`shared/toolTypes.ts:11-20`,
`src/lib/formatCellsTool.ts:100,160-164`). No tool-registry change needed.

- Catalog entry `shared/capabilities.js:314` (`format_cells`, highlight/flag/mark
  examples — kept verb-distinct from `filter_rows` "show only over 500").
- Resolver `resolveParams.ts:255` (`threshold_highlight`): parses over/above/
  exceeds/gt, at-least/gte, under/below/lt, at-most/lte + threshold number
  (`$`, commas, decimals); honours a named colour; **clarifies instead of
  guessing when no number is present**. Inherits `format_cells` preview/auto-apply
  posture and question-framing deferral from the router unchanged.

### ✅ DONE F4 — Param-resolution defects (all reproduced by execution before fixing)

Probe evidence (pre-fix `resolveCapabilityParams` output):

1. **Alphabetical/date sorts silently sorted the amount column descending.**
   `arrange alphabetically` / `order by date` → `sort_sheet B desc`.
   Fix (`resolveParams.ts`, `explicitSortColumn`/`isTextOrDateSort`): a named
   column (header name or `column X`) wins; alphabetical/by-name/by-date with no
   named column clarifies with the column list; text/date sorts go ascending
   unless descending was asked. Amount heuristics unchanged otherwise.
2. **Named colours ignored.** `containing rent in red` → yellow fill;
   `highlight negatives in blue` → red (catalog `staticParams` spread last
   overrode the request). Fix: shared `highlightBg()` (colour word →
   `HIGHLIGHT_BG_HEX`, else previous default) in contains/negatives/threshold;
   negatives now spreads `staticParams` first. Defaults unchanged when no
   colour is named (covered by tests).
3. **Percent had no amount-column fallback** while currency did
   (`show these as percentages` → no range vs currency → `range:'B'`).
   Fix: `percent_selection` mirrors `currency_selection`.
4. **Goal capabilities resolved to a generic dead end.**
   `totals_by_category` via the resolver → *"I understood the request but cannot
   map it to a tool yet."* Goals are router-owned (`claimGoal` intercepts before
   resolution), so this was unreachable in production — but a direct call must
   say which goal it is. Fix: goal guard at the top of `resolveCapabilityParams`
   returns a clarification naming the `goalId`.
5. **Dead strategy removed:** `amount_column_desc` was in the type unions and a
   switch case but no capability used it (inferSortDirection already defaults
   desc). Removed from `shared/capabilities.js:16`, `shared/capabilities.d.ts`,
   and the switch.

Tests: 9 new cases in `src/ai/capabilities/__tests__/capabilities.test.ts`
(catalog entries, threshold gt/lt/gte/clarify, colour honoured ×2 + defaults,
percent fallback, explicit-column sort, alphabetical clarify).

### Verified-safe / deliberately unchanged

- **Recipe capabilities** (`professionalize_sheet`, `style_header`,
  `add_totals_row`, `table_polish`) are embedded/scored but router-inert
  (Tier-1 owns them). This is protective, not waste: excluding them from scoring
  would let the *next* tool claim a professionalize paraphrase. Tested
  (`semanticCapabilityRouter.test.ts:393`). Left as is.
- **`header_row_bold` hardcodes `A<row>:Z<row>`** — matches Tier-1
  (`parser.ts` bold-headers) and formatting empty cells past the data is
  harmless. Left for parity.
- **`clarifyChips.ts`** — no defect found. Pick/skip/mode prefixes, label
  stripping, and re-entry short-circuit verified against tests and
  `chatSlice`/`ChatPanel` consumers. Untouched.
- **No read-only/audit capabilities added to Tier-2.** Tier-2 passes
  explain/advise/help by design; find-max/count/summarize/audit are owned by
  Tier-1, the query engine, the deterministic dispatcher, the auditor panel,
  and the LLM. Adding them here would fight the mode-safety rules that
  `shared/firstSessionCorpus.ts` encodes ("a wrong deterministic guess is worse
  than deferring").

## 5. Open items (not done here — exact touchpoints if picked up)

- ⬜ **F6 Trend / month-over-month analysis.** `contextualSuggestions.ts:49`
  still offers "Show revenue trends over time"; `by_month` (F2) answers monthly
  totals, not MoM % change. `trendMinPoints` (`src/ai/config.ts`) is unused.
  Build MoM in the goal/deterministic layer or drop the chip (BACKLOG §7).
- ⬜ **F7 Highlight duplicates / empty cells / errors / the largest cell.**
  First-session corpus defers all of these. They need new `format_cells`
  condition operators end-to-end before any capability can exist:
  `shared/toolTypes.ts` (`FormatConditionOperator`) →
  `src/lib/formatCellsTool.ts` (`normalizeCondition` validOps +
  `cellMatchesCondition`, needs column-wise duplicate/max computation, not
  per-cell) → sandbox parity (`src/sandbox/api.ts`) → then a capability +
  `threshold_highlight`-style resolver strategy. Do not add a catalog entry
  before the executor supports it — it would resolve to a no-op or wrong tool.
- ⬜ **F8 Selection-aware Tier-2 params.** `resolveParams` does not read
  `context.selection` (percent/currency fall back to the amount column; the
  executor defaults to the selection only when no range is emitted). Pairs with
  ROADMAP 1.2 (selection-aware chat: formulas + size cap + ranking).
- ⬜ **F9 Server-side re-classification** (BACKLOG F10) is separate from this
  folder: server does not import the capability catalog at all and re-parses
  intent itself. Not a capabilities-folder defect.

## 6. Compatibility check (performed)

- `shared/toolRegistry.ts` untouched — `highlight_threshold` reuses existing
  `format_cells` + operators; server prompt/allowlist unaffected.
- `src/lib/applyPosture.ts` untouched — `format_cells` is already in
  `AUTO_APPLY_LOW_RISK_TOOLS`; mutations still preview under default posture,
  destructive/question rules in the router unchanged.
- `claimGoal` by_month branch pre-existed; F2 only makes it reachable.
- Catalog hash guard: any future example edit **must** be followed by
  `npm run model:precompute` (deploy now runs it on frontend deploys too, F1).
- `capabilityPhrasesHash` change is intentional (examples changed); the runtime
  guard rejects mismatched bins rather than serving stale vectors.

## 7. Verification

- Baseline (pre-fix): `vitest run src/ai/capabilities …semanticCapabilityRouter`
  → 39 passed; probe test reproduced all F4 defects (probe deleted after use).
- Post-fix: capabilities + semantic router → 48 passed; pipeline+goals+
  capabilities → 168 passed; **full client suite → 3586 passed (256 files)**;
  `tsc --noEmit` clean; `eslint` clean on touched files; `bash -n
  scripts/deploy.sh` OK; regenerated bin header hash == catalog hash.
- Files changed: `shared/capabilities.js`, `shared/capabilities.d.ts`,
  `src/ai/capabilities/resolveParams.ts`,
  `src/ai/capabilities/__tests__/capabilities.test.ts`, `scripts/deploy.sh`,
  this doc. (Vector bin regenerated locally; gitignored build artifact.)

---

## 8. Re-audit (same day) — related components: router, embeddings, chips, shared phrases

Scope widened to the components the folder depends on:
`semanticCapabilityRouter.ts`, `capabilityEmbeddings.ts`/`nlpEngine`,
`clarifyChips` consumers (`chatSlice` send path, `ChatPanel`,
`intentClassifier` mode-pick), the goals path, and
`shared/spreadsheetPhrases.ts`. F1–F4 above were not redone; baseline was
58 passed (capabilities + router + intentClassifier suites) at HEAD
`b756f7b`. All findings below were reproduced by execution first.

### ✅ DONE R1 — Filter resolution loop: bare predicates and the chip label never resolved

Probes: `Status is Paid` → clarification; `Show only Paid` (the
`filter_rows` chip label, `examples[0]`) → clarification; `Amount > 15` →
clarification. The clarification reply ("Status is Paid") re-enters Tier-2,
scores `filter_rows`, and `parseFilterPhrase` rejects it again for lacking a
filter verb — an infinite clarify loop. Fix (`resolveParams.ts`,
`filter_predicate`): (1) bare predicates are parsed by lending the shared
parser the verb (`filter where <bare>`), reusing its exact semantics;
(2) bare values (`show only Paid`) locate the unique column containing that
exact value (header row excluded, zero/multiple matches → clarify).
Sweep result after fix: **all 11 tool-capability chip labels
(`examples[0]`) resolve to a tool call** (probe-verified, then deleted).

### ✅ DONE R2 — `parseFilterPhrase` sliced word operators out of bare values

Found via R1's test: `show only Missing` parsed as column `M`, op `is`,
value `sing` — the lazy column capture had no word-boundary requirement
around word operators. Affects Tier-1 and server templates equally (shared
parser). Fix (`shared/spreadsheetPhrases.ts`): word operators require `\b`
on both sides; symbol operators (`>=`, `>`, `=`, …) unchanged and still
work without spaces (`Amount>100` tested). Regression tests in
`shared/spreadsheetPhrases.test.ts` + capabilities suite.

### ✅ DONE R3 — Tier-1 vs Tier-2 threshold highlights defaulted to different colours

Probe: `highlight amounts over 500` (Tier-1 parser) → yellow `#FFF9C4`;
`flag amounts over 500` (Tier-2 `highlight_threshold`, Tier-1 has no "flag"
verb) → soft red `#FEE2E2`. Same intent, colour decided by phrasing accident.
Fix (`src/agent/parser.ts` comparative-highlight branch): default is now
`HIGHLIGHT_BG_HEX.red`, matching Tier-2 threshold/negatives alert styling.
The contains/equals branches keep their yellow default (different intent);
pinned by `parser.gaps.test.ts`.

### Verified-safe this round (probed, no change)

- **Recipe chips in ambiguity clarifies are not dead ends in production.**
  Stage-level probe: a `professionalize_sheet` pick returns `null` from
  Tier-2 (`pass_safety`) — but the pick re-enters the *full* pipeline where
  AgentParser runs **before** Tier-2 (`chatService.buildStages`) and claims
  the label phrasing (`make this look professional` → makeover macro;
  `style the header row` / `add a totals row` / `polish this table` →
  style recipes). The earlier "dead-end" concern does not survive the
  stage-order evidence; removing recipes from scoring would be worse (F4
  verified-safe note stands).
- **Embedding normalization:** worker L2-normalizes (`nlp.worker.ts:132`);
  `cosineSimilarity` dot-product assumption in `capabilityEmbeddings` holds.
- **Ambiguous amount columns clarify** rather than guess (Budget+Actual,
  "put biggest first" → clarification with column list). Probe-verified.
- **Chip encoding round-trip** in `chatSlice.sendMessage` (skip → mode-pick →
  capability-pick, NL-only bubble) and `ChatPanel` label stripping: no
  defect found; prefixes survive `trim()` (U+200B is not JS whitespace).

### Still open (unchanged from §5, not redone)

- F6 trend/MoM, F7 duplicate/empty/error highlight operators, F8
  selection-aware Tier-2 params, F9 server re-classification. R1's bare-value
  scan is the first selection-adjacent param resolution (data-driven column
  lookup); a general selection-aware pass still belongs with ROADMAP 1.2.

### Verification (re-audit)

- capabilities + router + intentClassifier baseline 58 passed; post-fix
  capabilities/parser-gaps/spreadsheetPhrases/actTemplates 100 passed;
  **full client suite → 3621 passed**; `tsc --noEmit` clean; ESLint clean on
  touched files; chip-label sweep probe all-resolve (probe deleted).
- Files changed: `src/ai/capabilities/resolveParams.ts`,
  `src/ai/capabilities/__tests__/capabilities.test.ts`,
  `shared/spreadsheetPhrases.ts`, `shared/spreadsheetPhrases.test.ts`,
  `src/agent/parser.ts` (one-line colour default), `src/agent/parser.gaps.test.ts`,
  this doc (§8). No catalog/example changes → no vector regeneration needed.
