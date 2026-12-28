/**
 * The user's own position — deliberately separate from the map viewport (MASTER spec §5.4).
 *
 * Distances used to be measured from the viewport centre, so panning the map changed how far away
 * a business "was". That is a fabricated distance. This store holds only a real geolocation fix;
 * when there is none, the UI says "Distance unavailable" instead of guessing.
 *
 * Not persisted: a position from a previous session is not where the user is now.
 */
import { create } from 'zustand';
import type { LngLat } from '@/types';

/** A fix older than this is no longer shown as the user's distance. */
export const USER_FIX_MAX_AGE_MS = 10 * 60_000;

export type LocationStatus = 'unknown' | 'granted' | 'denied' | 'unavailable';

interface UserLocationState {
  position: LngLat | null;
  accuracyM: number | null;
  fixedAt: number | null;
  status: LocationStatus;
  setFix: (position: LngLat, accuracyM: number, at?: number) => void;
  setStatus: (status: Exclude<LocationStatus, 'granted'>) => void;
}

export const useUserLocationStore = create<UserLocationState>()((set) => ({
  position: null,
  accuracyM: null,
  fixedAt: null,
  status: 'unknown',
  setFix: (position, accuracyM, at = Date.now()) =>
    set({ position, accuracyM, fixedAt: at, status: 'granted' }),
  // A denial or failure keeps no stale position around to measure from.
  setStatus: (status) => set({ status, position: null, accuracyM: null, fixedAt: null }),
}));

/** The position to measure distances from, or null when there is no fresh real fix. */
export function freshUserPosition(
  s: Pick<UserLocationState, 'position' | 'fixedAt'>,
  now = Date.now(),
): LngLat | null {
  if (!s.position || s.fixedAt == null) return null;
  return now - s.fixedAt <= USER_FIX_MAX_AGE_MS ? s.position : null;
}

/** Subscribe to the fresh position (re-evaluated whenever the store changes). */
export function useUserPosition(): LngLat | null {
  return useUserLocationStore((s) => freshUserPosition(s));
}
