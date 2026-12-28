/**
 * Every page the site tells search engines about must open without signing in.
 *
 * Found in Phase 5: `/ice-cream-giveaway` was listed in the sitemap and linked from postcards and
 * the landing page, but the auth middleware did not list it as public, so every visitor was sent
 * to the sign-in screen. Unit tests render components directly and never pass through middleware,
 * so nothing noticed. This reads the middleware's public list and checks the public paths against
 * it the way `createRouteMatcher` does (full-path match, `(.*)` as a wildcard).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { INDEXABLE_PATHS } from '@/lib/site';

const src = readFileSync(join(__dirname, '..', 'middleware.ts'), 'utf8');
const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const block = /createRouteMatcher\(\[([\s\S]*?)\]\)/.exec(code)?.[1] ?? '';
const patterns = [...block.matchAll(/'(\/[^']*)'/g)].map((m) => m[1]!);
const WILD = '\u0000';
const matchers = patterns.map(
  (p) =>
    new RegExp(
      `^${p
        .split('(.*)')
        .join(WILD)
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        .split(WILD)
        .join('.*')}$`,
    ),
);
const isPublic = (path: string) => matchers.some((re) => re.test(path));

describe('public pages are public', () => {
  it('reads a real list from the middleware', () => {
    expect(patterns.length).toBeGreaterThan(5);
    expect(isPublic('/vendor')).toBe(false);
    expect(isPublic('/admin/campaigns')).toBe(false);
  });

  it.each([...INDEXABLE_PATHS])('%s opens without signing in', (path) => {
    expect(isPublic(path)).toBe(true);
  });

  it('the public ride-fund dashboard opens without signing in', () => {
    expect(isPublic('/impact/rides')).toBe(true);
  });

  it('a registrant’s pass link opens without signing in', () => {
    expect(isPublic('/ice-cream-giveaway/pass/ABCDE12345')).toBe(true);
  });

  /** Phase 9 — the sitemap's dynamic entries must open signed out too, or it lists sign-in walls. */
  it.each(['/near/sunnyvale/coffee-carts', '/business/65a1b2c3d4e5f6a7b8c9d0e1', '/sponsor/p/clean-air-co'])(
    'sitemap page %s opens without signing in',
    (path) => {
      expect(isPublic(path)).toBe(true);
    },
  );
});
