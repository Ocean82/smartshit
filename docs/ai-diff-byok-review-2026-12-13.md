# AI Diff Preview & BYOK Review — 2026-12-13

**Scope:** the AI proposal → preview → Apply path (`src/lib/previewBuilders.ts`,
`src/store/slices/chatSlice.ts`, `src/store/aiExecution.ts`, the server parse
boundary) and the bring-your-own-key router (`src/lib/userApiKey.ts`,
`src/components/ApiKeySettings.tsx`, `src/auth/useUsage.ts`,
`src/engine/aiFunctionDefinitions.ts`, `server/src/index.ts`,
`server/src/routes/aiFunction.ts`).
**Method:** reproduced each defect with probes (unit + store-level + zod/body
probes) before changing anything; every fix below is backed by one of those
reproductions. Baseline at HEAD `ec314c5`: full unit suite green.

Questions asked of this slice:
1. Are model-authored cell changes validated against the **active sheet state**
   before a diff is rendered?
2. Are undo/redo states preserved **cleanly** when Apply fails?
3. Do API keys ever leak into **client logs or cloud backups**?

Items marked ✅ DONE are complete in this change — do not redo them.
Items marked ⬜ OPEN are deliberately not done, with reasons and touchpoints.

---

## 1. What this slice is

`applyAction` binds a proposal to a scope snapshot, runs the tool, and (for
high-impact tools) refuses to run without a locally built preview. Previews are
produced by `buildActionPreview`, which derives every change from the **current**
sheet — never from `params.previewChanges` (the one exception is
`clean_sheet_data`, whose deterministic skill attaches its own rows). BYOK keys
live in `localStorage`, are sent in the request body, and are forwarded to the
user's provider by the server.

## 2. Findings and changes

### ✅ DONE P1 — `execute_macro` could smuggle a script (or a nested macro) behind a partial preview

Evidence: a model-authored `execute_macro` whose steps included
`execute_script` passed the parse allowlist; `previewExecuteMacro` showed only
the format steps while Apply ran the script's writes. `execute_macro` is a
*container*: its steps are themselves tool calls, and it is generated locally by
the macro planner / makeover.

Fix (defence in depth):
- `shared/toolRegistry.ts`: new `MODEL_UNSAFE_CONTAINER_TOOLS =
  ['execute_macro']`; `PARSE_ACTION_TOOL_NAMES` filters it out (it stays in
  `ACTION_TOOL_NAMES`, so locally generated macros still Apply).
- `src/ai/pipeline/stages/macroPlanner.ts`: a compound message where any clause
  parses to `execute_script`/`execute_macro` now returns `null` and defers to
  the normal path (scripts get their collect-only review; approved UX tradeoff:
  such compound requests no longer become one Apply group).
- `src/store/aiExecution.ts` (`executeMacroAction`): refuses any macro carrying
  a script/nested-macro step, even if it reached the executor some other way.
- `shared/actionParams.ts`: `sanitizeActionParams` now recurses into `steps`, so
  `preview`/`confirmGaps`/`approval` cannot be hidden inside a nested step.

### ✅ DONE P2 — mixed and data-only macros previewed fewer cells than Apply wrote

Evidence: a macro `[format A1, modify B1:B2, set B2=110]` previewed only
`A1,B1`, yet Apply wrote `B2` 100→110; a data-only macro produced
`preview: undefined` while Apply wrote `D4/D5`.

Fix (`previewBuilders.ts`): `previewExecuteMacro` now delegates every
non-format/layout step to the same per-tool `buildActionPreview` the standalone
proposal uses, dedupes by cell across overlapping ranges, skips
script/nested-macro steps, and — for a step it still cannot preview
(`set_cell`, `filter`, `insert_row`, …) — emits a value-preserving anchor at the
step's target cell (`params.cell`/`range`/`column`, else the first populated
cell) so the macro always has a non-empty diff and can never Apply unseen.
Cap at 200 cells with one summary row.

### ✅ DONE P3 — `byok: null` failed the server schema (400) on every AI-function call

Evidence: zod probe — the server's `byok` is `.optional()`, so `undefined`
passes and `null` fails. `callAIFunctionDirect` always sent `{ byok }`, sending
`null` for non-BYOK users; the 400 silently forced every call onto the local
fallback.

Fix (`src/engine/aiFunctionDefinitions.ts`): spread the field only when a
payload exists — `...(byok ? { byok } : {})`.

### ✅ DONE P4 — an unusable saved BYOK config broke requests and falsely bypassed limits

Evidence: `custom` provider with an empty `baseUrl` produced a payload that the
server's `byokBaseUrlSchema` `.url()`/HTTPS check rejects (400, no provider
fallback); `loadUserApiKey()` accepted any provider string, so
`PROVIDER_DEFAULTS[provider]` was `undefined`; the usage hook treated *any*
stored key as "unlimited" even when the request path would never send it.

