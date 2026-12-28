'use client';

/**
 * Picks up `?ref=CODE` from a share link landing (`/business/:id?ref=…`) and, once the visitor is
 * signed in, tells the server they arrived through that link. Renders nothing.
 *
 * The code is kept in localStorage for the attribution window (24h) so it survives the sign-up
 * detour. It is cleared once the server has answered — retrying a rejected arrival can't change the
 * answer — except on a 401, which only means the session token wasn't attached yet.
 */
import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { AppApiError } from '@/lib/api/errors';
import { useAuthCompat } from '@/lib/auth/useAuthCompat';
import { browserDeviceId } from '../content';
import { attributeShareArrival } from '../sharing.api';

const KEY = 'ss_share_ref';
const WINDOW_MS = 24 * 60 * 60 * 1000;
const CODE = /^[23456789A-HJ-NP-Z]{8}$/;

export function readStoredRef(now = Date.now()): string | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const { code, at } = JSON.parse(raw) as { code?: string; at?: number };
    if (!code || !CODE.test(code) || typeof at !== 'number' || now - at > WINDOW_MS) {
      window.localStorage.removeItem(KEY);
      return null;
    }
    return code;
  } catch {
    return null;
  }
}

export function storeRef(code: string, now = Date.now()): void {
  if (!CODE.test(code)) return;
  try {
    // First touch: an existing, still-valid code is not replaced by a later link.
    if (readStoredRef(now)) return;
    window.localStorage.setItem(KEY, JSON.stringify({ code, at: now }));
  } catch {
    /* storage blocked — attribution simply doesn't happen */
  }
}

export function ShareRefCapture() {
  const params = useSearchParams();
  const pathname = usePathname();
  const { isLoaded, isSignedIn } = useAuthCompat();
  const ref = params?.get('ref')?.toUpperCase() ?? null;

  useEffect(() => {
    if (ref && pathname?.startsWith('/business/')) storeRef(ref);
  }, [ref, pathname]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    const code = readStoredRef();
    if (!code) return;
    const clear = () => window.localStorage.removeItem(KEY);
    attributeShareArrival(code, browserDeviceId())
      .then(clear)
      .catch((e: unknown) => {
        // A 401 means the session token wasn't ready yet: keep the code for the next render.
        if (!(e instanceof AppApiError && e.status === 401)) clear();
      });
  }, [isLoaded, isSignedIn, ref, pathname]);

  return null;
}
