# Components Audit — 2026-12-13

**Scope:** `src/components/` (~75 files, 18.5k lines) against the product
problems in `README.md:17-36` / `PRODUCT.md` (legibility, trust, keyboard/SR
accessibility beyond WCAG AA: aria-live AI announcements, keyboard-operable
actions, explorable explanations).
**Method:** three parallel explore subagents by area (grid core / chat+panels /
chrome+dialogs), then every candidate re-verified by reading the code myself
and, where behaviour was in question, by executing probes/e2e before fixing.
Baseline: 24 component unit tests + 52 e2e green at HEAD `847b5d1`
(services audit changes were already in the working tree, uncommitted).

Items marked ✅ DONE are complete in this change — do not redo them.
Items marked ⬜ OPEN are deliberately not done, with reasons and touchpoints.

---

## 1. Role of this folder

The entire interactive surface: virtualized grid + editing/selection
(`SpreadsheetGrid`, `grid/*`), chat + dock panels (auditor/insights/inspector),
toolbar/menus/status chrome, ~15 dialogs, and overlays (import insights,
welcome, audit entry). Unit coverage is thin by design (24 tests, mostly pure
logic); real behaviour is guarded by the 52-test Playwright suite in `e2e/`.

## 2. Findings and changes

### ✅ DONE C1 — Arrow navigation escaped the rendered grid; Ctrl+Home/End didn't scroll

`SelectionManager` ArrowDown/Right (+Shift variants) incremented rows/cols
with no clamp: on a fresh sheet, 110×↓ selected A111, which is never rendered
(virtual window is capped) — the active cell was lost off-grid while the live
region announced it. Ctrl+End/Home set selection without scrolling to it.
Fix (`grid/SelectionManager.tsx`): clamp in `navigate` to
`TOTAL_ROWS/TOTAL_COLS` (the same bounds Ctrl+A uses), and
`scrollCellIntoView` for Ctrl+Home/End. New e2e: 105×↓ lands on visible A100.
Also: Delete/Backspace now includes Ctrl+click additional ranges (they render
selected and accept formatting, but Delete used to leave them behind).

### ✅ DONE C2 — Column filter popover silently erased condition filters

Opening the checklist popover for a column filtered by condition (FilterDialog:
`equals apple`) preselected *everything*, and Apply with no changes deleted
the condition filter (`allSelected → setFilters(others)`). Fix
(`grid/ColumnFilterPopover.tsx` + `lib/rowFilter.cellPassesFilter` export):
condition filters preselect only values passing the condition (shared
evaluator, no duplicated semantics), and Apply with an untouched checklist
preserves the condition filter verbatim — a values-list snapshot would stop
tracking new data. Touched checklists still convert explicitly.

### ✅ DONE C3 — Focus dropped to `<body>` when popovers/NameBox closed

