import { useState, useEffect, useCallback } from 'react'
import {
  X,
  Link2,
  Copy,
  Check,
  Trash2,
  Loader2,
  Share2,
  Globe,
  Clock,
} from 'lucide-react'
import { isCloudConfigured, getAuthHeaders } from '@/lib/cloudSync'
import { useStore } from '@/store/useStore'
import { useFocusTrap } from '@/hooks/useFocusTrap'
import { canCallServer, useAuthStatus } from '@/lib/serverAccess'
import { openSignIn } from '@/auth'
import { ANON_SHARE_MESSAGE, SIGN_IN_BUTTON } from '@/auth/anonCopy'

const API_BASE = import.meta.env.VITE_AI_API_URL ?? ''

interface ShareEntry {
  id: string
  share_token: string
  permission: string
  expires_at: string | null
  created_at: string
}

interface ShareDialogProps {
  open: boolean
  onClose: () => void
}

export function ShareDialog({ open, onClose }: ShareDialogProps) {
  const [shares, setShares] = useState<ShareEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [creating, setCreating] = useState(false)
  const [copiedToken, setCopiedToken] = useState<string | null>(null)
  const [sharedByName, setSharedByName] = useState('')
  const [includeEmail, setIncludeEmail] = useState(false)
  // Shared links are read-only until collaborative editing is implemented.
  const permission = 'view' as const
  const [expiresIn, setExpiresIn] = useState<'24h' | '7d' | '30d' | 'never'>('never')
  const containerRef = useFocusTrap<HTMLDivElement>(open, onClose)
  // Re-render and re-fetch when auth settles (isCloudConfigured is not reactive).
  const authStatus = useAuthStatus()

  // Share the active file's cloud workbook.
  const cloudId = useStore((s) => s.files.find((f) => f.id === s.activeFileId)?.cloudWorkbookId)
  const canShare = isCloudConfigured() && Boolean(cloudId)

  const fetchShares = useCallback(async () => {
    if (!canCallServer()) return
    if (!cloudId || !isCloudConfigured()) return
    setLoading(true)
    try {
      const headers = await getAuthHeaders()
      if (!headers.Authorization) return
      const res = await fetch(`${API_BASE}/api/workbooks/${cloudId}/shares`, {
        headers,
        signal: AbortSignal.timeout(10_000),
      })
      if (res.ok) {
        const json = (await res.json()) as { shares: ShareEntry[] }
        setShares(json.shares)
      }
    } catch {
      // ignore
    } finally {
      // Early return above used to leave "Loading shares…" spinning forever
      // for a signed-out cloud-bound file.
      setLoading(false)
    }
  }, [cloudId])

  useEffect(() => {
    if (open) void fetchShares()
  }, [open, fetchShares, authStatus])

  if (!open) return null

  const handleCreate = async () => {
    if (!canCallServer()) return
    if (!cloudId || !canShare) return
    setCreating(true)
    try {
      const headers = await getAuthHeaders()
      if (!headers.Authorization) return
      const res = await fetch(`${API_BASE}/api/workbooks/${cloudId}/share`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ permission, expiresIn, sharedByName: sharedByName.trim(), includeEmail }),
        signal: AbortSignal.timeout(10_000),
      })
      if (res.ok) {
        const body = (await res.json().catch(() => ({}))) as { emailMissing?: boolean }
        if (body.emailMissing) {
          useStore.getState().showToast({ type: 'error', message: 'Link created, but your email could not be found, so it was not included.' })
        }
        await fetchShares()
      } else {
        useStore.getState().showToast({ type: 'error', message: 'Failed to create share link' })
      }
    } catch {
      useStore.getState().showToast({ type: 'error', message: 'Failed to create share link' })
    } finally {
      setCreating(false)
    }
  }

  // True when the link is gone (revoked now, or already revoked: 404).
  const revokeToken = async (token: string): Promise<boolean> => {
    const headers = await getAuthHeaders()
    if (!headers.Authorization) return false
    const res = await fetch(`${API_BASE}/api/shares/${token}`, {
      method: 'DELETE',
      headers,
      signal: AbortSignal.timeout(10_000),
    })
    return res.ok || res.status === 404
  }

  const handleRevoke = async (token: string) => {
    if (!isCloudConfigured()) return
    const { showConfirm, showToast } = useStore.getState()
    showConfirm({
      title: 'Revoke share link',
      message: 'Anyone with this link will immediately lose access to the workbook.',
      confirmLabel: 'Revoke',
      variant: 'danger',
      onConfirm: async () => {
        if (!canCallServer()) return
        try {
          if (!(await revokeToken(token))) {
            showToast({ type: 'error', message: 'Failed to revoke share link' })
            return
          }
          setShares((prev) => prev.filter((s) => s.share_token !== token))
          showToast({ type: 'success', message: 'Share link revoked' })
        } catch {
          showToast({ type: 'error', message: 'Failed to revoke share link' })
        }
      },
    })
  }

  const handleRemoveExpired = async () => {
    const { showToast } = useStore.getState()
    if (!canCallServer()) return
    const expiredTokens = shares.filter((s) => isExpired(s.expires_at)).map((s) => s.share_token)
    const removed: string[] = []
    for (const t of expiredTokens) {
      try {
        if (await revokeToken(t)) removed.push(t)
      } catch {
        // counted as failed below
      }
    }
    setShares((prev) => prev.filter((s) => !removed.includes(s.share_token)))
    if (removed.length === expiredTokens.length) {
      showToast({ type: 'success', message: 'Expired links removed' })
    } else {
      showToast({ type: 'error', message: 'Some expired links could not be removed' })
    }
  }

  const handleCopy = async (token: string) => {
    const url = `${window.location.origin}/shared/${token}`
    try {
      await navigator.clipboard.writeText(url)
      setCopiedToken(token)
      setTimeout(() => setCopiedToken(null), 2000)
    } catch {
      useStore.getState().showToast({ type: 'error', message: 'Could not copy the link. Copy it manually.' })
    }
  }

  const formatDate = (iso: string): string => {
    const d = new Date(iso)
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  }

  const isExpired = (expiresAt: string | null): boolean => {
    if (!expiresAt) return false
    return new Date(expiresAt) < new Date()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={onClose}>
      <div ref={containerRef} className="bg-white rounded-t-2xl md:rounded-xl shadow-2xl w-full max-w-md max-h-[min(90dvh,100%)] overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="share-dialog-title" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Share2 size={18} className="text-blue-600" />
            <h2 id="share-dialog-title" data-focus-on-open tabIndex={-1} className="text-base font-semibold text-gray-900">Share Workbook</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Not configured states */}
        {!isCloudConfigured() || !cloudId ? (
          <div className="p-6 text-center">
            <Globe size={32} className="mx-auto mb-3 text-gray-300" />
            <p className="text-sm text-gray-500">
              {!isCloudConfigured()
                ? ANON_SHARE_MESSAGE
                : 'Save this workbook to the cloud first before sharing.'}
            </p>
            {!isCloudConfigured() && authStatus !== 'dev' && (
              <button
                type="button"
                onClick={() => void openSignIn('share')}
                className="mt-3 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                {SIGN_IN_BUTTON}
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Create new share */}
            <div className="p-5 border-b border-gray-100">
              <p className="text-xs text-gray-500 mb-3">
                Create a link anyone can use to view this workbook.
              </p>
              <div className="flex gap-2 mb-3">
                {/*
                  Shared editing is not implemented server-side — GET
                  /api/shared/:token is read-only and no write path consults the
                  share permission. Offering "Can edit" produced links that
                  silently did not grant editing, so the choice is hidden until
                  collaborative editing ships.
                */}
                <select
                  value={expiresIn}
                  onChange={(e) => setExpiresIn(e.target.value as '24h' | '7d' | '30d' | 'never')}
                  className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  aria-label="Expiration"
                >
                  <option value="never">Never expires</option>
                  <option value="24h">Expires in 24 hours</option>
                  <option value="7d">Expires in 7 days</option>
                  <option value="30d">Expires in 30 days</option>
                </select>
              </div>
              <input
                type="text"
                value={sharedByName}
                onChange={(e) => setSharedByName(e.target.value)}
                maxLength={80}
                placeholder="Shared by (defaults to your account name)"
                className="w-full mb-2 border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-200"
                aria-label="Shared by"
              />
              <label className="flex items-center gap-2 mb-3 text-xs text-gray-600">
                <input
                  type="checkbox"
                  checked={includeEmail}
                  onChange={(e) => setIncludeEmail(e.target.checked)}
                />
                Include my email
              </label>
              <button
                type="button"
                onClick={handleCreate}
                disabled={creating}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {creating ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Link2 size={14} />
                )}
                Create share link
              </button>
            </div>

            {/* Existing shares */}
            <div className="max-h-[250px] overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center py-8 gap-2 text-gray-400">
                  <Loader2 size={14} className="animate-spin" />
                  <span className="text-xs">Loading shares...</span>
                </div>
              ) : shares.length === 0 ? (
                <div className="py-8 text-center text-xs text-gray-400">
                  No active share links
                </div>
              ) : (
                <div className="py-2">
                  {shares.some((s) => isExpired(s.expires_at)) && (
                    <div className="px-5 pb-1 text-right">
                      <button
                        type="button"
                        onClick={() => void handleRemoveExpired()}
                        className="text-[11px] text-red-600 hover:underline"
                      >
                        Remove expired
                      </button>
                    </div>
                  )}
                  {shares.map((share) => {
                    const expired = isExpired(share.expires_at)
                    return (
                      <div
                        key={share.id}
                        className={`flex items-center gap-3 px-5 py-3 max-md:py-3.5 hover:bg-gray-50 transition-colors group ${
                          expired ? 'opacity-50' : ''
                        }`}
                      >
                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                          <Globe size={14} className="text-blue-500" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-medium text-gray-700">
                              View only
                            </span>
                            {expired && (
                              <span className="text-[10px] px-1.5 py-0.5 bg-red-100 text-red-600 rounded-full">
                                Expired
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-[10px] text-gray-400 mt-0.5">
                            <Clock size={9} />
                            <span>
                              {share.expires_at
                                ? `Expires ${formatDate(share.expires_at)}`
                                : 'Never expires'}
                            </span>
                            <span>·</span>
                            <span>Created {formatDate(share.created_at)}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 max-md:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => void handleCopy(share.share_token)}
                            className="p-1.5 max-md:p-2.5 rounded-md hover:bg-blue-100 text-blue-600 transition-colors"
                            title="Copy link"
                            aria-label="Copy link"
                          >
                            {copiedToken === share.share_token ? (
                              <Check size={13} className="text-green-600" />
                            ) : (
                              <Copy size={13} />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRevoke(share.share_token)}
                            className="p-1.5 max-md:p-2.5 rounded-md hover:bg-red-100 text-red-500 transition-colors"
                            title="Revoke"
                            aria-label="Revoke share link"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
