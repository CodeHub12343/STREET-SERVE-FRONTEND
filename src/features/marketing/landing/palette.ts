/**
 * Landing palette. Surfaces come from the theme; this file adds the deep navy used for the two dark
 * bands, the brand orange, and the marker colours of the wave-down story.
 */
export const paint = {
  ink: '#14151A',
  white: '#FFFFFF',
  navy: '#0F1B33',
  navyRaised: '#1B2A4A',
  mist: '#B8C4DB',
  /** The brand CTA orange. White on it is 5.1:1. */
  brick: '#C4410C',
  /** Orange as text or line on navy. */
  ember: '#FF8A5B',
  blue: '#1650C4',
  // Wave-down story markers.
  flame: '#FF6B2C',
  sun: '#FFC431',
  mint: '#A8EBD0',
  pink: '#FFB9CC',
} as const;

/** Lighten (amount > 0) or darken (amount < 0) a hex colour, for the sides of a solid. */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const target = amount > 0 ? 255 : 0;
  const t = Math.abs(amount);
  const mix = (c: number) => Math.round(c + (target - c) * t);
  return `#${((1 << 24) | (mix((n >> 16) & 255) << 16) | (mix((n >> 8) & 255) << 8) | mix(n & 255)).toString(16).slice(1)}`;
}
