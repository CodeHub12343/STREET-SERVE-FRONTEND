import { describe, expect, it } from 'vitest';
import { figureScale, headingBetween, MAX_QUEUE_DRAWN, prismsOf, sceneFeatures, sunlight, type PlacedFigure } from './streetScene';

const truck: PlacedFigure = { id: 'a', kind: 'truck', color: '#EA580C', lngLat: [-121.88, 37.33], heading: 90, rise: 1 };
const count = (f: Partial<PlacedFigure>) => prismsOf({ ...truck, ...f }).length;

describe('street scene', () => {
  it('draws one person per place in line, and nobody when the line is empty', () => {
    const person = count({ queue: 1 }) - count({ queue: 0 });
    expect(person).toBeGreaterThan(0);
    expect(count({ queue: 3 }) - count({ queue: 0 })).toBe(person * 3);
    expect(count({ queue: 50 })).toBe(count({ queue: MAX_QUEUE_DRAWN }));
  });

  it('draws no line at a truck that is driving', () => {
    expect(count({ queue: 4, driving: true })).toBe(count({ queue: 0, driving: true }));
  });

  it('is real size up close and never smaller', () => {
    expect(figureScale(37.3, 20)).toBe(1);
    expect(figureScale(37.3, 14)).toBeGreaterThan(10);
  });

  it('closes every shape and keeps it beside its own place', () => {
    const { solids } = sceneFeatures([truck], 16);
    for (const f of solids.features) {
      const ring = (f.geometry as GeoJSON.Polygon).coordinates[0]!;
      expect(ring[0]).toEqual(ring[ring.length - 1]);
      for (const [lng, lat] of ring) {
        expect(Math.abs(lng! - -121.88)).toBeLessThan(0.001);
        expect(Math.abs(lat! - 37.33)).toBeLessThan(0.001);
      }
      expect(f.properties!.top).toBeGreaterThan(f.properties!.base as number);
    }
  });

  it('points a moving truck the way it is going', () => {
    expect(headingBetween([0, 0], [0, 1])).toBeCloseTo(0);
    expect(headingBetween([0, 0], [1, 0])).toBeCloseTo(90);
  });

  it('puts the light in the south at noon', () => {
    expect(sunlight(new Date(2026, 5, 1, 12), 'light').position[1]).toBe(180);
  });
});
