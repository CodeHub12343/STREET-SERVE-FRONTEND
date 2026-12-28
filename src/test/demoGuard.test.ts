import { describe, expect, it } from 'vitest';
import { assertNoDemoInProduction } from '../../config/demoGuard.mjs';

describe('production demo-mode guard', () => {
  it('fails a Vercel production build with demo mode on', () => {
    expect(() =>
      assertNoDemoInProduction({ NEXT_PUBLIC_MAP_DEMO: 'true', VERCEL_ENV: 'production' }),
    ).toThrow(/NEXT_PUBLIC_MAP_DEMO=true in a production build/);
  });

  it('fails a non-Vercel production build with demo mode on', () => {
    expect(() =>
      assertNoDemoInProduction({ NEXT_PUBLIC_MAP_DEMO: 'true', DEPLOY_ENV: 'production' }),
    ).toThrow();
  });

  it('allows demo mode on preview and local builds', () => {
    expect(assertNoDemoInProduction({ NEXT_PUBLIC_MAP_DEMO: 'true', VERCEL_ENV: 'preview' })).toEqual({
      demo: true,
      production: false,
    });
    expect(assertNoDemoInProduction({ NEXT_PUBLIC_MAP_DEMO: 'true' }).production).toBe(false);
  });

  it('allows production builds with demo mode off or unset', () => {
    expect(() => assertNoDemoInProduction({ VERCEL_ENV: 'production' })).not.toThrow();
    expect(() =>
      assertNoDemoInProduction({ NEXT_PUBLIC_MAP_DEMO: 'false', VERCEL_ENV: 'production' }),
    ).not.toThrow();
  });
});
