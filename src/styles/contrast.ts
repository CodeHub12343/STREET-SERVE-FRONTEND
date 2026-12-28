/**
 * WCAG 2.x contrast maths for the design tokens.
 *
 * Used by `contrast.test.ts` to prove every text/surface pairing in both palettes meets AA, so a
 * token edit that makes text unreadable fails CI instead of reaching a screenshot review.
 */

type Rgb = [number, number, number];

/** Parse `#RGB`, `#RRGGBB` or `rgba(r,g,b,a)` into 0–255 channels plus alpha. */
export function parseColor(input: string): { rgb: Rgb; alpha: number } {
  const c = input.trim();
  const hex = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const h = hex[1]!.length === 3 ? [...hex[1]!].map((x) => x + x).join('') : hex[1]!;
    return {
      rgb: [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb,
      alpha: 1,
    };
  }
  const fn = c.match(/^rgba?\(([^)]+)\)$/i);
  if (fn) {
    const parts = fn[1]!.split(',').map((x) => parseFloat(x));
    return { rgb: [parts[0]!, parts[1]!, parts[2]!], alpha: parts[3] ?? 1 };
  }
  throw new Error(`Unsupported colour: ${input}`);
}

/** A translucent colour as it actually appears over an opaque background. */
export function composite(fg: string, bg: string): Rgb {
  const f = parseColor(fg);
  const b = parseColor(bg);
  return f.rgb.map((v, i) => v * f.alpha + b.rgb[i]! * (1 - f.alpha)) as Rgb;
}

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(rgb: Rgb): number {
  return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
}

/** Contrast ratio (1–21) of `fg` drawn over the opaque `bg`. */
export function contrastRatio(fg: string, bg: string): number {
  const a = relativeLuminance(composite(fg, bg));
  const b = relativeLuminance(parseColor(bg).rgb);
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}
