'use client';

import { useEffect, useRef, useState } from 'react';

export interface SyncedPointer {
  x: number;
  y: number;
}

/**
 * Single shared smoothed pointer vector in [-1, 1] so the Human Eye pupil
 * and the floating Hero message pop-ups move in exact frame-locked sync.
 */
export function useSyncedPointer(lockedToCenter: boolean): SyncedPointer {
  const target = useRef<SyncedPointer>({ x: 0, y: 0 });
  const current = useRef<SyncedPointer>({ x: 0, y: 0 });
  const [pointer, setPointer] = useState<SyncedPointer>({ x: 0, y: 0 });

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || lockedToCenter) {
      target.current = { x: 0, y: 0 };
    }
    if (reducedMotion) {
      setPointer({ x: 0, y: 0 });
      return;
    }

    const updateTarget = (clientX: number, clientY: number) => {
      if (lockedToCenter) return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = Math.max(-1, Math.min(1, ((clientX / w) - 0.5) * 2));
      const ny = Math.max(-1, Math.min(1, ((clientY / h) - 0.5) * 2));
      target.current = { x: nx, y: ny };
    };

    const handleMouseMove = (e: MouseEvent) => updateTarget(e.clientX, e.clientY);
    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (touch) updateTarget(touch.clientX, touch.clientY);
    };
    const handleMouseLeave = () => {
      target.current = { x: 0, y: 0 };
    };

    let frameId = 0;
    const tick = () => {
      current.current.x += (target.current.x - current.current.x) * 0.12;
      current.current.y += (target.current.y - current.current.y) * 0.12;
      setPointer({ x: current.current.x, y: current.current.y });
      frameId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    frameId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      window.cancelAnimationFrame(frameId);
    };
  }, [lockedToCenter]);

  return pointer;
}
