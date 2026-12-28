'use client';

/**
 * When the hero map may mount: the first moment the browser is free after hydration, and no later
 * than 300 ms. The map is the first thing people look for here, so there is no idle delay on top;
 * its code and style are already downloading by then (see `HeroMapLayer`).
 */
import { useEffect, useState } from 'react';

const LATEST_MS = 300;

export function useHeroMapIntent(): boolean {
  const [intent, setIntent] = useState(false);

  useEffect(() => {
    const arm = () => setIntent(true);
    // Safari has no requestIdleCallback.
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(arm, { timeout: LATEST_MS });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(arm, 1);
    return () => window.clearTimeout(id);
  }, []);

  return intent;
}
