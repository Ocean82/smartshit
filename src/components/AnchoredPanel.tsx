import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react'
import { clampFixedPopup, resolveViewportBounds, type ChartBounds } from '@/lib/chartLayout'

export interface AnchoredPanelProps {
  open: boolean
  onClose: () => void
  /** DOM trigger to tether to. Omit when using anchorPoint (e.g. context menus). */
  anchorRef?: RefObject<HTMLElement | null>
  /** Viewport coordinates for pointer-anchored panels (right-click menus). */
  anchorPoint?: { x: number; y: number }
  children: ReactNode
  /** Preferred panel width before clamping */
  width?: number
  /** Preferred max height before clamping */
  maxHeight?: number
  /** Align panel to the start or end of the anchor (element anchors only) */
  align?: 'start' | 'end'
  className?: string
  id?: string
  /** Extra inline styles merged onto the panel (e.g. theme surface color) */
  style?: CSSProperties
  /** Accessible name when not labelled by the trigger */
  'aria-label'?: string
}

export interface AnchoredPanelFrame {
  top: number
  left: number
  width: number
  height: number
}

export function computeAnchoredPanelFrame(args: {
  anchor: { top: number; bottom: number; left: number; right: number }
  viewport: ChartBounds
  width: number
  height: number
  align?: 'start' | 'end'
  gap?: number
}): AnchoredPanelFrame {
  const { anchor, viewport, width, height, align = 'start', gap = 4 } = args
  const preferredLeft = align === 'end' ? anchor.right - width : anchor.left
  return clampFixedPopup(
    { top: anchor.bottom + gap, left: preferredLeft },
    { width, height },
    viewport,
  )
}

/** Place a panel at a pointer location (context menu), clamped to the viewport. */
export function computePointPanelFrame(args: {
  point: { x: number; y: number }
  viewport: ChartBounds
  width: number
  height: number
}): AnchoredPanelFrame {
  const { point, viewport, width, height } = args
  return clampFixedPopup(
    { top: point.y, left: point.x },
    { width, height },
    viewport,
  )
}

function measurePreferredHeight(el: HTMLElement | null, fallback: number): number {
  if (!el) return fallback
  const measured = el.scrollHeight
  return measured > 0 ? measured : fallback
}

/**
 * Viewport-clamped disclosure panel anchored to a trigger or pointer point.
 * Uses fixed positioning (not absolute) so overflow:hidden ancestors cannot clip it.
 * Intentionally not role="menu" — callers should use plain buttons inside.
 */
