import React, { useState, useMemo, useRef, useEffect } from 'react'
import { useFocusTrap } from '@/hooks/useFocusTrap'
import { useStore } from '@/store/useStore'
import { useShallow } from 'zustand/react/shallow'
import { LayoutTemplate, X, Search, ChevronRight, Upload, Download, Star, Globe, Loader2, Send } from 'lucide-react'
import { templates, templateCategories, getPopularTemplates, searchTemplates, type TemplateCategory } from '@/data/templates'
import { hasTemplateSpec } from '@/templates'
import { loadCommunityTemplates, importTemplateFromFile, installTemplate, type CommunityTemplate, type TemplatePackage } from '@/lib/communityTemplates'
import { getAuthHeaders, isCloudConfigured } from '@/lib/cloudSync'
import { canCallServer, useAuthStatus } from '@/lib/serverAccess'
import { openSignIn } from '@/auth'
import { ANON_MARKETPLACE_MESSAGE, SIGN_IN_BUTTON } from '@/auth/anonCopy'

const API_BASE = import.meta.env.VITE_AI_API_URL ?? ''

interface CloudTemplate {
  id: string
  name: string
  description: string
  category: string
  icon: string
  prompt: string
  downloads: number
  rating: number | null
  ratingCount: number
  author: string
  createdAt: string
}

const INSTALL_TOKEN_TIMEOUT_MS = 10_000
const INSTALL_NEEDS_SIGN_IN = 'Sign in to install marketplace templates.'

interface TemplateGalleryProps {
  open: boolean
  onClose: () => void
}

