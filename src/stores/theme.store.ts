/**
 * Theme override (STATE_MANAGEMENT.md §5). Default follows system; user can force dark/light
 * (docs/06 §2.7). Persisted so the choice survives reloads.
 *
 * `routeDefault` is NOT persisted: it is what the current section of the site prefers when the
 * user has not chosen (marketing pages open light — master spec §4.1). An explicit choice always
 * wins over it.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ThemeMode } from '@/styles/tokens';

export type ThemePreference = 'system' | 'dark' | 'light';

interface ThemeState {
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
  routeDefault: ThemeMode | null;
  setRouteDefault: (m: ThemeMode | null) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      preference: 'system',
      setPreference: (preference) => set({ preference }),
      routeDefault: null,
      setRouteDefault: (routeDefault) => set({ routeDefault }),
    }),
    { name: 'ss-theme', partialize: (s) => ({ preference: s.preference }) },
  ),
);

/** The one resolution rule, shared by the provider and the route-default wrapper. */
export function resolveThemeMode(
  preference: ThemePreference,
  routeDefault: ThemeMode | null,
  system: ThemeMode,
): ThemeMode {
  if (preference !== 'system') return preference;
  return routeDefault ?? system;
}
