'use client';

/** Page-level pieces shared by the public feature pages: the coloured opening band and scroll travel. */
import { useRef, type RefObject } from 'react';
import styled from 'styled-components';
import { clamp, useScrollRect } from './hooks';
import { display, Wrap } from './type';

/**
 * Writes the element's journey through the viewport to a CSS variable, 0 as its top enters the lower
 * part of the screen and 1 once it has scrolled past. Never runs under reduced motion, so the
 * variable's CSS default must be the finished state.
 */
export function useTravel<T extends HTMLElement>(name = '--p', line = 0.7): RefObject<T> {
  const ref = useRef<T>(null);
  useScrollRect(ref, (rect, vh) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    ref.current?.style.setProperty(name, String(clamp((vh * line - rect.top) / rect.height)));
  });
  return ref;
}

export const Band = styled.header<{ $bg: string; $ink: string }>`
  overflow-x: clip;
  padding: 40px 0 56px;
  background: ${({ $bg }) => $bg};
  color: ${({ $ink }) => $ink};
  ${({ theme }) => theme.media.md} {
    padding: 84px 0 96px;
  }
`;

export const BandInner = styled(Wrap)`
  display: grid;
  gap: 18px;
`;

export const H1 = styled.h1`
  ${display}
  font-size: clamp(44px, 13vw, 104px);
  line-height: 0.94;
  text-wrap: balance;
  overflow-wrap: break-word;
`;

/** Section heading one step under the landing H2, for pages with many sections. */
export const H2s = styled.h2`
  ${display}
  font-size: clamp(30px, 8vw, 54px);
  text-wrap: balance;
`;

export const Body = styled.p`
  max-width: 62ch;
  font-size: 17px;
  line-height: 1.55;
  color: ${({ theme }) => theme.color.textSecondary};
  text-wrap: pretty;
`;