export function AnchoredPanel({
  open,
  onClose,
  anchorRef,
  anchorPoint,
  children,
  width = 220,
  maxHeight = 360,
  align = 'start',
  className = '',
  id,
  style,
  'aria-label': ariaLabel,
}: AnchoredPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [frame, setFrame] = useState<AnchoredPanelFrame | null>(null)
  const wasOpenRef = useRef(false)
  const prevFocusRef = useRef<HTMLElement | null>(null)

  // Return focus to the trigger (or whoever had it before open) when the
  // panel closes and focus was inside it / dropped to <body>. Without this,
  // closing via Escape/Apply unmounts the focused item and strands keyboard
  // users at body. Keyed on `open` transitions only — not on effect cleanup,
  // which re-runs whenever a parent passes a new onClose identity.
  useEffect(() => {
    if (open) {
      if (!wasOpenRef.current) {
        wasOpenRef.current = true
        prevFocusRef.current = document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null
      }
      return
    }
    if (!wasOpenRef.current) return
    wasOpenRef.current = false
    const target = anchorRef?.current ?? prevFocusRef.current
    prevFocusRef.current = null
    const active = document.activeElement
    if (
      target
      && (!active || active === document.body || panelRef.current?.contains(active))
    ) {
      target.focus()
    }
  }, [open, anchorRef])
  const anchorX = anchorPoint?.x
  const anchorY = anchorPoint?.y

  const applyFrame = useCallback((next: AnchoredPanelFrame) => {
    // Round to whole pixels — getBoundingClientRect / visualViewport are floaty
    // and sub-pixel oscillation + viewport listeners → React #185.
    const rounded: AnchoredPanelFrame = {
      top: Math.round(next.top),
      left: Math.round(next.left),
      width: Math.round(next.width),
      height: Math.round(next.height),
    }
    setFrame((prev) => {
      if (
        prev &&
        prev.top === rounded.top &&
        prev.left === rounded.left &&
        prev.width === rounded.width &&
        prev.height === rounded.height
      ) {
        return prev
      }
      return rounded
    })
  }, [])

  const reposition = useCallback(() => {
    const viewport = resolveViewportBounds(window.visualViewport, {
      width: window.innerWidth,
      height: window.innerHeight,
    })
    const preferredHeight = Math.min(
      maxHeight,
      measurePreferredHeight(panelRef.current, maxHeight),
    )

    if (anchorX != null && anchorY != null) {
      applyFrame(
        computePointPanelFrame({
          point: { x: anchorX, y: anchorY },
          viewport,
          width,
          height: preferredHeight,
        }),
      )
      return
    }

    const anchor = anchorRef?.current
    if (!anchor) return

    applyFrame(
      computeAnchoredPanelFrame({
        anchor: anchor.getBoundingClientRect(),
        viewport,
        width,
        height: preferredHeight,
        align,
      }),
    )
  }, [align, anchorRef, anchorX, anchorY, applyFrame, maxHeight, width])

  // Do not depend on `children` — inline JSX is a new reference every parent
  // render and would re-run this layout effect → setState → max update depth.
  useLayoutEffect(() => {
    if (!open) {
      setFrame((prev) => (prev === null ? prev : null))
      return
    }
    reposition()
    const raf = requestAnimationFrame(reposition)
    return () => cancelAnimationFrame(raf)
  }, [open, reposition])
  useEffect(() => {
    if (!open) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        // Stop outer layers (e.g. DockPanel) from also closing on this
        // Escape. stopImmediatePropagation: sibling document listeners on
        // the same node still run under plain stopPropagation.
        e.stopImmediatePropagation()
        onClose()
      }
    }
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (panelRef.current?.contains(target)) return
      if (anchorRef?.current?.contains(target)) return
      onClose()
    }
    // Coalesce viewport events — visualViewport scroll/resize can fire in a
    // feedback loop when fixed-position panels update their frame.
    let viewportRaf = 0
    const onViewportChange = () => {
      if (viewportRaf) return
      viewportRaf = requestAnimationFrame(() => {
        viewportRaf = 0
        reposition()
      })
    }

    document.addEventListener('keydown', onKeyDown)
    // Use click (not mousedown) so the opening right-click / contextmenu
    // gesture cannot immediately dismiss a freshly opened panel.
    document.addEventListener('click', onPointerDown)
    window.addEventListener('resize', onViewportChange)
    window.visualViewport?.addEventListener('resize', onViewportChange)
    window.visualViewport?.addEventListener('scroll', onViewportChange)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('click', onPointerDown)
      window.removeEventListener('resize', onViewportChange)
      window.visualViewport?.removeEventListener('resize', onViewportChange)
      window.visualViewport?.removeEventListener('scroll', onViewportChange)
      if (viewportRaf) cancelAnimationFrame(viewportRaf)
    }
  }, [open, onClose, anchorRef, reposition])

  if (!open || !frame) return null

  return (
    <div
      ref={panelRef}
      id={id}
      role="group"
      aria-label={ariaLabel}
      className={`fixed z-80 overflow-y-auto overscroll-contain ${className}`}
      style={{
        top: frame.top,
        left: frame.left,
        width: frame.width,
        maxHeight: frame.height,
        ...style,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </div>
  )
}