Fix:
- `src/lib/userApiKey.ts`: `isKnownProvider` + `isHttpsUrl`;
  `loadUserApiKey` rejects unknown providers; new exported
  `getByokConfigError(config)` mirrors the server contract (key, provider,
  model, HTTPS URL), and `getByokPayload` returns `null` when it fails.
- `src/components/ApiKeySettings.tsx`: live validation hint and a disabled Save
  for invalid configs — never persists a key the request path would drop.
- `src/auth/useUsage.ts`: `hasByok = Boolean(getByokPayload())`, i.e. only a
  usable key bypasses the free limit.

### ✅ DONE P5 — `modify_column` preview claimed cells the executor skips

Evidence: preview listed `B3=400` (formula) and `B5=1998` (summary row) while
`handleModifyColumn` skips both, and percent cells were parsed as `12` instead
of `0.12`.

Fix (`previewModifyColumn`): iterate the column's cell keys exactly like the
executor, skip formula cells and `findSummaryRowIndexes`, read values with
`parseNumericDisplay`, and reject unknown operations / non-finite factors /
divide-by-zero (all of which the executor refuses).

### ✅ DONE P6 — a failed Apply left a phantom undo entry, cleared redo, and duplicated its label

Evidence: a failing `apply_formula` left `undoStack: 1` (an entry that reverts
nothing), `redoStack: 0` (the previous redo history destroyed by
`pushHistory`), and label `AI Action: Run (about 1 changes) (~1 changes)`.

Fix (`src/store/slices/chatSlice.ts`): capture the pushed entry id and the
pre-clear redo stack; on failure (executor error, thrown error, or a Reject
that lands mid-flight) remove that entry and restore the redo stack only if it
is still empty (an Undo during the in-flight Apply owns newer history). Strip
an existing `(about N changes)` suffix before appending `(~N changes)`.

### ✅ DONE P7 — provider error text echoed keys back to the client

Evidence: provider/SDK errors can quote a masked key or a `key=` URL. The
`/api/chat` catch handlers put `err.message` into the response `message`
(persisted in chat history and re-sent as context), and both chat and
`/api/ai-function` logged it verbatim.

Fix: wrap the client-facing echoes and the provider failure logs with
`redactSecrets` from `server/src/errorReporting.ts` (already covered by
`errorReporting.test.ts`; route test added).

### ✅ DONE P8 — a huge `set_range` preview allocated one change per cell

Evidence: a 5000-row fill produced 5000 `CellChange` objects for the overlay.
Now capped at 200 with a synthetic `…` summary row
(`Preview limited to 200 of N cells`); it never collides with a real cell id.

## 3. Deliberately not done

- ⬜ **BYOK key in APM request parameters.** The key travels in the POST body
  (low risk, TLS). New Relic excludes auth headers but not
  `request.parameters.*`, so an APM trace can capture the key. A proper fix
  moves BYOK to a header/`X-` field or adds an NR attribute exclusion — an
  infra decision, not a code-only patch here.
- ⬜ **Macro value-step previews stay value-preserving.** `set_cell`/
  `set_formula` have no standalone `buildActionPreview` builder, so inside a
  macro they surface a value-preserving anchor + the step description rather
  than the exact new value. Add builders if such macros become common.
- ⬜ **Redaction is signature-based.** `SECRET_PATTERN` covers `sk-`, `gsk-`,
  `Bearer`, and `?key=`/`?api_key=`/`?token=` shapes. A custom provider with an
  arbitrary token format could still be echoed in an error string.
- ⬜ **`buildOptimizedHistory` dead code** (noted in earlier audits) is
  untouched here; it belongs to the dead `brain.ts` cluster decision.
- ⬜ **Provider error echo in the streamed SSE path after headers are sent.**
  The pre-stream catch handlers are redacted; a mid-stream provider error cannot
  rewrite already-sent chunks (the stream completes with a fallback message).

## 4. Verification

- New/updated tests: `shared/toolRegistry.test.ts` (macro dropped at parse),
  `shared/actionParams.test.ts` (nested step sanitisation),
  `src/lib/userApiKey.test.ts` (new), `src/lib/previewBuilders.test.ts`
  (cap, executor parity, macro value steps),
  `src/engine/aiFunctionDefinitions.test.ts` (body omits/includes `byok`),
  `src/ai/pipeline/__tests__/macroPlanner.test.ts` (script/nested pass-through),
  `src/store/__tests__/failedApplyHistory.integration.test.ts` (new),
  `src/store/__tests__/executeMacroScope.integration.test.ts` (executor guard),
  `server/src/routes/aiFunction.test.ts` (failure log redaction).
- Full client unit suite: **3668 passed** (260 files); server suite:
  **795 passed** (57 files); `npm run test:e2e`: **54 passed**;
  `tsc --noEmit` clean in the root **and** in `server/`; ESLint clean on all
  touched files.
