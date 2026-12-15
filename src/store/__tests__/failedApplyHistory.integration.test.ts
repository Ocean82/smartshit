/**
 * Integration test: a failed Apply leaves no phantom undo entry and does not
 * destroy the redo stack.
 *
 * Reproduced defect: `applyAction` calls `pushHistory()` (which snapshots before
 * the mutation and clears redo) even when the action then fails. The result was
 * an undo entry that reverts nothing under a label claiming "about 1 changes",
 * and a redo stack that was silently emptied.
 */

import { beforeEach, describe, expect, it } from 'vitest'
import { useStore } from '../useStore'
import { createEmptyWorkbook } from '@/engine/spreadsheet'
import { captureActionScope } from '@/lib/actionScope'
import { v4 as uuid } from 'uuid'

function resetStore() {
  const wb = createEmptyWorkbook('Failed Apply History Test')
  useStore.getState().engine.loadWorkbook(wb)
  useStore.setState({
    workbook: wb,
    activeSheetId: wb.sheets[0].id,
    selection: null,
    messages: [],
    undoStack: [],
    redoStack: [],
    chatInput: '',
    isAiProcessing: false,
    toasts: [],
    applyPosture: 'preview',
  })
}

function injectAction(
  tool: string,
  params: Record<string, unknown>,
  options: { description?: string; previewChanges?: number } = {},
) {
  const state = useStore.getState()
  const scope = captureActionScope({
    workbook: state.workbook,
    activeSheetId: state.activeSheetId,
    selection: state.selection,
    workbookRevision: state.workbookRevision,
  })
  const previewChanges = Array.from({ length: options.previewChanges ?? 0 }, (_, i) => ({
    cell: `B${i + 1}`,
    oldValue: 1,
    newValue: 2,
  }))
  const action = {
    id: uuid(),
    tool,
    params,
    description: options.description ?? `Apply ${tool}`,
    status: 'pending' as const,
    scope,
    preview: previewChanges.length ? { changes: previewChanges } : undefined,
  }
  useStore.setState((s) => ({
    messages: [
      ...s.messages,
      {
        id: uuid(),
        role: 'assistant' as const,
        content: 'Proposed change.',
        timestamp: Date.now(),
        actions: [action],
      },
    ],
  }))
  return action.id
}

function storedAction(actionId: string) {
  return useStore.getState().messages
    .flatMap((message) => message.actions ?? [])
    .find((candidate) => candidate.id === actionId)
}

describe('failed Apply — history hygiene', () => {
  beforeEach(() => resetStore())

  /** Make one undoable edit (setCellValue alone does not push history). */
  async function seedUndoableEdit() {
    useStore.getState().pushHistory('seed')
    useStore.getState().setCellValue('A2', 1)
    // Let pushHistory's microtask finalize the diff.
    await Promise.resolve()
  }

  it('removes the history entry it pushed and restores the cleared redo stack', async () => {
    await seedUndoableEdit()
    expect(useStore.getState().undoStack.length).toBe(1)

    // Build a redo entry, then start from a clean undo stack.
    useStore.getState().undo()
    expect(useStore.getState().undoStack.length).toBe(0)
    expect(useStore.getState().redoStack.length).toBe(1)

    // divide by zero fails inside the executor, after history was pushed.
    const actionId = injectAction(
      'modify_column',
      { column: 'A', operation: 'divide', factor: 0 },
      { previewChanges: 1 },
    )
    useStore.getState().applyAction(actionId)

    expect(storedAction(actionId)?.status).toBe('failed')
    expect(useStore.getState().undoStack).toHaveLength(0)
    expect(useStore.getState().redoStack).toHaveLength(1)
  })

  it('does not leave a phantom entry when there was no redo history either', async () => {
    await seedUndoableEdit()
    const undoBefore = useStore.getState().undoStack.length

    const actionId = injectAction(
      'modify_column',
      { column: 'A', operation: 'divide', factor: 0 },
      { previewChanges: 1 },
    )
    useStore.getState().applyAction(actionId)

    expect(storedAction(actionId)?.status).toBe('failed')
    expect(useStore.getState().undoStack).toHaveLength(undoBefore)
    expect(useStore.getState().redoStack).toHaveLength(0)
  })

  it('does not duplicate the "(about N changes)" suffix in the history label', () => {
    useStore.getState().setCellValue('A2', 10)

    const actionId = injectAction(
      'modify_column',
      { column: 'A', operation: 'multiply', factor: 1 },
      { description: 'Run (about 1 changes)', previewChanges: 2 },
    )
    useStore.getState().applyAction(actionId)

    expect(storedAction(actionId)?.status).toBe('applied')
    const top = useStore.getState().undoStack.at(-1)
    expect(top?.description).toBe('AI Action: Run (~2 changes)')
  })
})
