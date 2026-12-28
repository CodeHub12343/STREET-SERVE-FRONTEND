'use client';

/**
 * Why there are no distances (MASTER spec §5.7). Shown when the user has no real location fix
 * because permission was denied or the lookup failed, so the missing numbers read as "we could
 * not find you", not as a broken list. Distances are never measured from the panned map instead.
 */
import styled from 'styled-components';
import { MapPinOff } from 'lucide-react';
import { useUserLocationStore, useUserPosition } from '@/stores/userLocation.store';

export function LocationNotice() {
  const user = useUserPosition();
  const status = useUserLocationStore((s) => s.status);
  if (user || (status !== 'denied' && status !== 'unavailable')) return null;
  return (
    <Note role="note">
      <MapPinOff size={14} aria-hidden />
      {status === 'denied'
        ? 'Location is off, so distances are hidden. Allow location for this site in your browser settings, then tap Serve Near Me.'
        : 'We couldn’t find your location, so distances are hidden. Tap Serve Near Me to try again.'}
    </Note>
  );
}

const Note = styled.p`
  flex: none;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 0;
  padding: 10px 12px;
  border-radius: ${({ theme }) => theme.radius.control}px;
  background: ${({ theme }) => theme.color.surfaceRaised2};
  color: ${({ theme }) => theme.color.textSecondary};
  font-size: 12px;
  line-height: 1.45;
  svg {
    flex: none;
    margin-top: 2px;
  }
`;
