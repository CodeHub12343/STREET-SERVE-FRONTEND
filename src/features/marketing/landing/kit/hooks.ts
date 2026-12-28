'use client';

/** Scroll and visibility hooks for the landing scenes. All rAF-throttled, all stop off-screen. */
import { useEffect, useRef, useState, type RefObject } from 'react';

export function useInView<T extends Element>(
  rootMargin = '0px',
  once = false,
): [RefObject<T>, boolean] {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        const on = Boolean(entry?.isIntersecting);
        setInView(on);
        if (on && once) io.disconnect();
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rootMargin, once]);
  return [ref, inView];
}

/**
 * Calls `onFrame` with the element's rect whenever the page scrolls or resizes while the element
 * is near the viewport. Callers write CSS variables directly, so scrolling never re-renders React.
 */
export function useScrollRect<T extends HTMLElement>(
  ref: RefObject<T | null>,
  onFrame: (rect: DOMRect, viewport: number) => void,
) {
  const cb = useRef(onFrame);
  cb.current = onFrame;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const run = () => {
      raf = 0;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > window.innerHeight + 200) return;
      cb.current(rect, window.innerHeight);
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(run);
    };
    run();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      cancelAnimationFrame(raf);
    };
  }, [ref]);
}

export const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
