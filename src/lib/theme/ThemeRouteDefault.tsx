'use client';

/**
 * A section of the site saying which theme it opens in when the user has not chosen one.
 *
 * The marketing pages open light (master spec §4.1: the client found the site "too dark", and
 * public pages are read on bright phone screens). An explicit choice from the header toggle or
 * Settings always wins.
 *
 * Two halves, so there is no dark flash:
 *  • it registers the default with the theme store on mount, so the root provider (body
 *    background, `data-theme`, portals) switches too;
 *  • until then — including the server render — it wraps its subtree in the light theme itself,
 *    so the HTML a visitor receives is already light.
 * It does not read the URL: the layout that renders it is the declaration.
 */
import { useEffect, type ReactNode } from 'react';
import { ThemeProvider as SCThemeProvider } from 'styled-components';
import { darkTheme, lightTheme } from '@/styles/theme';
import { resolveThemeMode, useThemeStore } from '@/stores/theme.store';
import type { ThemeMode } from '@/styles/tokens';

export function ThemeRouteDefault({ mode, children }: { mode: ThemeMode; children: ReactNode }) {
  const preference = useThemeStore((s) => s.preference);
  const setRouteDefault = useThemeStore((s) => s.setRouteDefault);

  useEffect(() => {
    setRouteDefault(mode);
    return () => setRouteDefault(null);
  }, [mode, setRouteDefault]);

  // `system` stands in for the OS value: with no explicit choice the route default decides anyway.
  const resolved = resolveThemeMode(preference, mode, mode);
  return (
    <SCThemeProvider theme={resolved === 'light' ? lightTheme : darkTheme}>{children}</SCThemeProvider>
  );
}
