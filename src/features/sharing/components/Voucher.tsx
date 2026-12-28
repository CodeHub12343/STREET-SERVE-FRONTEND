'use client';

/** Pieces both sides of sharing rewards use: the promotion as a voucher, and what its links led to. */
import { useRef, type ReactNode } from 'react';
import styled from 'styled-components';
import { clamp, useScrollRect } from '@/features/marketing/landing/kit/hooks';
import { display } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
import { formatCents } from '@/lib/money';
import type { PromotionType } from '../sharing.api';

/** One colour per kind of promotion, so a feed can be read at a glance. */
export const TYPE_PAINT: Record<PromotionType, { bg: string; ink: string }> = {
  going_live: { bg: paint.brick, ink: paint.white },
  popup: { bg: paint.blue, ink: paint.white },
  special_offer: { bg: paint.sun, ink: paint.ink },
  giveaway: { bg: paint.pink, ink: paint.ink },
  event: { bg: paint.mint, ink: paint.ink },
  announcement: { bg: paint.navy, ink: paint.white },
};

/** A voucher that lies back as it enters from below and stands up as it reaches the middle. */
export function Voucher({
  type,
  amountCents,
  lead,
  terms,
  children,
}: {
  type: PromotionType;
  amountCents: number;
  /** Small line above the amount. */
  lead: string;
  /** What has to happen, under the amount. */
  terms: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollRect(ref, (rect, vh) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rise = clamp((vh - rect.top) / (vh * 0.45));
    ref.current?.style.setProperty('--lean', `${rect.height > vh ? 0 : (1 - rise) * 24}deg`);
  });
  const { bg, ink } = TYPE_PAINT[type];
  return (
    <Card ref={ref}>
      <Stub style={{ background: bg, color: ink }}>
        <span>{lead}</span>
        <Amount className="tnum">{formatCents(amountCents)}</Amount>
        <p>{terms}</p>
      </Stub>
      <Tear aria-hidden style={{ background: `linear-gradient(${bg} 50%, transparent 50%)` }} />
      <Lower>{children}</Lower>
    </Card>
  );
}

const Card = styled.div`
  transform: perspective(900px) rotateX(var(--lean, 0deg));
  transform-origin: 50% 0;
  border-radius: 26px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  box-shadow: ${({ theme }) => theme.color.shadow};
`;
const Stub = styled.div`
  display: grid;
  gap: 6px;
  padding: 22px 20px 14px;
  border-radius: 26px 26px 0 0;
  span {
    font-size: 15px;
    font-weight: 650;
    overflow-wrap: anywhere;
  }
  p {
    font-size: 17px;
    line-height: 1.35;
    text-wrap: balance;
  }
`;
const Amount = styled.strong`
  ${display}
  font-size: clamp(60px, 20vw, 92px);
  line-height: 0.95;
`;
/** The perforation: a notch each side and a dashed line between them. */
const Tear = styled.div`
  position: relative;
  height: 26px;
  &::before,
  &::after {
    content: '';
    position: absolute;
    top: 0;
    width: 13px;
    height: 26px;
    background: ${({ theme }) => theme.color.surfaceBase};
  }
  &::before {
    left: 0;
    border-radius: 0 13px 13px 0;
  }
  &::after {
    right: 0;
    border-radius: 13px 0 0 13px;
  }
`;
const Lower = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  padding: 6px 20px 22px;
  h3 {
    ${display}
    font-size: 24px;
    line-height: 1.1;
    text-wrap: balance;
    overflow-wrap: anywhere;
  }
`;

/** Counts drawn against the largest of them, so where people drop off is visible. */
export function Funnel({ rows }: { rows: { label: string; value: number; help?: string }[] }) {
  const top = Math.max(1, ...rows.map((r) => r.value));
  return (
    <Rows>
      {rows.map((r, i) => (
        <div key={r.label}>
          <dt>{r.label}</dt>
          <dd className="tnum">{r.value}</dd>
          <Track aria-hidden>
            <i style={{ width: `${(r.value / top) * 100}%`, opacity: 1 - i * 0.16 }} />
          </Track>
          {r.help ? <small>{r.help}</small> : null}
        </div>
      ))}
    </Rows>
  );
}

const Rows = styled.dl`
  display: grid;
  gap: 14px;
  > div {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: baseline;
    gap: 4px 12px;
  }
  dt {
    font-size: 15px;
  }
  dd {
    ${display}
    font-size: 24px;
  }
  small {
    grid-column: 1 / -1;
    font-size: 13px;
    line-height: 1.4;
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;
const Track = styled.div`
  grid-column: 1 / -1;
  height: 14px;
  border-radius: 7px;
  background: ${({ theme }) => theme.color.line};
  overflow: hidden;
  i {
    display: block;
    height: 100%;
    border-radius: 7px;
    background: ${paint.brick};
    transition: width 500ms ${({ theme }) => theme.motion.easeOut};
  }
`;
