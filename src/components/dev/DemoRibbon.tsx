'use client';

/**
 * A persistent, unmissable marker that the screen is showing SAMPLE data.
 *
 * Demo mode (`NEXT_PUBLIC_MAP_DEMO=true`) serves the invented businesses in `src/lib/demo.ts`. Those
 * look exactly like real listings — that is the point of them for development and previews — which
 * is also why they must never be mistaken for real ones. Production builds refuse demo mode
 * outright (`config/demoGuard.mjs`); this ribbon covers every other environment where someone might
 * screenshot a preview and send it on.
 *
 * Not dismissible on purpose: a ribbon you can close is a ribbon that is closed in the screenshot.
 */
import styled from 'styled-components';
import { isMapDemo } from '@/lib/env';

export function DemoRibbon() {
  if (!isMapDemo) return null;
  return (
    <Ribbon role="status" aria-live="polite">
      Demo data — the businesses, distances and prices shown are samples, not real listings.
    </Ribbon>
  );
}

const Ribbon = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 10000;
  padding: 4px 12px;
  padding-top: calc(4px + env(safe-area-inset-top, 0px));
  background: ${({ theme }) => theme.color.statusWarning};
  color: #1a1300;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.3;
  text-align: center;
  pointer-events: none;
`;
