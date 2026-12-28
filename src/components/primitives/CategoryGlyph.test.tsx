import { describe, expect, it } from 'vitest';
import { renderWithTheme } from '@/test/test-utils';
import { CategoryGlyph } from '@/components/primitives/CategoryGlyph';
import { Icon, ICONS, type IconName } from '@/components/primitives/Icon';
import { contrastRatio } from '@/styles/contrast';
import {
  CATEGORY_GLYPH_ICONS,
  CATEGORY_HUES,
  categoryVisual,
  type CategoryGlyph as Glyph,
  type CategoryHue,
} from '@/lib/map/categoryVisual';

/**
 * "Make sure all icons will show" — every icon and category glyph the UI can name renders a real
 * <svg> with drawn content (not an empty box), and every hue keeps a white glyph legible.
 */

/** The backend's closed vocabularies (catalog/categoryVisuals.ts). The two must match exactly. */
const BACKEND_GLYPHS = [
  'food-truck', 'utensils', 'ice-cream', 'flame', 'juice', 'coffee', 'wrench', 'sparkles', 'car',
  'scissors', 'brush', 'paw', 'bike', 'smartphone', 'key', 'stamp', 'music', 'package', 'spray-can',
  'trees', 'droplets', 'life-buoy', 'shirt', 'palette', 'book', 'hand-heart', 'hand-coins', 'gem',
  'shopping-bag', 'sprout', 'taxi', 'taxi-accessible', 'hub', 'event', 'giveaway', 'store',
];
const BACKEND_HUES = ['orange', 'amber', 'rose', 'pink', 'violet', 'indigo', 'sky', 'teal', 'green', 'slate'];

function drawn(svg: SVGElement | null): boolean {
  return !!svg && svg.querySelectorAll('path, circle, rect, line, polyline, polygon, ellipse').length > 0;
}

describe('icon rendering', () => {
  it.each(Object.keys(ICONS) as IconName[])('Icon "%s" renders a drawn svg', (name) => {
    const { container } = renderWithTheme(<Icon name={name} />);
    const svg = container.querySelector('svg');
    expect(drawn(svg)).toBe(true);
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  it.each(Object.keys(CATEGORY_GLYPH_ICONS) as Glyph[])('category glyph "%s" renders a drawn svg', (glyph) => {
    const { container } = renderWithTheme(<CategoryGlyph visual={{ glyph, hue: 'sky' }} />);
    expect(drawn(container.querySelector('svg'))).toBe(true);
  });

  it('a labelled glyph is announced; an unlabelled one is hidden', () => {
    const { getByRole, container } = renderWithTheme(
      <>
        <CategoryGlyph visual={{ glyph: 'ice-cream', hue: 'pink' }} label="Dessert truck" />
        <CategoryGlyph visual={{ glyph: 'coffee', hue: 'amber' }} />
      </>,
    );
    expect(getByRole('img', { name: 'Dessert truck' })).toBeInTheDocument();
    expect(container.querySelectorAll('[aria-hidden="true"][data-glyph="coffee"]')).toHaveLength(1);
  });
});

describe('category vocabulary', () => {
  it('matches the backend vocabularies exactly', () => {
    expect(Object.keys(CATEGORY_GLYPH_ICONS).sort()).toEqual([...BACKEND_GLYPHS].sort());
    expect(Object.keys(CATEGORY_HUES).sort()).toEqual([...BACKEND_HUES].sort());
  });

  it.each(Object.keys(CATEGORY_HUES) as CategoryHue[])('hue "%s" keeps a white glyph ≥ 3:1', (hue) => {
    expect(contrastRatio('#FFFFFF', CATEGORY_HUES[hue].fill)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio('#FFFFFF', CATEGORY_HUES[hue].fillTo)).toBeGreaterThanOrEqual(3);
  });

  it('narrows untrusted values, falling back field by field to the store glyph', () => {
    expect(categoryVisual({ glyph: 'coffee', hue: 'amber' })).toEqual({ glyph: 'coffee', hue: 'amber' });
    expect(categoryVisual({ glyph: 'skull', hue: 'amber' })).toEqual({ glyph: 'store', hue: 'amber' });
    expect(categoryVisual({ glyph: 'coffee', hue: '#f00' })).toEqual({ glyph: 'coffee', hue: 'slate' });
    expect(categoryVisual(null)).toEqual({ glyph: 'store', hue: 'slate' });
  });
});
