import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { SharedView } from '@/components/SharedView'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { AuthProvider, ClerkUserSync, AutoFixGateSync, SignInDialog } from '@/auth'
import { initServerAccess } from '@/lib/serverAccess'
import { setAnonAIFunctionNotifier } from '@/engine/aiFunctionDefinitions'
import { ANON_AI_FUNCTION_TOAST } from '@/auth/anonCopy'
import { useStore } from '@/store/useStore'
import { savePersistedState, savePersistedStateAsync } from '@/lib/persistence'
import { setSaveStatus } from '@/lib/saveStatus'
import { hydrateFromIdbIfNewer } from '@/store/hydrateFromIdb'
import { importSharedCopy } from '@/lib/importSharedCopy'
import { buildPersistenceSnapshot } from '@/lib/fileWorkbooks'
import { flushSave, isCloudConfigured } from '@/lib/cloudSync'
import { migrateLegacyStorageKeys } from '@/lib/storageKeys'
import { initErrorReporting } from '@/lib/errorReporting'
import { loadFunctionNames } from '@/lib/functionNames'
import { trackFunnel } from '@/lib/funnel'

// Arms the bounded 8 s `pending` auth timer (no-op in dev builds without a Clerk key).
initServerAccess()
setAnonAIFunctionNotifier(() => useStore.getState().showToast({ type: 'info', message: ANON_AI_FUNCTION_TOAST }))
// Initialize error reporting (no-op if VITE_SENTRY_DSN is not set)
initErrorReporting()
if (!window.location.pathname.startsWith('/shared/')) trackFunnel('app_open')

migrateLegacyStorageKeys()

// Warn once per failure episode — the snapshot save runs on every store change
// (debounced 400ms), so we must not toast on every keystroke while blocked.
let localSaveBlocked = false

/** Snapshot the live store into the persisted shape. */
function currentSnapshot() {
  const s = useStore.getState()
  return buildPersistenceSnapshot({
    workbook: s.workbook,
    workbookSlots: s.workbookSlots,
    files: s.files,
    activeFileId: s.activeFileId,
    messages: s.messages,
  })
}

/** Surface a persistence failure to the user once per episode. */
function warnSaveFailedOnce(reason: 'quota' | 'error') {
  if (localSaveBlocked) return
  localSaveBlocked = true
  const cloud = isCloudConfigured()
  useStore.getState().showToast({
    type: 'warning',
    message: reason === 'quota'
      ? `Local autosave paused — browser storage is full. ${cloud ? 'Your work is still cloud-saved. ' : ''}Export a workbook or remove old ones to free space.`
      : 'Local autosave failed — export your work to avoid losing it.',
  })
}

/**
 * Durable autosave: IndexedDB primary + localStorage mirror. IDB is
 * size-uncapped, so large workbooks that overflow localStorage still persist;
 * we only warn when BOTH layers fail.
 */
async function persistLocalSnapshot() {
  setSaveStatus('saving')
  const result = await savePersistedStateAsync(currentSnapshot())
  if (result.ok) {
    localSaveBlocked = false
    setSaveStatus('saved')
    return
  }
  setSaveStatus('failed')
  warnSaveFailedOnce(result.reason)
}

/**
 * Last-gasp save during page teardown. Uses the SYNCHRONOUS localStorage write:
 * an async IndexedDB transaction is not guaranteed to complete once the page is
 * being discarded, whereas localStorage.setItem is synchronous and reliable
 * here. The debounced path keeps IDB (the durable primary) up to date.
 */
function persistOnTeardown(hasPendingSave: boolean) {
  const snapshot = currentSnapshot()
  savePersistedState(snapshot)
  // localStorage fails on quota for large workbooks; start the IDB write too.
  // A hidden page usually lets it finish; on a hard close it's best effort.
  if (hasPendingSave) void savePersistedStateAsync(snapshot)
  if (isCloudConfigured()) {
    const s = useStore.getState()
    const cloudId = s.files.find((f) => f.id === s.activeFileId)?.cloudWorkbookId
    flushSave(cloudId, s.workbook)
  }
}

let saveTimer: ReturnType<typeof setTimeout> | null = null

useStore.subscribe(() => {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    saveTimer = null
    void persistLocalSnapshot()
  }, 400)
})

// Reconcile the sync localStorage seed with the durable IndexedDB primary: if
// IDB holds a newer snapshot (e.g. last session's localStorage mirror was
// quota-truncated on a large workbook), swap it in — but only if the user
// hasn't touched anything yet. Self-guarded; safe to fire-and-forget.
const hydrated = hydrateFromIdbIfNewer().catch(() => undefined)

// Flush on teardown. `pagehide` is the reliable modern unload signal (fires for
// bfcache navigations where `beforeunload` may not), and `visibilitychange` â†’
// hidden covers mobile tab-switch/app-background where the page can be killed
// without ever firing pagehide. Both funnel through the synchronous save.
function handleTeardown() {
  const hasPendingSave = saveTimer !== null
  if (saveTimer) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
  persistOnTeardown(hasPendingSave)
}

window.addEventListener('pagehide', handleTeardown)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') handleTeardown()
})

// Check if this is a shared workbook view (/shared/:token)
const sharedMatch = window.location.pathname.match(/^\/shared\/([a-f0-9-]+)$/i)

// A shared workbook the visitor chose to copy opens as its own file. It waits for the IndexedDB
// hydration above so the new file is added to the real saved state, not to a stale seed.
if (!sharedMatch) {
  void hydrated.then(() => importSharedCopy((wb, meta) => useStore.getState().importWorkbook(wb, meta)))
}
// The user's function-name table (SUMME for SUM in German) loads before the first render, so formulas
// never flash in English. English and unsupported languages resolve at once.
function renderApp() {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ErrorBoundary scope="SmartSht">
        {sharedMatch ? (
          <SharedView token={sharedMatch[1]} />
        ) : (
          <AuthProvider>
            <ClerkUserSync />
            <AutoFixGateSync />
            <App />
            <SignInDialog />
          </AuthProvider>
        )}
      </ErrorBoundary>
    </StrictMode>,
  )
}
void loadFunctionNames().catch(() => undefined).then(renderApp)
