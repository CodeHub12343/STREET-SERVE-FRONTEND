'use client';

/**
 * MapPin (docs/13 C-10, docs/06 §2.5) — a business's uploaded logo inside a colored status ring
 * (Driving / Parked / Away-Closed). Driving pins pulse (collapsed under prefers-reduced-motion via
 * GlobalStyle). Away pins desaturate AND shrink. An optional ETA chip sits below. Status is carried
 * by ring color + desaturation + scale + the chip text — never color alone (a11y §2.8).
 *
 * Elevation is per-theme (MAP_REDESIGN_SPECIFICATION §9.5). On the light "Paper" basemap the pin
 * separates via a white knockout ring — a solid halo between the status ring and the map that reads
 * over any land/road/park/water color underneath. The colored glow does nothing on pale land, so it
 * is a dark-mode-only device. A downward tail (§9.1) anchors the pin to its point: a ringed circle
 * with no tail hovers *near* a location; the tail marks *the* location, and connects the ring to the
 * ETA chip below it.
 *
 * Presentational: used both on the Map (as a portal node) and standalone in Storybook.
 *
 * Master spec §5.2–5.3 (Phase 2):
 *  • identity — a verified logo shows with a small category notch dot; with no logo the category
 *    glyph fills the pin on its hue gradient. Never initials: "TL" says nothing about a taco truck.
 *  • level of detail — `full` (logo/glyph, tail, ETA and brand chips), `compact` (a smaller glyph
 *    tile with its status ring, no chips) and `dot` (a category-colour dot with a status edge), so
 *    a zoomed-out map shows where things are without a wall of overlapping avatars.
 *  • selected — scales to 1.15 with the accent glow, so the pin behind an open sheet is findable.
 */
import styled, { css, keyframes } from 'styled-components';
import { Avatar } from '@/components/primitives/Avatar';
import { CategoryGlyph } from '@/components/primitives/CategoryGlyph';
import {
  CATEGORY_HUES,
  FALLBACK_VISUAL,
  type CategoryVisual,
} from '@/lib/map/categoryVisual';

export type PinStatus = 'driving' | 'parked' | 'away';

/**
 * Render order on the map: a live (driving) vendor must never be occluded by a closed one. Map.tsx
 * applies this to each marker's z-index; exported here so the ranking lives beside the visual it
 * ranks (docs §9.3).
 */
export const STATUS_PRIORITY: Record<PinStatus, number> = {
  driving: 30,
  parked: 20,
  away: 10,
};

export type PinLod = 'full' | 'compact' | 'dot';

/**
 * Zoom → level of detail. Spec §5.2 proposes full at ≥ 14; the boundary sits at 13 instead because
 * the map opens at zoom 13.4 (chosen so first paint shows individual businesses), and opening on
 * glyph-only pins would hide every name and ETA on the first screen.
 */
export function pinLodForZoom(zoom: number): PinLod {
  if (zoom >= 13) return 'full';
  if (zoom >= 11) return 'compact';
  return 'dot';
}

export interface MapPinProps {
  name: string;
  logoUrl?: string;
  status: PinStatus;
  /** e.g. "2 min" when live; hidden/replaced by "Closed" for away. */
  etaLabel?: string;
  /**
   * Franchise Phase 1 — brand lockup. When set, the pin shows a small chip under the ETA with
   * the brand name, so two operators of the same brand read as "same operation, two places".
   * `truckLabel` is the operator's own display name ("North truck") when the pin IS an operator;
   * absent for business pins, where the ring already shows the business name.
   */
  brandName?: string | null;
  truckLabel?: string | null;
  /** Category identity (glyph + hue). Absent → the neutral store glyph. */
  visual?: CategoryVisual;
  /** Level of detail for the current zoom; see `pinLodForZoom`. Default `full`. */
  lod?: PinLod;
  /** The pin whose profile is open. Always drawn at full detail. */
  selected?: boolean;
  onClick?: () => void;
}

