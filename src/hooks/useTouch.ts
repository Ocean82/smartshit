/**
 * useTouch — Custom hook for touch interactions on the spreadsheet grid.
 * Handles tap-to-select, double-tap-to-edit, long-press for context menu,
 * and touch-drag for multi-cell selection.
 */
import { useCallback, useRef } from 'react';
import type { TouchEvent } from 'react';
import { rowIndexAtY } from '@/lib/rowLayout';

/** Where a touch began: its cell and the element under the finger. */
export interface TouchOrigin { row: number; col: number; target: EventTarget | null }

interface UseTouchOptions {
  /** `target` is the element the touch began on (lets callers tell an editor tap from a cell tap). */
  onTap: (row: number, col: number, target?: EventTarget | null) => void;
  onDoubleTap: (row: number, col: number, target?: EventTarget | null) => void;
  onLongPress: (row: number, col: number, x: number, y: number) => void;
  /** `start` is the cell (and element) the drag began on. */
  onDragSelect: (row: number, col: number, start?: TouchOrigin) => void;
  onDragEnd: () => void;
  onPinchZoom?: (scale: number) => void;
  rowOffsets: number[];
  rowHeaderWidth: number;
  colHeaderHeight: number;
  getColWidth: (col: number) => number;
  getScrollOffset: () => { scrollTop: number; scrollLeft: number };
  visibleRange: { startRow: number; startCol: number };
  colOffsets: { offsets: number[]; baseOffset: number };
}

const LONG_PRESS_MS = 500;
const DOUBLE_TAP_MS = 300;
const MOVE_THRESHOLD = 10; // px — beyond this it's a drag, not a tap

export function useTouch({
  onTap,
  onDoubleTap,
  onLongPress,
  onDragSelect,
  onDragEnd,
  onPinchZoom,
  rowOffsets,
  rowHeaderWidth,
  colHeaderHeight,
  getColWidth,
  getScrollOffset,
}: UseTouchOptions) {
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTapTime = useRef(0);
  const lastTapCell = useRef<{ row: number; col: number } | null>(null);
  const touchStart = useRef<{ x: number; y: number; origin: TouchOrigin } | null>(null);
  const isDragging = useRef(false);
  const didLongPress = useRef(false);
  const pinchStartDistance = useRef<number | null>(null);
  const isPinching = useRef(false);

  const getCellFromTouch = useCallback((clientX: number, clientY: number, gridRect: DOMRect): { row: number; col: number } | null => {
    const { scrollTop, scrollLeft } = getScrollOffset();
    const relX = clientX - gridRect.left + scrollLeft - rowHeaderWidth;
    const relY = clientY - gridRect.top + scrollTop - colHeaderHeight;

    if (relX < 0 || relY < 0) return null;

    const row = rowIndexAtY(rowOffsets, relY);

    // Find column from accumulated widths
    let accWidth = 0;
    let col = 0;
    for (let i = 0; accWidth < relX; i++) {
      accWidth += getColWidth(i);
      if (accWidth >= relX) {
        col = i;
        break;
      }
      col = i + 1;
    }

    return { row, col };
  }, [rowOffsets, rowHeaderWidth, colHeaderHeight, getColWidth, getScrollOffset]);

  const handleTouchStart = useCallback((e: TouchEvent, gridRect: DOMRect) => {
    // Pinch-to-zoom: two fingers down
    if (e.touches.length === 2 && onPinchZoom) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistance.current = Math.hypot(dx, dy);
      isPinching.current = true;
      if (longPressTimer.current) {
        clearTimeout(longPressTimer.current);
        longPressTimer.current = null;
      }
      return;
    }

    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    const cell = getCellFromTouch(touch.clientX, touch.clientY, gridRect);
    if (!cell) return;

    touchStart.current = { x: touch.clientX, y: touch.clientY, origin: { ...cell, target: touch.target } };
    isDragging.current = false;
    didLongPress.current = false;
    isPinching.current = false;

    // Set up long press timer
    longPressTimer.current = setTimeout(() => {
      if (!isDragging.current && cell) {
        didLongPress.current = true;
        onLongPress(cell.row, cell.col, touch.clientX, touch.clientY);
      }
    }, LONG_PRESS_MS);
  }, [getCellFromTouch, onLongPress, onPinchZoom]);

  const handleTouchMove = useCallback((e: TouchEvent, gridRect: DOMRect) => {
    // Pinch-to-zoom tracking
    if (e.touches.length === 2 && isPinching.current && pinchStartDistance.current && onPinchZoom) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const currentDistance = Math.hypot(dx, dy);
      const scale = currentDistance / pinchStartDistance.current;
      onPinchZoom(scale);
      return;
    }

    if (e.touches.length !== 1 || !touchStart.current) return;
    if (isPinching.current) return;
    const touch = e.touches[0];
    const dx = Math.abs(touch.clientX - touchStart.current.x);
    const dy = Math.abs(touch.clientY - touchStart.current.y);

    if (dx > MOVE_THRESHOLD || dy > MOVE_THRESHOLD) {
      // Cancel long press if we moved too much
      if (longPressTimer.current) {
        clearTimeout(longPressTimer.current);
        longPressTimer.current = null;
      }

      // If user already tapped (selected a cell) and now drags, extend selection
      if (!didLongPress.current) {
        isDragging.current = true;
        const cell = getCellFromTouch(touch.clientX, touch.clientY, gridRect);
        if (cell) {
          onDragSelect(cell.row, cell.col, touchStart.current.origin);
        }
      }
    }
  }, [getCellFromTouch, onDragSelect, onPinchZoom]);

  const handleTouchEnd = useCallback((e: TouchEvent, gridRect: DOMRect) => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }

    // End pinch gesture
    if (isPinching.current) {
      isPinching.current = false;
      pinchStartDistance.current = null;
      touchStart.current = null;
      return;
    }

    if (isDragging.current) {
      isDragging.current = false;
      onDragEnd();
      touchStart.current = null;
      return;
    }

    if (didLongPress.current) {
      touchStart.current = null;
      return;
    }

    // It was a tap — determine single or double tap
    const touch = e.changedTouches[0];
    const cell = getCellFromTouch(touch.clientX, touch.clientY, gridRect);
    if (!cell) {
      touchStart.current = null;
      return;
    }

    const now = Date.now();
    const timeSinceLastTap = now - lastTapTime.current;
    const sameCell = lastTapCell.current?.row === cell.row && lastTapCell.current?.col === cell.col;

    if (timeSinceLastTap < DOUBLE_TAP_MS && sameCell) {
      // Double tap
      onDoubleTap(cell.row, cell.col, touch.target);
      lastTapTime.current = 0;
      lastTapCell.current = null;
    } else {
      // Single tap
      onTap(cell.row, cell.col, touch.target);
      lastTapTime.current = now;
      lastTapCell.current = cell;
    }

    touchStart.current = null;
  }, [getCellFromTouch, onTap, onDoubleTap, onDragEnd]);

  const handleTouchCancel = useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    if (isDragging.current) {
      isDragging.current = false;
      onDragEnd();
    }
    isPinching.current = false;
    pinchStartDistance.current = null;
    touchStart.current = null;
    didLongPress.current = false;
  }, [onDragEnd]);

  return { handleTouchStart, handleTouchMove, handleTouchEnd, handleTouchCancel };
}