export function TemplateGallery({ open, onClose }: TemplateGalleryProps) {
  const { setChatInput, sendMessage, runTemplateTool, showToast } = useStore(
    useShallow((s) => ({
      setChatInput: s.setChatInput,
      sendMessage: s.sendMessage,
      runTemplateTool: s.runTemplateTool,
      showToast: s.showToast,
    })),
  )
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<TemplateCategory | 'Popular' | 'All' | 'Community' | 'Marketplace'>('Popular')
  const [communityTemplates, setCommunityTemplates] = useState<CommunityTemplate[]>(loadCommunityTemplates)
  const importInputRef = useRef<HTMLInputElement>(null)

  // Marketplace state
  const [cloudTemplates, setCloudTemplates] = useState<CloudTemplate[]>([])
  const [cloudLoading, setCloudLoading] = useState(false)
  const [cloudError, setCloudError] = useState<string | null>(null)
  const [cloudSort, setCloudSort] = useState<'popular' | 'recent' | 'rating'>('popular')
  // Per template, so one install finishing never re-enables another's button.
  const [installingIds, setInstallingIds] = useState<ReadonlySet<string>>(() => new Set())
  const [showPublish, setShowPublish] = useState(false)
  // Anonymous visitors make zero backend calls: the Marketplace tab asks them to sign in.
  const authStatus = useAuthStatus()
  const marketplaceAllowed = authStatus === 'signed-in' || authStatus === 'dev'

  useEffect(() => {
    if (activeCategory === 'Marketplace' && open) {
      void fetchCloudTemplates()
    }
  }, [activeCategory, cloudSort, open, authStatus]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (showPublish) setShowPublish(false)
        else onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose, showPublish])

  async function fetchCloudTemplates() {
    if (!canCallServer()) return
    setCloudLoading(true)
    setCloudError(null)
    try {
      const params = new URLSearchParams({ sort: cloudSort, limit: '50' })
      if (searchQuery) params.set('search', searchQuery)
      const res = await fetch(`${API_BASE}/api/community-templates?${params}`, {
        signal: AbortSignal.timeout(10_000),
      })
      if (res.ok) {
        const json = (await res.json()) as { templates: CloudTemplate[]; total: number }
        setCloudTemplates(json.templates)
        setCloudError(null)
      } else {
        setCloudError('Could not load marketplace. Showing built-in templates instead.')
      }
    } catch {
      setCloudError('Marketplace unavailable offline. Showing built-in templates instead.')
    }
    setCloudLoading(false)
  }

  const allTemplates = useMemo(() => [...templates, ...communityTemplates], [communityTemplates])

  const displayTemplates = useMemo(() => {
    if (activeCategory === 'Marketplace') return []
    if (searchQuery) {
      const builtin = searchTemplates(searchQuery)
      const community = communityTemplates.filter((t) =>
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase())
      )
      return [...builtin, ...community]
    }
    if (activeCategory === 'Popular') return getPopularTemplates()
    if (activeCategory === 'All') return allTemplates
    if (activeCategory === 'Community') return communityTemplates
    return allTemplates.filter(t => t.category === activeCategory)
  }, [searchQuery, activeCategory, communityTemplates, allTemplates])

  const trapRef = useFocusTrap<HTMLDivElement>(open)
  if (!open) return null

  function runTemplate(prompt: string, tools?: string[]) {
    onClose()
    const directTool = tools?.find((t) => hasTemplateSpec(t))
    if (directTool) {
      runTemplateTool(directTool)
      return
    }
    setChatInput(prompt)
    setTimeout(() => sendMessage(), 50)
  }

  async function handleInstallCloud(template: CloudTemplate) {
    if (!canCallServer() || installingIds.has(template.id)) return
    setInstallingIds((s) => new Set(s).add(template.id))
    try {
      // The server requires a signed-in user for install. Bound the token wait so
      // a stalled token request cannot leave the spinner running forever.
      const headers = await Promise.race([
        getAuthHeaders(),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), INSTALL_TOKEN_TIMEOUT_MS)),
      ])
      if (!canCallServer()) return
      if (!headers?.Authorization) {
        showToast({ type: 'info', message: INSTALL_NEEDS_SIGN_IN })
        return
      }
      const res = await fetch(`${API_BASE}/api/community-templates/${template.id}/install`, {
        method: 'POST',
        headers,
        signal: AbortSignal.timeout(10_000),
      })
      if (res.ok) {
        const json = (await res.json()) as { template: { name: string; description: string; category: string; icon: string; prompt: string } }
        const pkg: TemplatePackage = {
          version: 1,
          type: 'smartsht-template',
          template: { ...json.template, author: template.author },
        }
        installTemplate(pkg)
        setCommunityTemplates(loadCommunityTemplates())
      }
    } catch {
      /* ignore */
    } finally {
      setInstallingIds((s) => {
        const next = new Set(s)
        next.delete(template.id)
        return next
      })
    }
  }

  async function handleImportTemplate(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const result = await importTemplateFromFile(file)
    if (result) {
      setCommunityTemplates(loadCommunityTemplates())
      setActiveCategory('Community')
    }
    if (importInputRef.current) importInputRef.current.value = ''
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center bg-black/40 backdrop-blur-sm md:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        ref={trapRef}
        aria-labelledby="template-gallery-title"
        className="w-full max-w-4xl h-[min(92dvh,100%)] md:h-auto md:max-h-[90vh] rounded-t-2xl md:rounded-2xl bg-white shadow-2xl overflow-hidden flex flex-col min-h-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 md:px-6 py-3 md:py-4 border-b border-gray-100 shrink-0 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="flex items-center gap-2 min-w-0">
            <LayoutTemplate size={18} className="text-blue-600 shrink-0" />
            <h2 id="template-gallery-title" className="text-lg font-bold text-gray-900 truncate">Start with a template</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 shrink-0"
            aria-label="Close templates"
          >
            <X size={20} />
          </button>
        </div>

        <p className="px-6 pt-4 text-sm text-gray-500 shrink-0">
          Pick something close to what you need. The assistant builds it for you — no formulas required.
        </p>

        {/* Search */}
        <div className="px-6 pt-3 shrink-0">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder={activeCategory === 'Marketplace' ? 'Search community templates...' : 'Search templates...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && activeCategory === 'Marketplace') void fetchCloudTemplates() }}
              className="w-full pl-9 pr-4 py-2.5 text-sm border border-gray-200 rounded-xl focus:border-blue-400 focus:ring-1 focus:ring-blue-200 outline-none"
            />
          </div>
        </div>

        {/* Category tabs */}
        <div className="px-6 pt-3 pb-2 overflow-x-auto shrink-0">
          <div className="flex gap-2">
            <TabButton active={activeCategory === 'Popular'} onClick={() => { setActiveCategory('Popular'); setSearchQuery('') }}>⭐ Popular</TabButton>
            <TabButton active={activeCategory === 'Marketplace'} onClick={() => { setActiveCategory('Marketplace'); setSearchQuery('') }} variant="emerald">🌍 Marketplace</TabButton>
            <TabButton active={activeCategory === 'All'} onClick={() => { setActiveCategory('All'); setSearchQuery('') }}>All ({allTemplates.length})</TabButton>
            {communityTemplates.length > 0 && (
              <TabButton active={activeCategory === 'Community'} onClick={() => { setActiveCategory('Community'); setSearchQuery('') }} variant="violet">👥 My Community ({communityTemplates.length})</TabButton>
            )}
            {templateCategories.map((cat) => (
              <TabButton key={cat} active={activeCategory === cat} onClick={() => { setActiveCategory(cat); setSearchQuery('') }}>{cat}</TabButton>
            ))}
          </div>
        </div>

        {/* Templates grid */}
        <div className="flex-1 overflow-y-auto min-h-0 px-4 md:px-6 py-4">
          {activeCategory === 'Marketplace' && !marketplaceAllowed ? (
            <div className="text-center py-12 text-gray-500">
              <p className="text-sm">{ANON_MARKETPLACE_MESSAGE}</p>
              <button
                type="button"
                onClick={() => void openSignIn('header')}
                className="mt-3 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                {SIGN_IN_BUTTON}
              </button>
            </div>
          ) : activeCategory === 'Marketplace' ? (
            <MarketplaceGrid
              templates={cloudTemplates}
              loading={cloudLoading}
              error={cloudError}
              sort={cloudSort}
              onSortChange={setCloudSort}
              installingIds={installingIds}
              onInstall={handleInstallCloud}
              onUse={runTemplate}
              fallbackTemplates={allTemplates}
            />
          ) : displayTemplates.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <p className="text-sm">No templates found</p>
              <p className="text-xs mt-1">Try a different search or category</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {displayTemplates.map((template) => (
                <button key={template.id} type="button" onClick={() => runTemplate(template.prompt, template.tools)}
                  className="text-left rounded-xl border border-gray-200 p-4 hover:border-blue-300 hover:bg-blue-50/50 hover:shadow-sm transition-all group">
                  <div className="flex items-start justify-between">
                    <span className="text-2xl">{template.icon}</span>
                    <ChevronRight size={14} className="text-gray-300 group-hover:text-blue-400 transition-colors mt-1" />
                  </div>
                  <p className="mt-2 font-semibold text-gray-900 text-sm">{template.name}</p>
                  <p className="mt-1 text-xs text-gray-500 leading-relaxed line-clamp-2">{template.description}</p>
                  <p className="mt-2 text-[10px] text-blue-600 font-medium">{template.category}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 md:px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 border-t border-gray-100 shrink-0 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => importInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-violet-600 bg-violet-50 rounded-lg hover:bg-violet-100 transition-colors">
              <Upload size={13} /> Import Template
            </button>
            <button type="button" onClick={() => setShowPublish(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-600 bg-emerald-50 rounded-lg hover:bg-emerald-100 transition-colors">
              <Send size={13} /> Publish to Marketplace
            </button>
            <input ref={importInputRef} type="file" accept=".json,.sht.json" className="hidden" onChange={handleImportTemplate} />
          </div>
          <button type="button" onClick={onClose} className="py-2.5 px-4 text-sm text-gray-500 hover:text-gray-700 shrink-0">
            Start blank instead
          </button>
        </div>
      </div>

      {showPublish && (
        <PublishDialog
          templates={communityTemplates}
          onClose={() => setShowPublish(false)}
          onPublished={() => { setShowPublish(false); setActiveCategory('Marketplace'); void fetchCloudTemplates() }}
        />
      )}
    </div>
  )
}

// ─── Tab Button ──────────────────────────────────────────────────────────────

function TabButton({ active, onClick, variant, children }: {
  active: boolean; onClick: () => void; variant?: 'emerald' | 'violet'; children: React.ReactNode
}) {
  let classes = 'px-3 py-1.5 text-xs font-medium rounded-full whitespace-nowrap transition-colors '
  if (active) {
    classes += variant === 'emerald' ? 'bg-emerald-600 text-white' : variant === 'violet' ? 'bg-violet-600 text-white' : 'bg-blue-600 text-white'
  } else {
    classes += variant === 'emerald' ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
      : variant === 'violet' ? 'bg-violet-50 text-violet-600 hover:bg-violet-100'
      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
  }
  return <button type="button" onClick={onClick} className={classes}>{children}</button>
}

// ─── Marketplace Grid ────────────────────────────────────────────────────────

function MarketplaceGrid({ templates, loading, error, sort, onSortChange, installingIds, onInstall, onUse, fallbackTemplates }: {
  templates: CloudTemplate[]; loading: boolean; error: string | null; sort: 'popular' | 'recent' | 'rating'
  onSortChange: (s: 'popular' | 'recent' | 'rating') => void
  installingIds: ReadonlySet<string>; onInstall: (t: CloudTemplate) => void; onUse: (prompt: string) => void
  fallbackTemplates: Array<{ id: string; name: string; description: string; icon: string; category: string; prompt: string }>
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 gap-2 text-gray-400">
        <Loader2 size={16} className="animate-spin" />
        <span className="text-sm">Loading marketplace...</span>
      </div>
    )
  }

  // Show fallback built-in templates when cloud is unavailable
  if (error && templates.length === 0) {
    return (
      <div>
        <div className="mb-4 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700">
          {error}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {fallbackTemplates.map((template) => (
            <button key={template.id} type="button" onClick={() => onUse(template.prompt)}
              className="text-left rounded-xl border border-gray-200 p-4 hover:border-blue-300 hover:bg-blue-50/50 hover:shadow-sm transition-all group">
              <div className="flex items-start justify-between">
                <span className="text-2xl">{template.icon}</span>
                <ChevronRight size={14} className="text-gray-300 group-hover:text-blue-400 transition-colors mt-1" />
              </div>
              <p className="mt-2 font-semibold text-gray-900 text-sm">{template.name}</p>
              <p className="mt-1 text-xs text-gray-500 leading-relaxed line-clamp-2">{template.description}</p>
              <p className="mt-2 text-[10px] text-blue-600 font-medium">{template.category}</p>
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <span className="text-xs text-gray-500">Sort by:</span>
        {(['popular', 'recent', 'rating'] as const).map((s) => (
          <button key={s} type="button" onClick={() => onSortChange(s)}
            className={`px-2.5 py-1 text-[11px] rounded-full transition-colors ${
              sort === s ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}>
            {s === 'popular' ? '🔥 Popular' : s === 'recent' ? '🆕 Recent' : '⭐ Top rated'}
          </button>
        ))}
      </div>

      {templates.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <Globe size={32} className="mx-auto mb-2 text-gray-300" />
          <p className="text-sm">No community templates yet</p>
          <p className="text-xs mt-1">Be the first to publish one!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {templates.map((template) => (
            <div key={template.id} className="rounded-xl border border-gray-200 p-4 hover:border-emerald-300 hover:shadow-sm transition-all group">
              <div className="flex items-start justify-between">
                <span className="text-2xl">{template.icon}</span>
                <div className="flex items-center gap-1 text-[10px] text-gray-400">
                  {template.rating !== null && (
                    <span className="flex items-center gap-0.5">
                      <Star size={10} className="text-amber-400 fill-amber-400" />
                      {template.rating}
                    </span>
                  )}
                  <span>· {template.downloads} installs</span>
                </div>
              </div>
              <p className="mt-2 font-semibold text-gray-900 text-sm">{template.name}</p>
              <p className="mt-1 text-xs text-gray-500 leading-relaxed line-clamp-2">{template.description}</p>
              <div className="flex items-center justify-between mt-3">
                <span className="text-[10px] text-gray-400">by {template.author}</span>
                <div className="flex items-center gap-1.5">
                  <button type="button" onClick={() => onUse(template.prompt)}
                    className="px-2 py-1 text-[10px] font-medium text-blue-600 bg-blue-50 rounded-md hover:bg-blue-100 transition-colors">
                    Use
                  </button>
                  <button type="button" onClick={() => onInstall(template)} disabled={installingIds.has(template.id)}
                    className="px-2 py-1 text-[10px] font-medium text-emerald-600 bg-emerald-50 rounded-md hover:bg-emerald-100 transition-colors disabled:opacity-50 flex items-center gap-1">
                    {installingIds.has(template.id) ? <Loader2 size={10} className="animate-spin" /> : <Download size={10} />}
                    Install
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Publish Dialog ──────────────────────────────────────────────────────────

function PublishDialog({ templates, onClose, onPublished }: {
  templates: CommunityTemplate[]; onClose: () => void; onPublished: () => void
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [publishing, setPublishing] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Personal Finance')

  const userId = isCloudConfigured()
  const selectedTemplate = templates.find((t) => t.id === selectedId)

  useEffect(() => {
    if (selectedTemplate) {
      setName(selectedTemplate.name)
      setDescription(selectedTemplate.description)
      setCategory(selectedTemplate.category)
    }
  }, [selectedTemplate])

  async function handlePublish() {
    if (!canCallServer()) return
    if (!userId || !name) return
    setPublishing(true)
    try {
      const headers = await getAuthHeaders()
      if (!headers.Authorization) return
      const res = await fetch(`${API_BASE}/api/community-templates`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          name,
          description,
          category,
          icon: selectedTemplate?.icon ?? '📄',
          prompt: selectedTemplate?.prompt ?? name,
        }),
        signal: AbortSignal.timeout(10_000),
      })
      if (res.ok) onPublished()
    } catch { /* ignore */ } finally {
      // The early return above used to strand the spinner forever.
      setPublishing(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="publish-template-title" className="bg-white rounded-t-2xl md:rounded-xl shadow-2xl w-full max-w-md max-h-[min(90dvh,100%)] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Send size={16} className="text-emerald-600" />
            <h3 id="publish-template-title" className="text-sm font-semibold text-gray-900">Publish to Marketplace</h3>
          </div>
          <button type="button" onClick={onClose} className="p-2.5 rounded-lg hover:bg-gray-100 text-gray-400" aria-label="Close"><X size={16} /></button>
        </div>

        <div className="p-5 space-y-4">
          {templates.length > 0 && (
            <div>
              <label className="text-xs font-medium text-gray-700 mb-1 block">Select a template to publish</label>
              <select value={selectedId ?? ''} onChange={(e) => setSelectedId(e.target.value || null)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-200">
                <option value="">— Or fill in manually below —</option>
                {templates.map((t) => <option key={t.id} value={t.id}>{t.icon} {t.name}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="text-xs font-medium text-gray-700 mb-1 block">Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Monthly Budget Tracker"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-200" />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 mb-1 block">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Track income, expenses, and savings goals..." rows={2}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-200 resize-none" />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-700 mb-1 block">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-200">
              {templateCategories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 text-xs text-gray-600 hover:text-gray-800">Cancel</button>
          <button type="button" onClick={handlePublish} disabled={!name || publishing || !userId}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            {publishing ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
            Publish
          </button>
        </div>
      </div>
    </div>
  )
}
