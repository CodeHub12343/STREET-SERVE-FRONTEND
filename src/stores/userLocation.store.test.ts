import { beforeEach, describe, expect, it } from 'vitest';
import { DISTANCE_UNAVAILABLE, distanceLabel } from '@/lib/geo';
import { freshUserPosition, USER_FIX_MAX_AGE_MS, useUserLocationStore } from './userLocation.store';

describe('user location is the only origin a distance is shown from (§5.4)', () => {
  beforeEach(() => {
    useUserLocationStore.setState({ position: null, accuracyM: null, fixedAt: null, status: 'unknown' });
  });

  it('with no fix, a distance is never shown', () => {
    expect(distanceLabel(null, [-121.89, 37.33])).toBe(DISTANCE_UNAVAILABLE);
  });

  it('with a fix, the distance is measured from the user', () => {
    // ~1.1 km due north.
    expect(distanceLabel([-121.89, 37.33], [-121.89, 37.34])).toBe('1.1 km');
    expect(distanceLabel([-121.89, 37.33], [-121.89, 37.331])).toBe('111 m');
  });

  it('a stale fix stops counting as the user’s position', () => {
    const at = 1_000_000;
    useUserLocationStore.getState().setFix([-121.89, 37.33], 20, at);
    const s = useUserLocationStore.getState();
    expect(freshUserPosition(s, at + 1000)).toEqual([-121.89, 37.33]);
    expect(freshUserPosition(s, at + USER_FIX_MAX_AGE_MS + 1)).toBeNull();
  });

  it('a denial clears any earlier position', () => {
    useUserLocationStore.getState().setFix([-121.89, 37.33], 20);
    useUserLocationStore.getState().setStatus('denied');
    const s = useUserLocationStore.getState();
    expect(s.status).toBe('denied');
    expect(s.position).toBeNull();
    expect(freshUserPosition(s)).toBeNull();
  });
});
