import React, { useEffect, useRef, useState } from 'react';

const INTERACTIVE_SELECTOR =
  'button, a, [role="button"], input, select, textarea, label[for], .glademic-card';

export function GlowingCursor() {
  const [enabled, setEnabled] = useState(false);
  const haloRef = useRef<HTMLDivElement | null>(null);
  const coreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const pointerQuery = window.matchMedia('(pointer: fine)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const updateEnabled = () => {
      setEnabled(pointerQuery.matches && !motionQuery.matches);
    };

    updateEnabled();

    pointerQuery.addEventListener('change', updateEnabled);
    motionQuery.addEventListener('change', updateEnabled);

    return () => {
      pointerQuery.removeEventListener('change', updateEnabled);
      motionQuery.removeEventListener('change', updateEnabled);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let visible = false;
    let hoveringInteractive = false;
    let pressing = false;

    let targetX = -200;
    let targetY = -200;
    let haloX = -200;
    let haloY = -200;
    let coreX = -200;
    let coreY = -200;
    let currentScale = 1;
    let rafId = 0;

    const setVisibility = (nextVisible: boolean) => {
      if (visible === nextVisible) return;
      visible = nextVisible;
      const opacity = nextVisible ? '1' : '0';
      if (haloRef.current) haloRef.current.style.opacity = opacity;
      if (coreRef.current) coreRef.current.style.opacity = opacity;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        setVisibility(false);
        return;
      }

      if (!visible) {
        haloX = e.clientX;
        haloY = e.clientY;
        coreX = e.clientX;
        coreY = e.clientY;
      }

      targetX = e.clientX;
      targetY = e.clientY;
      setVisibility(true);

      const target = e.target as Element | null;
      hoveringInteractive = Boolean(target?.closest(INTERACTIVE_SELECTOR));
    };

    const handlePointerDown = () => {
      pressing = true;
    };

    const handlePointerUp = () => {
      pressing = false;
    };

    const handlePointerLeave = () => {
      hoveringInteractive = false;
      pressing = false;
      setVisibility(false);
    };

    const tick = () => {
      if (visible) {
        haloX += (targetX - haloX) * 0.14;
        haloY += (targetY - haloY) * 0.14;
        coreX += (targetX - coreX) * 0.30;
        coreY += (targetY - coreY) * 0.30;

        const targetScale = pressing ? 0.94 : hoveringInteractive ? 1.38 : 1.05;
        currentScale += (targetScale - currentScale) * 0.2;

        if (haloRef.current) {
          haloRef.current.style.transform = `translate3d(${haloX}px, ${haloY}px, 0) translate(-50%, -50%) scale(${currentScale.toFixed(3)})`;
        }
        if (coreRef.current) {
          const coreScale = pressing ? 0.88 : hoveringInteractive ? 1.45 : 1.08;
          coreRef.current.style.transform = `translate3d(${coreX}px, ${coreY}px, 0) translate(-50%, -50%) scale(${coreScale.toFixed(2)})`;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);
    window.addEventListener('blur', handlePointerLeave);

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener('blur', handlePointerLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden select-none"
    >
      {/* Enhanced luminous soft-blue & icy-blue outer halo */}
      <div
        ref={haloRef}
        style={{ opacity: 0, willChange: 'transform, opacity' }}
        className="glademic-cursor-halo fixed top-0 left-0 w-64 h-64 rounded-full blur-2xl pointer-events-none"
      />
      {/* Bright trailing blue spotlight core */}
      <div
        ref={coreRef}
        style={{ opacity: 0, willChange: 'transform, opacity' }}
        className="glademic-cursor-core fixed top-0 left-0 w-20 h-20 rounded-full blur-md pointer-events-none"
      />
    </div>
  );
}
