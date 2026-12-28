import { describe, expect, it } from 'vitest';
import { renderWithTheme } from '@/test/test-utils';
import { MapPin, pinLodForZoom } from './MapPin';
import { ClusterPin, mixRing } from './ClusterPin';

describe('pin level of detail (§5.3)', () => {
  it('steps full → compact → dot as the map zooms out', () => {
    expect(pinLodForZoom(15)).toBe('full');
    expect(pinLodForZoom(13)).toBe('full');
    expect(pinLodForZoom(12.9)).toBe('compact');
    expect(pinLodForZoom(11)).toBe('compact');
    expect(pinLodForZoom(10.9)).toBe('dot');
  });

  it.each(['full', 'compact', 'dot'] as const)('%s pin is a named, clickable control', (lod) => {
    const { getByRole, container } = renderWithTheme(
      <MapPin name="Taco Loco" status="parked" lod={lod} visual={{ glyph: 'food-truck', hue: 'orange' }} />,
    );
    expect(getByRole('button', { name: /Taco Loco/ })).toBeTruthy();
    expect(container.querySelector(`[data-lod="${lod}"]`)).not.toBeNull();
  });

  it('a pin with no logo shows its category glyph, never initials', () => {
    const { container } = renderWithTheme(
      <MapPin name="Taco Loco" status="parked" lod="full" visual={{ glyph: 'ice-cream', hue: 'pink' }} />,
    );
    expect(container.querySelector('[data-glyph="ice-cream"]')).not.toBeNull();
    expect(container.textContent).not.toContain('TL');
  });

  it('a selected pin is always drawn in full and says it is selected', () => {
    const { getByRole, container } = renderWithTheme(
      <MapPin name="Taco Loco" status="parked" lod="dot" selected />,
    );
    expect(container.querySelector('[data-lod="full"]')).not.toBeNull();
    expect(getByRole('button', { name: /Taco Loco/ }).getAttribute('aria-pressed')).toBe('true');
  });
});

describe('cluster category mix ring', () => {
  it('splits the ring by member share', () => {
    expect(mixRing([{ color: '#f00', count: 1 }, { color: '#00f', count: 1 }], 2, '#999')).toBe(
      'conic-gradient(#f00 0.0deg 180.0deg, #00f 180.0deg 360.0deg)',
    );
  });

  it('fills the remainder with the neutral colour', () => {
    expect(mixRing([{ color: '#f00', count: 1 }], 4, '#999')).toBe(
      'conic-gradient(#f00 0.0deg 90.0deg, #999 90.0deg 360deg)',
    );
    expect(mixRing([], 3, '#999')).toBe('#999');
  });

  it('labels the cluster with its count', () => {
    const { getByRole } = renderWithTheme(<ClusterPin count={7} />);
    expect(getByRole('button', { name: '7 places here — zoom in to expand' })).toBeTruthy();
  });
});
