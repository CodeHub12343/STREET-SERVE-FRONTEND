import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast';
import { palette, type ThemeMode } from './tokens';

/**
 * WCAG AA for the token pairs the UI actually uses (master spec §4.2: "validate with the contrast
 * tests"). Text tokens must reach 4.5:1 on every surface they can sit on. The FILL tokens
 * (`accentPrimary`, `statusDanger`) are not text colours — their `…Text` siblings are.
 */
const TEXT_TOKENS = [
  'textPrimary',
  'textSecondary',
  'textTertiary',
  'accentPrimaryText',
  'accentSecondary',
  'statusDangerText',
] as const;
const SURFACES = ['surfaceBase', 'surfaceRaised', 'surfaceRaised2'] as const;
const MODES: ThemeMode[] = ['dark', 'light'];

describe('token contrast (WCAG AA)', () => {
  for (const mode of MODES) {
    const c = palette[mode];
    for (const text of TEXT_TOKENS) {
      for (const surface of SURFACES) {
        it(`${mode}: ${text} on ${surface} ≥ 4.5:1`, () => {
          expect(contrastRatio(c[text], c[surface])).toBeGreaterThanOrEqual(4.5);
        });
      }
    }
    it(`${mode}: white text on the orange CTA fill ≥ 4.5:1`, () => {
      expect(contrastRatio('#FFFFFF', c.accentPrimary)).toBeGreaterThanOrEqual(4.5);
    });
    it(`${mode}: card edges are visible (line ≥ 1.2:1 against the page)`, () => {
      expect(contrastRatio(c.line2, c.surfaceBase)).toBeGreaterThanOrEqual(1.2);
    });
  }

  it('dark surfaces are navy-charcoal, not near-black (the "too dark" fix)', () => {
    // Every elevation step must be lighter than the old #0E0F12 base and step up in order.
    const lum = (hex: string) => contrastRatio(hex, '#000000');
    const d = palette.dark;
    expect(lum(d.surfaceBase)).toBeGreaterThan(lum('#0E0F12'));
    expect(lum(d.surfaceRaised)).toBeGreaterThan(lum(d.surfaceBase));
    expect(lum(d.surfaceRaised2)).toBeGreaterThan(lum(d.surfaceRaised));
  });
});

describe('contrast maths', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
  });
  it('composites translucent colours over the background', () => {
    expect(contrastRatio('rgba(0,0,0,0)', '#FFFFFF')).toBeCloseTo(1, 5);
    expect(contrastRatio('rgba(0,0,0,1)', '#FFFFFF')).toBeCloseTo(21, 5);
  });
});
