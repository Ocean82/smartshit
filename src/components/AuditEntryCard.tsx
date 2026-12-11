import { useEffect, useRef, useState } from 'react'
import { ShieldCheck, FileSpreadsheet, X } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { workbookHasContent } from '@/lib/workbookGuard'
import { useFocusTrap } from '@/hooks/useFocusTrap'
import { useWorkbookFileImport } from '@/hooks/useWorkbookFileImport'
import { openAuditSample } from '@/lib/openAuditSample'

/**
 * First screen for the "Choose a file to check" entry (`?audit=1`). One job:
 * pick a file. Once a file is open the workbook has content and the card goes
 * away on its own, and the import flow opens the Auditor. Visitors who want the
 * editor instead can close it.
 */
export function AuditEntryCard() {
  const hasContent = useStore((s) => workbookHasContent(s.workbook))
  const [closed, setClosed] = useState(false)
  const { requestImport, fileInput } = useWorkbookFileImport({ verb: 'Import' })
  const visible = !hasContent && !closed
  const [sampleFailed, setSampleFailed] = useState(false)
  const sampleRequested = useRef(false)
  const openSample = () => {
    setSampleFailed(false)
    void openAuditSample().then((ok) => setSampleFailed(!ok))
  }
  // The landing page's sample link (?audit=1&sample=1) opens the sample straight away, once.
  useEffect(() => {
    if (sampleRequested.current || new URLSearchParams(window.location.search).get('sample') !== '1') return
    sampleRequested.current = true
    const url = new URL(window.location.href)
    url.searchParams.delete('sample')
    window.history.replaceState(null, '', url)
    openSample()
  }, [])
  const trapRef = useFocusTrap<HTMLDivElement>(visible, () => setClosed(true))

  return (
    <>
      {fileInput}
      {visible && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div
            ref={trapRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="audit-entry-title"
            className="relative w-[480px] max-w-full rounded-3xl bg-white shadow-2xl px-8 py-10 text-center"
          >
            <button
              type="button"
              className="absolute top-4 right-4 p-1.5 rounded-lg"
              style={{ color: 'var(--neutral-400)' }}
              onClick={() => setClosed(true)}
              aria-label="Close and open the editor"
            >
              <X size={18} />
            </button>
            <div
              className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl"
              style={{ background: 'var(--accent-50)', color: 'var(--accent-600)' }}
            >
              <ShieldCheck size={32} />
            </div>
            <h2 id="audit-entry-title" className="text-xl font-bold mb-2" style={{ color: 'var(--ink-primary)' }}>
              What would you like to check?
            </h2>
            <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--ink-secondary)' }}>
              Find formula issues in a spreadsheet before you share it. Works with files from Excel and Google Sheets. No file handy? Try our sample, with mistakes planted in it.
            </p>
            <button
              type="button"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 px-4 text-sm font-semibold text-white"
              style={{ background: 'var(--accent-600)' }}
              onClick={requestImport}
            >
              <FileSpreadsheet size={16} />
              Choose a file
            </button>
            <button
              type="button"
              className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 px-4 text-sm font-semibold"
              style={{ background: 'var(--accent-50)', color: 'var(--accent-600)' }}
              onClick={openSample}
            >
              Try a sample file
            </button>
            {sampleFailed && (
              <p role="alert" className="mt-2 text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                Could not open the sample. Check your connection and try again.
              </p>
            )}
            <p className="mt-3 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              .xlsx, .xls or .csv, up to 5,000 rows and 200 columns. From Google Sheets, use File, Download, Microsoft Excel (.xlsx).
            </p>
            <p className="mt-4 text-[11px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
              The check runs in your browser. Your original file is never changed. The audit reads the open sheet, and findings are possible issues for you to review.
            </p>
            <button
              type="button"
              className="mt-5 text-xs underline"
              style={{ color: 'var(--ink-secondary)' }}
              onClick={() => setClosed(true)}
            >
              Open the editor instead
            </button>
          </div>
        </div>
      )}
    </>
  )
}
