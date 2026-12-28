/**
 * A category glyph in its futuristic tile (master spec §4.4): the icon in a rounded tile with a
 * hue gradient and an inner hairline. Used by map pins, result rows and business cards so a
 * category looks the same everywhere it appears.
 */
import styled from 'styled-components';
import {
  CATEGORY_GLYPH_ICONS,
  hueGradient,
  type CategoryVisual,
} from '@/lib/map/categoryVisual';

export interface CategoryGlyphProps {
  visual: CategoryVisual;
  /** Tile edge in px. The icon is drawn at ~55% of it. */
  size?: number;
  /** `circle` for pins, `tile` (rounded square) for rows and cards. */
  shape?: 'circle' | 'tile';
  /** Accessible name, e.g. "Food truck". Omit when visible text already names the category. */
  label?: string;
  className?: string;
}

export function CategoryGlyph({
  visual,
  size = 40,
  shape = 'tile',
  label,
  className,
}: CategoryGlyphProps) {
  const Glyph = CATEGORY_GLYPH_ICONS[visual.glyph];
  return (
    <Tile
      className={className}
      $size={size}
      $shape={shape}
      style={{ background: hueGradient(visual.hue) }}
      data-glyph={visual.glyph}
      data-hue={visual.hue}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <Glyph size={Math.round(size * 0.55)} strokeWidth={1.75} color="#FFFFFF" focusable={false} aria-hidden />
    </Tile>
  );
}

const Tile = styled.span<{ $size: number; $shape: 'circle' | 'tile' }>`
  flex: none;
  display: inline-grid;
  place-items: center;
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
  border-radius: ${({ $shape, $size }) => ($shape === 'circle' ? '50%' : `${Math.round($size * 0.3)}px`)};
  /* Inner hairline + top sheen: reads as a lit glass tile rather than a flat swatch. */
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.22),
    inset 0 1px 0 rgba(255, 255, 255, 0.28);
`;
