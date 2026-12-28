'use client';

/**
 * A flight of 3D blocks used as a package picker: one block per tier, its price on the face, the
 * chosen one lifted. It is a tablist; the caller renders the panel and names it with `panelId`.
 */
import { useRef } from 'react';
import styled from 'styled-components';
import { shortPrice } from '../../sponsor/catalogue';
import { paint, shade } from '../palette';
import { display } from './type';

/** Unselected blocks. White on it is 8:1. */
const STONE = '#34486F';

export interface PriceStepsProps {
  tiers: { slug: string; name: string; priceCents: number }[];
  active: number;
  onChange: (i: number) => void;
  label: string;
  /** Read after the price, e.g. "a year". */
  period: string;
  panelId: string;
}

export function PriceSteps({ tiers, active, onChange, label, period, panelId }: PriceStepsProps) {
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: React.KeyboardEvent) => {
    const n = tiers.length;
    const next =
      e.key === 'ArrowRight'
        ? (active + 1) % n
        : e.key === 'ArrowLeft'
          ? (active - 1 + n) % n
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? n - 1
              : null;
    if (next === null) return;
    e.preventDefault();
    onChange(next);
    tabs.current[next]?.focus();
  };

  return (
    <Steps role="tablist" aria-label={label} onKeyDown={onKeyDown} $n={tiers.length}>
      {tiers.map((t, i) => {
        const c = i === active ? paint.brick : STONE;
        return (
          <Step
            key={t.slug}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${panelId}-${t.slug}`}
            aria-selected={i === active}
            aria-controls={panelId}
            aria-label={`${t.name}, ${shortPrice(t.priceCents)} ${period}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => onChange(i)}
            style={
              {
                '--h': `${34 + (i * 66) / Math.max(1, tiers.length - 1)}%`,
                '--c': c,
                '--side': shade(c, -0.28),
                '--top': shade(c, 0.32),
              } as React.CSSProperties
            }
          >
            <span>{shortPrice(t.priceCents)}</span>
          </Step>
        );
      })}
    </Steps>
  );
}

const Steps = styled.div<{ $n: number }>`
  --deep: 13px;
  display: grid;
  grid-template-columns: repeat(${({ $n }) => $n}, 1fr);
  align-items: end;
  height: 270px;
  padding: 26px var(--deep) 0 0;
  ${({ theme }) => theme.media.md} {
    --deep: 26px;
    height: 430px;
  }
`;

/* An oblique block: the front is the button, ::before its top and ::after its right side. */
const Step = styled.button`
  position: relative;
  height: var(--h);
  padding: 12px 0;
  border: 0;
  background: linear-gradient(rgba(255, 255, 255, 0.1), rgba(0, 0, 0, 0.16)), var(--c);
  color: ${paint.white};
  display: grid;
  align-items: start;
  justify-items: center;
  cursor: pointer;
  transition: transform 380ms cubic-bezier(0.2, 1.3, 0.4, 1);
  span {
    ${display}
    font-size: clamp(13px, 3.8vw, 30px);
  }
  &::before,
  &::after {
    content: '';
    position: absolute;
  }
  &::before {
    left: 0;
    right: 0;
    bottom: 100%;
    height: var(--deep);
    background: var(--top);
    transform: skewX(-45deg);
    transform-origin: 0 100%;
  }
  &::after {
    left: 100%;
    top: 0;
    bottom: 0;
    width: var(--deep);
    background: var(--side);
    transform: skewY(-45deg);
    transform-origin: 0 0;
  }
  &[aria-selected='true'] {
    z-index: 1;
    transform: translateY(-16px);
  }
  /* Clear of the lifted block's side, which overlaps this one. */
  &[aria-selected='true'] + & span {
    translate: 5px 0;
  }
  @media (hover: hover) {
    &:hover:not([aria-selected='true']) {
      transform: translateY(-7px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;