- `FormulaBar` NameBox: Enter/Esc unmounted the focused input with no focus
  hand-off. Now Enter-valid and Esc return focus to the grid (blur-driven
  submits deliberately don't steal focus).
- `ColumnFilterPopover`: Apply/Clear/Sort now restore focus to the trigger.
- `AnchoredPanel` (shared): Escape `stopImmediatePropagation` (so outer
  layers like DockPanel don't also close) + focus restoration to trigger/
  pre-open element on close when focus was inside or at body. Transition-
  keyed, not cleanup-keyed (parent `onClose` identities change every render).
- `DockPanel`: Escape ignored while an editable (chat feedback textarea,
  inputs) owns it; close restores focus to the opener (rail button).
- `ContextMenu`: focuses the first action on open (non-note mode) with
  ArrowUp/Down/Home/End roving — Shift+F10 previously left focus on the grid
  while arrows moved the cell selection behind the open menu.

### ✅ DONE C4 — Viewport went stale after window resize (no scroll event)

`GridViewport` only synced size on scroll + mount, so enlarging the window or
dragging a panel left a blank region until the next scroll. Added a window
`resize` listener feeding the same handler (cleanup included).

### ✅ DONE C5 — Rename inputs were hijacked by their parent rows' shortcuts

SheetTabs: tab-level `onKeyDown` received bubbled events from the rename
input — Space triggered tab activation (`preventDefault`, so sheet names
with spaces were untypable) and arrows switched sheets instead of moving
the caret. FileExplorer: Space in a rename toggled/opened the row, Enter
committed *and* opened, Esc closed the whole drawer. Fixes: rename inputs
`stopPropagation` (both), FileExplorer gets a real cancel-rename (Esc), and
the FileExplorer row handler ignores keydowns originating from nested
buttons/inputs (double-activation). New e2e: rename to `My Sheet 2026`.

### ✅ DONE C6 — Components defined inside render (remount/focus loss)

`FormatPanel.Section` and `PivotDialog.FieldPill/DropZone` were redeclared
every render: new identity → subtree remount on each store update → toggled
buttons lost focus; in Pivot, `setDragItem` remounted drop zones mid-drag.
Hoisted to module level with explicit props (`collapsed/onToggle`,
`onRemove`, `dragActive/onDrop/onRemoveField`); `ZONE_COLORS` moved out too.

### ✅ DONE C7 — Batch dialogs applied changes with no undo history

Pivot generate (new sheet + writes), Validation apply/clear (loops incl.
checkbox value init), and ConditionalFormat colorScale/iconSet loops mutated
without `pushHistory` — Ctrl+Z afterwards undid an *unrelated* earlier edit
and the batch itself was irreversible. Each now pushes one history entry
before its batch (`PivotDialog`, `ValidationDialog`,
`ConditionalFormatDialog`; the CF highlight path already pushed via its
store action — verified).

### ✅ DONE C8 — Global image handlers stole keystrokes from text fields

`ImageOverlay` document-level Delete/Backspace deleted the selected image
while the user was backspacing in chat/dialogs, and document paste routed
chat pastes into the sheet. Both handlers now ignore events whose target is
an input/textarea/select/contentEditable (the existing `editingCell` guard
stays for the grid editor itself, which is also an input).

### ✅ DONE C9 — Stuck spinners (early returns skipping `setLoading(false)`)

`TemplateGallery` PublishDialog (no auth header → eternal spinner + disabled
button) and `ShareDialog.fetchShares` (signed-out cloud file → eternal
"Loading shares…") now reset in `finally`. Also: PublishDialog gained
`role="dialog"`/`aria-modal`/`aria-labelledby` (new title id), and the
dangling `aria-labelledby` in `ShareDialog`/`WorkbookPicker` now point at
real heading ids.

### ✅ DONE C10 — Chat: skill-chip draft destruction, ref-in-render live region, fabricated progress

- Skill chips: `handleSkillClick` lacked the `isAiProcessing` guard the
  suggestion path has — clicking a skill mid-stream overwrote the user's
  draft and the store silently discarded the send. Guard added.
- `LiveStreamRegion` wrote refs during render (broken under StrictMode
  double-render; completion never announced because it unmounted with
  `streaming`). Rebuilt: streamed text is announced by `aria-live` on the
  streaming bubble itself (ChatBubble `isStreaming`), and the separate
  region announces only "Response complete." on transition — no duplicated
  message text in the DOM. (First attempt echoed the full body; the e2e
  caught strict-mode duplicate-text — that's why it's completion-only now.)
- `WaitingIndicator` fabricated ✓ Context/✓ Auditor stage checkmarks from
  elapsed-time thresholds, and its live label re-announced every second.
  Steps removed; SR gets one static "Working on your request" status, the
  ticking label is visual-only (`aria-hidden`).

### ✅ DONE C11 — Chat markdown fetched remote images; blocked links were empty new-tab links

Assistant markdown `![x](https://…)` rendered a real `<img>` — a zero-click
fetch to an attacker-chosen URL (quoted sheet text included). Remote images
now render as an alt-text chip with no request; local/data images load
`loading="lazy"` + `referrerPolicy="no-referrer"`. Links whose href was
neutralised to `''` degrade to plain text instead of `target=_blank` reloads.
(Verified not-XSS either way: raw HTML stays escaped.)

### ✅ DONE C12 — Import overlay: one dismiss disabled it forever; previous file's findings flashed

`handleDismiss` set a flag whose only reset sat behind an early return when
that same flag was set — after one manual dismiss (incl. "Open Auditor") the
overlay never appeared again that session. The import handler now always
re-arms (flag removed entirely), and displayed findings are scoped to the
current sheet (`sheetId` match, as AuditPanelContent does) so the previous
workbook's criticals don't render during the ~500ms before the new audit.

### ✅ DONE C13 — Smaller correctness/a11y fixes (each verified in code)

- `ChartDialog`: `String.fromCharCode(65+col)` produced `[`/`\`… for AA+
  columns (unparseable ranges) → `colToLetter` (both sites).
- `useChartCardDrag`: external position changes (undo) were ignored
  (deps omitted `position.x/y`) — the card stayed where dragged after undo.
  External moves now sync; own drag-end writes register first to avoid snap-back.
- `FindReplaceDialog`: Shift+Enter advertised as Previous actually advanced
  (handler checked only `Enter`) → goes to previous; match status is
  `role="status"`; Prev/Next buttons labelled.
- `CommandPalette`: Escape only worked from the search input (trap had no
  `onEscape`) → trap-level Escape, `aria-modal`, labelled close,
  combobox/listbox/option semantics with `aria-activedescendant`.
- `MenuBar`: Alt+letter no longer fires while typing in text fields;
  menu arrow/Home/End navigation skips disabled items (focus() on a disabled
  button is a no-op that used to strand navigation).
- `ReadOnlyGrid`: rendered the full bounding rectangle (one cell at A20000 →
  20k DOM rows in a *shared link*), ignored hidden rows/cols. Now caps at
  500 rows/100 cols with a truncation note, skips hidden via the same
  `buildVisible*Indices` the editor uses, keeps real row numbers. New
  SSR render tests (far-corner cap, hidden skip).
- Pressed state exposed: `Toolbar.ToolButton` (`aria-label`+`aria-pressed`),
  `MobileToolbar` (`aria-pressed`), FormatPanel style/align/wrap toggles
  (labels + pressed), StatusBar zoom buttons labelled. `PanelRail` auditor
  badge count is now in the button's accessible name.
- `MessageToolbar`: thumbs expose `aria-pressed`; closing the feedback form
  returns focus to the thumbs-down trigger; Copy catches clipboard rejection
  and shows a transient check.
- `AuditPanelContent`: severity filter resets on sheet switch (zero-count
  tabs unmount, including the active one — the list could empty with its own
  control gone).
- `SpreadsheetGrid.PendingActionBar`: `role="status"` (staged AI actions now
  announced, per PRODUCT.md) — Apply/Reject were already native buttons.

## 3. Open items (not done here)

- ⬜ **Autofill keyboard path.** `FillHandle` is pointer-only
  (`role="button"`, no tabindex/keys); no Ctrl+D/Ctrl+R fill commands and no
  Escape-cancel for fill drags (relocate has one). Excel-parity feature:
  reuse the drag fill algorithm (`fillCellAt`) behind Ctrl+D/Right.
- ⬜ **Column/row resize keyboard support.** Resize handles are pointer-only
  divs (row separator lacks tabindex/valuenow); no numeric width/height UI
  exists elsewhere. Needs handle focus + arrow-key steppers wired to the
  existing width/height store actions.
- ⬜ **Autocomplete option semantics.** Highlight is visual-only (no
  listbox/option/`aria-activedescendant` on either editor); popup position
  recomputes on keystroke only, so wheel-scroll mid-edit detaches it.
- ⬜ **Hover-only cell explanations.** Pending-change old→new tooltip,
  validation errors, and note text on grid cells are hover/title-only on
  non-focusable divs. Fixing properly needs an SR alternative design
  (inspector/notes surfaces exist) — cells are deliberately not individually
  tabbable (roving selection), so this is a design decision, not a patch.
- ⬜ **DockPanel initial focus.** Close now restores focus, but opening via
  the rail doesn't move focus into the panel (Tab-forward from the rail
  skips it — DOM order). Mobile panels are overlays without a focus trap.
- ⬜ **Chart negatives.** Line/area/scatter/bar renderers use `Math.abs` —
  negative values mirror to positive heights. Needs axis-domain work in
  `ChartRenderer` (separate change, visual verification).
- ⬜ **CF dialog rule replacement.** colorScale/iconSet apply overwrites
  `conditionalRules: [rule]`, discarding existing rules on the column. The
  pushHistory half is fixed (C7); append-vs-replace semantics need a product
  decision.
- ⬜ **PublishDialog focus trap.** Semantics/labels/dismiss-spinner fixed
  (C9); it still isn't inside the gallery's trap container, so Tab can leak
  behind it. Needs trap integration with the parent gallery dialog.
- ⬜ **Dead non-embedded ChatPanel path** (mobile wrapper, ChatHeader, its
  own copy of clear-chat with an uncleared 3s confirm timer). Only
  `<ChatPanel embedded/>` is mounted. Removal/split is BACKLOG §8 territory
  (same decision as the `SpreadsheetGrid` split, also deferred there).

## 4. Verification

- Baseline at HEAD: 24 component unit tests, 52 e2e green.
- Post-fix: components+lib unit → 40 passed (new: ReadOnlyGrid cap/hidden
  render tests, `cellPassesFilter`); **full unit suite → 3630 passed**;
  **full e2e → 54 passed** (2 new: arrow clamp, sheet-rename-with-space);
  `tsc --noEmit` clean; ESLint clean on `src/components` + touched lib.
- One e2e failure during development (strict-mode duplicate text from the
  first live-region design) drove the C10 redesign — final shape passes.
- Files changed: 33 component files + `e2e/keyboard-and-status.spec.ts`,
  `src/lib/rowFilter.ts` (+test), new `src/components/ReadOnlyGrid.test.ts`,
  this doc. (The uncommitted services-audit changes from the previous round
  are separate and untouched here.)