export function MapPin({
  name,
  logoUrl,
  status,
  etaLabel,
  brandName,
  truckLabel,
  visual = FALLBACK_VISUAL,
  lod = 'full',
  selected = false,
  onClick,
}: MapPinProps) {
  const away = status === 'away';
  const level: PinLod = selected ? 'full' : lod;
  const chip = away ? 'Closed' : etaLabel;
  /**
   * The chip under the pin reads "<brand> · <truck>" when both are set (operator pin), or just
   * "<brand>" when only brand is set (single-truck brand), or nothing when neither — the brand
   * chip is additive and never replaces the primary pin label.
   */
  const brandLine =
    brandName && truckLabel && brandName !== truckLabel
      ? `${brandName} · ${truckLabel}`
      : brandName || null;
  const label = `${name}${brandLine ? `, ${brandLine}` : ''}, ${statusLabel(status)}${chip ? `, ${chip}` : ''}`;

  if (level === 'dot') {
    return (
      <DotButton
        type="button"
        onClick={onClick}
        aria-label={label}
        data-lod="dot"
        $status={status}
        $away={away}
        style={{ background: CATEGORY_HUES[visual.hue].fill }}
      />
    );
  }

  const compact = level === 'compact';
  const inner = compact ? 26 : 42;
  return (
    <Wrap
      type="button"
      onClick={onClick}
      $away={away}
      $selected={selected}
      aria-label={label}
      aria-pressed={selected || undefined}
      data-lod={level}
    >
      <Ring $status={status} $size={compact ? 32 : 48} $selected={selected}>
        {status === 'driving' && <PulseRing aria-hidden />}
        <Inner $away={away} $size={inner}>
          {logoUrl ? (
            <Avatar name={name} src={logoUrl} size={inner - 2} />
          ) : (
            <CategoryGlyph visual={visual} size={inner} shape="circle" />
          )}
        </Inner>
        {/* With a logo, the category still shows: a hue notch on the ring (§9.4). */}
        {logoUrl && !compact ? (
          <Notch aria-hidden style={{ background: CATEGORY_HUES[visual.hue].fill }} />
        ) : null}
      </Ring>
      <Tail $status={status} aria-hidden />
      {!compact && chip ? <Eta className="tnum">{chip}</Eta> : null}
      {!compact && brandLine ? <BrandChip title={brandLine}>{brandLine}</BrandChip> : null}
    </Wrap>
  );
}

function statusLabel(s: PinStatus): string {
  return s === 'driving' ? 'Driving' : s === 'parked' ? 'Parked' : 'Closed';
}

/* transform/opacity only — box-shadow animation is non-composited (Lighthouse audit + LP-2). */
const pulse = keyframes`
  0% { transform: scale(1); opacity: 0.55; }
  70%, 100% { transform: scale(1.5); opacity: 0; }
`;

const Wrap = styled.button<{ $away: boolean; $selected: boolean }>`
  display: grid;
  justify-items: center;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0;
  /* Away vendors shrink as well as desaturate — size is a stronger de-emphasis signal than color,
     and the one the pin field otherwise wasn't using (§9.3). Marker anchor is center, so scaling
     from the center keeps the pin fixed on its point. */
  transform: ${({ $away, $selected }) => ($selected ? 'scale(1.15)' : $away ? 'scale(0.8)' : 'none')};
  transform-origin: center top;
  transition: transform ${({ theme }) => theme.motion.standard}ms ${({ theme }) => theme.motion.easeOut};
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;
const Ring = styled.div<{ $status: PinStatus; $size: number; $selected: boolean }>`
  --ring: ${({ theme, $status }) => theme.status($status)};
  /* Driving pins glow cyan in the dark theme: neon marks live things only (§4.1, §5.2). */
  --ring-glow: ${({ theme, $status }) =>
    `color-mix(in srgb, ${$status === 'driving' && theme.mode === 'dark' ? theme.color.glowLive : theme.status($status)} 55%, transparent)`};
  position: relative;
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--ring);
  /* Per-theme elevation (§9.5). Light: a 3px white knockout guarantees separation from ANY basemap
     color, plus a soft contact + ambient shadow. Dark: the colored glow that reads as depth on ink
     and is invisible on Paper. */
  box-shadow: ${({ theme }) =>
    theme.mode === 'light'
      ? `0 0 0 3px color-mix(in srgb, ${theme.color.surfaceRaised} 90%, transparent),
         0 2px 6px rgba(0, 0, 0, 0.14),
         0 6px 16px -4px rgba(0, 0, 0, 0.1)`
      : `0 0 14px var(--ring-glow), 0 2px 8px rgba(0, 0, 0, 0.45)`};
  ${({ $selected, theme }) =>
    $selected
      ? css`
          outline: 3px solid color-mix(in srgb, ${theme.color.glowAccent} 70%, transparent);
          outline-offset: 2px;
        `
      : ''}
