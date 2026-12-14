# Services Audit — 2026-12-13

**Scope:** `src/services/` (single module, `chatService.ts` + tests) and its
related components (`conversationSummary`, pipeline stage wiring,
`responseBuilder` conversion, `chatSlice` caller contract) against the product
problems in `README.md:17-36` / `PRODUCT.md:11-27`.
**Method:** read the module and tests end to end; traced every consumer seam
(store deps, stage chain, sanitizer, scope/snapshot plumbing; most stage
internals were covered by the capabilities/agent audits); probed suspected
defects by executing `processChatMessage` before changing anything (probe
test, since deleted); baseline 43 tests green in-folder before edits.

Items marked ✅ DONE are complete in this change — do not redo them.
Items marked ⬜ OPEN are deliberately not done, with reasons and touchpoints.

---

## 1. Role of this folder

`chatService.processChatMessage` is the single orchestration seam between the
store (`chatSlice.sendMessage`, the only production caller) and the pipeline:

1. `@`-mention sheet switching (pre-pipeline input normalization)
2. History assembly: placeholder exclusion, past-action outcome lines
   (F15b), older-turn summarization (`conversationSummary`, threshold 8,
   recent 6 kept verbatim)
3. Scope capture (workbook/sheet/selection/revision binding for every action
   proposed this turn) and scope-checked prior-insights reuse (F15d)
4. Stage chain assembly: IntentClassifier always; Navigation/Goal/AgentParser/
   Template only for commands (`classifyRequestSafety` non-command gate drops
   them entirely, so negations/questions/hypotheticals cannot mutate);
   SemanticCapabilityRouter (skippable via chip), MacroPlanner,
   DeterministicDispatcher, LLMGateway terminal
5. Result conversion: model actions sanitized at the trust boundary
   (`shared/actionParams` — previews/scopes/signatures/`confirmGaps` stripped;
   the gap-confirm is re-added locally at Apply time in `chatSlice`),
   server refusals surfaced verbatim instead of local fallback, transient
   failures fall back locally in non-LLM-only modes, insights snapshot
   attached scope-bound for follow-up turns

Deletion of the previous `brain.ts processMessage` orchestration left this as
the only chat entry point; the 43-test suite guards the safety invariants
(non-commands never mutate, refusals survive, history never silently drops
turns, no params leak into LLM history, model metadata stripped).

## 2. Adequacy verdict

One focused module is the right shape; deps are injected narrowly enough to
test with a real engine. Two seams were fragile by position/regex assumptions
rather than by contract — both fixed below. No new files needed.

---

## 3. Findings and changes

### ✅ DONE S1 — @-mention sheet switching missed real mentions (and could false-fire on emails)

Probes (executed `processChatMessage` with sheets `Budget`, `My Budget`,
`Bob's Budget`):

- `explain @My Budget please` → **no switch** (capture ate trailing words:
  `"My Budget please"`)
- `explain @Bob's Budget please` → **no switch** (apostrophe not in the
  capture class, plus trailing words)
- `explain @My Budget.` → no switch recorded only because that sheet was
  already active in the probe; the capture itself was `"My Budget"` — fine
- `bob@Budget.com` → no switch only because `Budget` was the active sheet;
  with another sheet active the old code would have switched on an email

Fix (`chatService.ts:224-261`): resolve mentions against the actual sheet
names — case-insensitive exact `@<name>` match, earliest occurrence wins
(longest name breaks ties at the same index), with token boundaries: the
char before `@` must not be a word char (kills `bob@…`), and the char after
the name must not continue a word or a dotted domain (`Budget.com` rejected,
sentence-final `Budget.` accepted). Tests cover multi-word, punctuation,
sentence-end, and both email shapes.

### ✅ DONE S2 — History placeholder exclusion was blind position (`slice(0, -2)`)

