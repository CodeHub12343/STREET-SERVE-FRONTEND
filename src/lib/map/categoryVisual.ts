/**
 * Category markers (master spec §5.3) — what a business looks like on the map and in lists.
 *
 * The backend resolves every category to a `{ glyph, hue }` from two closed vocabularies
 * (`catalog/categoryVisuals.ts`) and serves it on each pin and on `/catalog/categories`. This file
 * is the drawing side of the same vocabularies: one Lucide icon per glyph, one contrast-checked
 * colour pair per hue. Anything unknown — an older API, a seller pin with no category — falls back
 * to the neutral store glyph, never to initials.
 */
import {
  Accessibility,
  Bike,
  BookOpen,
  Brush,
  Car,
  CarTaxiFront,
  Coffee,
  CupSoda,
  Droplets,
  Flame,
  Gem,
  Gift,
  HandCoins,
  HandHeart,
  IceCreamCone,
  KeyRound,
  LifeBuoy,
  Music,
  Package,
  Palette,
  PartyPopper,
  PawPrint,
  Scissors,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  SprayCan,
  Sprout,
  Stamp,
  Store,
  Trees,
  Truck,
  UtensilsCrossed,
  Warehouse,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

export const CATEGORY_GLYPH_ICONS = {
  'food-truck': Truck,
  utensils: UtensilsCrossed,
  'ice-cream': IceCreamCone,
  flame: Flame,
  juice: CupSoda,
  coffee: Coffee,
  wrench: Wrench,
  sparkles: Sparkles,
  car: Car,
  scissors: Scissors,
  brush: Brush,
  paw: PawPrint,
  bike: Bike,
  smartphone: Smartphone,
  key: KeyRound,
  stamp: Stamp,
  music: Music,
  package: Package,
  'spray-can': SprayCan,
  trees: Trees,
  droplets: Droplets,
  'life-buoy': LifeBuoy,
  shirt: Shirt,
  palette: Palette,
  book: BookOpen,
  'hand-heart': HandHeart,
  'hand-coins': HandCoins,
  gem: Gem,
  'shopping-bag': ShoppingBag,
  sprout: Sprout,
  taxi: CarTaxiFront,
  'taxi-accessible': Accessibility,
  hub: Warehouse,
  event: PartyPopper,
  giveaway: Gift,
  store: Store,
} as const satisfies Record<string, LucideIcon>;

export type CategoryGlyph = keyof typeof CATEGORY_GLYPH_ICONS;

/**
 * Hue swatches. The glyph is drawn white on a gradient from `fill` to `fillTo`; both stops reach
 * ≥ 3:1 against white (WCAG 1.4.11, graphical objects) — pinned by `categoryVisual.test.ts`. One
 * set serves both themes: the pin carries its own knockout/glow per theme (MapPin), so the swatch
 * does not have to change with the basemap.
 */
export const CATEGORY_HUES = {
  orange: { fill: '#EA580C', fillTo: '#C2410C' },
  amber: { fill: '#D97706', fillTo: '#B45309' },
  rose: { fill: '#E11D48', fillTo: '#BE123C' },
  pink: { fill: '#DB2777', fillTo: '#BE185D' },
  violet: { fill: '#7C3AED', fillTo: '#6D28D9' },
  indigo: { fill: '#4F46E5', fillTo: '#4338CA' },
  sky: { fill: '#0284C7', fillTo: '#0369A1' },
  teal: { fill: '#0D9488', fillTo: '#0F766E' },
  green: { fill: '#16A34A', fillTo: '#15803D' },
  slate: { fill: '#475569', fillTo: '#334155' },
} as const;

export type CategoryHue = keyof typeof CATEGORY_HUES;

export interface CategoryVisual {
  glyph: CategoryGlyph;
  hue: CategoryHue;
}

export const FALLBACK_VISUAL: CategoryVisual = { glyph: 'store', hue: 'slate' };

/** The backend's per-tab defaults (TAB_DEFAULT_VISUALS), for data that carries only a tab. */
export const TAB_VISUALS: Record<string, CategoryVisual> = {
  food: { glyph: 'utensils', hue: 'orange' },
  coffee: { glyph: 'coffee', hue: 'amber' },
  services: { glyph: 'wrench', hue: 'sky' },
  shopping: { glyph: 'shopping-bag', hue: 'violet' },
  more: { glyph: 'store', hue: 'slate' },
};

/** Narrow an untrusted API value to a drawable visual; unknown parts fall back field by field. */
export function categoryVisual(raw: unknown): CategoryVisual {
  if (!raw || typeof raw !== 'object') return FALLBACK_VISUAL;
  const r = raw as { glyph?: unknown; hue?: unknown };
  return {
    glyph:
      typeof r.glyph === 'string' && r.glyph in CATEGORY_GLYPH_ICONS
        ? (r.glyph as CategoryGlyph)
        : FALLBACK_VISUAL.glyph,
    hue:
      typeof r.hue === 'string' && r.hue in CATEGORY_HUES
        ? (r.hue as CategoryHue)
        : FALLBACK_VISUAL.hue,
  };
}

export function hueGradient(hue: CategoryHue): string {
  const h = CATEGORY_HUES[hue];
  return `linear-gradient(145deg, ${h.fill}, ${h.fillTo})`;
}