`;

/** Category notch on a logo pin: a small hue dot at the ring's lower right. */
const Notch = styled.span`
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid ${({ theme }) => theme.color.surfaceRaised};
`;

/** Zoomed-out pin: a category-colour dot edged in its status colour. 24px hit area around 12px. */
const DotButton = styled.button<{ $status: PinStatus; $away: boolean }>`
  width: 12px;
  height: 12px;
  padding: 0;
  border-radius: 50%;
  border: 2px solid ${({ theme, $status }) => theme.status($status)};
  box-shadow: 0 0 0 2px ${({ theme }) => theme.color.surfaceRaised};
  opacity: ${({ $away }) => ($away ? 0.55 : 1)};
  cursor: pointer;
  position: relative;
  &::after {
    content: '';
    position: absolute;
    inset: -8px;
  }
`;

const PulseRing = styled.span`
  position: absolute;
  inset: -2px;
  border-radius: 50%;
  background: var(--ring-glow);
  animation: ${pulse} 2.4s cubic-bezier(0.2, 0, 0, 1) infinite;
  pointer-events: none;
`;
const Inner = styled.div<{ $away: boolean; $size: number }>`
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
  border-radius: 50%;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: ${({ theme }) => theme.color.surfaceRaised};
  filter: ${({ $away }) => ($away ? 'saturate(0.25) opacity(0.55)' : 'none')};
`;
/**
 * Downward tail in the ring color — the tip is the anchored point, the base tucks under the ring.
 * Rendered with a CSS triangle so it inherits no photographic content. A theme-aware drop-shadow
 * keeps its edge legible over the basemap (the ring's white knockout can't wrap a 0×0 element).
 */
const Tail = styled.span<{ $status: PinStatus }>`
  width: 0;
  height: 0;
  margin-top: -2px;
  border-left: 5px solid transparent;
  border-right: 5px solid transparent;
  border-top: 6px solid ${({ theme, $status }) => theme.status($status)};
  ${({ theme }) =>
    theme.mode === 'light'
      ? css`
          filter: drop-shadow(0 1px 0.5px rgba(0, 0, 0, 0.16));
        `
      : css`
          filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.45));
        `}
`;
const Eta = styled.span`
  margin-top: 5px;
  font-size: 11px;
  font-weight: 800;
  padding: 1px 7px;
  border-radius: ${({ theme }) => theme.radius.pill}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  color: ${({ theme }) => theme.color.textPrimary};
  /* Light gets a hairline + soft lift (a heavy black shadow smudges on Paper); dark keeps the lift. */
  box-shadow: ${({ theme }) =>
    theme.mode === 'light'
      ? '0 0 0 1px rgba(0, 0, 0, 0.06), 0 1px 3px rgba(0, 0, 0, 0.12)'
      : '0 1px 4px rgba(0, 0, 0, 0.3)'};
  white-space: nowrap;
`;

/**
 * Franchise Phase 1 — the brand/truck line under the pin. Visually subordinate to the ETA chip
 * (smaller type, muted color) so the primary pin label stays dominant and two operator pins of
 * the same brand are still distinguishable at a glance.
 */
const BrandChip = styled.span`
  margin-top: 2px;
  max-width: 160px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 10px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: ${({ theme }) => theme.radius.pill}px;
  background: ${({ theme }) => theme.color.surfaceRaised2};
  color: ${({ theme }) => theme.color.textSecondary};
`;