Probe: with no placeholders appended (any caller other than the store's
current append-pair), `slice(0, -2)` dropped the last two *real* messages —
history passed to the model was `["FIRST_MARKER"]` from a 3-message
conversation. The store contract (user echo + streaming placeholder) holds
today, but nothing in the deps interface stated it.

Fix (`chatService.ts:283-300`): exclusion by identity — find the streaming
placeholder by `streamingMsgId`, drop the user echo immediately before it
(content-matched); with no placeholder present, drop only a trailing user
echo of this exact input, if any. Existing seeded-placeholder tests pass
unchanged; new tests pin both shapes.

### Verified-safe / deliberately unchanged

- **Non-command gate composition:** `buildStages` drops mutating stages for
  non-commands *and* each retained stage re-checks mode/safety (parser has
  its own non-command + question vetoes). Defence in depth verified by the
  existing suite (negated/explanatory/hypothetical/quoted inputs reach the
  LLM, never mutate).
- **Sanitizer vs `confirmGaps`:** stripping the model's `confirmGaps` is
  correct — `chatSlice.applyAction` re-adds it locally after the user has
  reviewed the preview (`chatSlice.ts:612-617`). No conflict.
- **Insights snapshot scope:** scope is captured once pre-pipeline (after the
  @-mention switch, so it binds to the switched sheet); snapshot insights are
  recomputed post-turn but carry the pre-turn revision — a mutation moves the
  revision, so the next turn safely drops the snapshot rather than reusing
  post-change numbers under a pre-change scope. Conservative and correct.
- **Server-refusal precedence + transient fallback:** refusal check runs
  before the local-fallback branch, both pinned by tests. Unchanged.
- **`appendActionOutcomes`:** tool+status+short-id only, no params/prose —
  verified no `SUM`/secret leakage in history (existing tests).

## 4. Open items

- ⬜ **S3 Per-turn insights recomputation (perf).** `stageResultToChatMessage`
  calls `buildSpreadsheetContext` on every LLM/deterministic turn to attach
  the snapshot (`chatService.ts`, conversion context), on top of the contexts
  stages already built this turn. On maximal sheets (50k-formula cap) that is
  redundant O(cells) work per message. Proper fix: thread the pipeline's
  already-computed insights through `StageResult.metadata` instead of
  recomputing. Cross-cutting (stages + conversion), not done blind.
- ⬜ **S4 Dead `buildOptimizedHistory`** (`src/ai/conversationSummary.ts:78`):
  no production or test consumers (client grew `summarizeOlderMessages`
  instead; server has its own history cap in `server/src/index.ts:571` using
  the same shared config values, which stay). Deletion candidate alongside
  the other documented dead code (BACKLOG §8) — needs an owner yes because
  it is an exported API of a related module, not changed here.
- ⬜ **S5 Multi-mention switching:** only the earliest `@Sheet` mention
  switches (by design — one active sheet per turn). Comparing two sheets via
  mentions in one message still needs the compare path/LLM; documented
  behaviour, not a defect.

## 5. Compatibility check (performed)

- `ChatServiceDeps` surface unchanged; `chatSlice` (only caller) untouched.
  Stage chain, scope binding, and snapshot shapes unchanged.
- Mention fix only widens previously-missed matches and rejects email-shaped
  false positives; a mention that switched before (`@Budget` at start/end)
  still switches.
- Placeholder fix is behaviour-identical under the store's current
  append-pair contract (existing seeded tests green) and strictly safer for
  any other caller shape.
- `findLastIndex` was avoided (project TS lib predates ES2023) in favour of a
  reverse scan — `tsc --noEmit` clean.

## 6. Verification

- Baseline: `vitest run src/services` → 43 passed.
- Post-fix: services → **49 passed** (6 new: 4 mention, 2 placeholder);
  **full client suite → 3627 passed (257 files)**; `tsc --noEmit` clean;
  ESLint clean on `src/services`.
- Files changed: `src/services/chatService.ts`, `src/services/chatService.test.ts`,
  this doc.
