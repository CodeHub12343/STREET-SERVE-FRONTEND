import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { renderWithTheme } from '@/test/test-utils';
import { useUserLocationStore } from '@/stores/userLocation.store';
import { LocationNotice } from './LocationNotice';

describe('LocationNotice', () => {
  beforeEach(() => {
    useUserLocationStore.setState({
      position: null,
      accuracyM: null,
      fixedAt: null,
      status: 'unknown',
    });
  });

  it('says nothing before location has been asked for', () => {
    const { container } = renderWithTheme(<LocationNotice />);
    expect(container.textContent).toBe('');
  });

  it('explains a denial', () => {
    act(() => useUserLocationStore.getState().setStatus('denied'));
    const { getByRole } = renderWithTheme(<LocationNotice />);
    expect(getByRole('note').textContent).toMatch(/Location is off, so distances are hidden/);
  });

  it('explains a failed lookup', () => {
    act(() => useUserLocationStore.getState().setStatus('unavailable'));
    const { getByRole } = renderWithTheme(<LocationNotice />);
    expect(getByRole('note').textContent).toMatch(/couldn’t find your location/);
  });

  it('disappears once there is a real fix', () => {
    act(() => useUserLocationStore.getState().setFix([-121.89, 37.33], 15));
    const { container } = renderWithTheme(<LocationNotice />);
    expect(container.textContent).toBe('');
  });
});
