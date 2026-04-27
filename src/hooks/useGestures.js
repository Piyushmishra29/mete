import { useRef, useCallback } from 'react';

const LONG_PRESS_MS = 600;
const SWIPE_THRESHOLD = 28;
const DRAG_THRESHOLD = 6;

export function useGestures({ onTap, onLongPress, onSwipeUp, onSwipeDown, onDragX, onDragEnd }) {
  const state = useRef({});

  const onPointerDown = useCallback((e) => {
    state.current = {
      x: e.clientX,
      y: e.clientY,
      t: Date.now(),
      moved: false,
      dragging: false,
      longPressFired: false,
    };
    if (onLongPress) {
      state.current.longPressTimer = setTimeout(() => {
        if (!state.current.moved) {
          state.current.longPressFired = true;
          onLongPress();
        }
      }, LONG_PRESS_MS);
    }
  }, [onLongPress]);

  const onPointerMove = useCallback((e) => {
    const s = state.current;
    if (s.t == null) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
      s.moved = true;
      if (s.longPressTimer) { clearTimeout(s.longPressTimer); s.longPressTimer = null; }
    }
    if (s.moved && Math.abs(dx) > Math.abs(dy)) {
      s.dragging = true;
      onDragX && onDragX(dx);
    }
  }, [onDragX]);

  const onPointerUp = useCallback((e) => {
    const s = state.current;
    if (s.t == null) return;
    if (s.longPressTimer) clearTimeout(s.longPressTimer);
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    const dt = Date.now() - s.t;

    if (s.dragging) onDragEnd && onDragEnd(dx);
    else if (!s.moved && !s.longPressFired && dt < LONG_PRESS_MS) onTap && onTap(e);
    else if (Math.abs(dy) > SWIPE_THRESHOLD && Math.abs(dy) > Math.abs(dx)) {
      if (dy < 0 && onSwipeUp) onSwipeUp();
      if (dy > 0 && onSwipeDown) onSwipeDown();
    }
    state.current = {};
  }, [onTap, onSwipeUp, onSwipeDown, onDragEnd]);

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp };
}
