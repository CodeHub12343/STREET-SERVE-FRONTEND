'use client';

/**
 * ClusterPin — the tap target rendered when individual pins would overlap (Map.tsx groups pins
 * within a screen-px radius at the current zoom). Tapping zooms in until the group separates.
 * Same 48px footprint and ring language as MapPin so clusters read as "several of those".
 *
 * Master spec §5.2: the ring is a category mix — proportional arcs in the members' category hues —
 * so a cluster says "mostly food, one barber" before anyone taps it. Members with no tint (hubs,
 * events) leave their share in the neutral ring colour.
 */
import styled, { useTheme } from 'styled-components';

export interface ClusterPinProps {
  count: number;
  /** Member tints and counts (see MapMarker.tint). */
  mix?: { color: string; count: number }[];
  onClick?: () => void;
}

/** A conic gradient with one arc per tint, in proportion; the remainder uses `rest`. */
export function mixRing(mix: { color: string; count: number }[], total: number, rest: string): string {
  if (total <= 0 || mix.length === 0) return rest;
  let at = 0;
  const stops: string[] = [];
  for (const m of mix) {
    const end = at + (m.count / total) * 360;
    stops.push(`${m.color} ${at.toFixed(1)}deg ${end.toFixed(1)}deg`);
    at = end;
  }
  if (at < 359.9) stops.push(`${rest} ${at.toFixed(1)}deg 360deg`);
  return `conic-gradient(${stops.join(', ')})`;
}

export function ClusterPin({ count, mix = [], onClick }: ClusterPinProps) {
  const theme = useTheme();
  return (
    <Wrap
      type="button"
      onClick={onClick}
      aria-label={`${count} places here — zoom in to expand`}
    >
      <Ring style={{ background: mixRing(mix, count, theme.color.accentSecondary) }}>
        <Core>
          <Count className="tnum">{count}</Count>
        </Core>
      </Ring>
    </Wrap>
  );
}

const Wrap = styled.button`
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0;
`;

const Ring = styled.span`
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  box-shadow:
    0 0 12px ${({ theme }) => `color-mix(in srgb, ${theme.color.accentSecondary} 40%, transparent)`},
    0 2px 8px rgba(0, 0, 0, 0.35);
`;

const Core = styled.span`
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: ${({ theme }) => theme.color.surfaceRaised};
`;

const Count = styled.span`
  font-size: 15px;
  font-weight: 800;
  color: ${({ theme }) => theme.color.textPrimary};
`;
