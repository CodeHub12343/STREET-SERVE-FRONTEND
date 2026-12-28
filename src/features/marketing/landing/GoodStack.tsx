'use client';

/**
 * Community, as three panels that pile up. Each sticks a little lower than the last, and the ones
 * underneath tip back as the next arrives. All three share one parent, so each can stay stuck until
 * the pile ends; the tilt is one CSS variable per card.
 */
import { useRef } from 'react';
import Link from 'next/link';
import styled from 'styled-components';
import { giveawayCallout } from '../content';
import { shortPrice, type GiveawayCatalogue } from '../sponsor/catalogue';
import { good } from './copy';
import { clamp, useScrollRect } from './kit/hooks';
import { display, H2, pill, Wrap } from './kit/type';
import { paint } from './palette';
import { Screen, type ScreenKey } from './Screens';

const SCREEN: Record<(typeof good.cards)[number]['key'], ScreenKey> = {
  pif: 'paid',
  icecream: 'pass',
  youth: 'consent',
};
const TONE = {
  pif: { background: paint.blue, color: paint.white },
  icecream: { background: paint.brick, color: paint.white },
  youth: { background: paint.navy, color: paint.white },
} as const;

export function GoodStack({ giveaway }: { giveaway: GiveawayCatalogue | null }) {
  const pile = useRef<HTMLDivElement>(null);
  // How far each poster has been covered by the one after it, 0 → 1.
  useScrollRect(pile, () => {
    const cards = Array.from(pile.current?.children ?? []) as HTMLElement[];
    cards.forEach((card, i) => {
      const next = cards[i + 1];
      if (!next) return;
      const gap = next.getBoundingClientRect().top - card.getBoundingClientRect().top;
      card.style.setProperty('--buried', clamp(1 - gap / card.offsetHeight).toFixed(3));
    });
  });
  const from = giveaway ? Math.min(...giveaway.tiers.map((t) => t.priceCents)) : null;
  return (
    <Section id="impact" aria-labelledby="impact-title">
      <Wrap>
        <H2 id="impact-title">{good.title}</H2>
        <Pile ref={pile}>
          {good.cards.map((c, i) => (
            <Card key={c.key} style={{ top: `calc(66px + ${i * 14}px)`, ...TONE[c.key] }}>
              <Art>
                <Screen name={SCREEN[c.key]} />
              </Art>
              <Copy>
                <h3>{c.title}</h3>
                <p>{c.body}</p>
                {c.key === 'icecream' && from !== null ? (
                  <p>
                    Sponsor packages run {giveawayCallout.stats[0].value} and start at{' '}
                    {shortPrice(from)}.
                  </p>
                ) : null}
                <Links>
                  <PillLink href={c.link.href} $solid>
                    {c.link.label}
                  </PillLink>
                  {'second' in c ? (
                    <PillLink href={c.second.href}>{c.second.label}</PillLink>
                  ) : null}
                </Links>
              </Copy>
            </Card>
          ))}
        </Pile>
      </Wrap>
    </Section>
  );
}

const Section = styled.section`
  position: relative;
  scroll-margin-top: 56px;
  padding: 72px 0 40px;
  background: ${({ theme }) => theme.color.surfaceBase};
  ${({ theme }) => theme.media.md} {
    padding: 120px 0 80px;
  }
`;

const Pile = styled.div`
  display: grid;
  gap: 72px;
  margin-top: 24px;
  ${({ theme }) => theme.media.md} {
    gap: 120px;
    margin-top: 44px;
  }
`;

const Card = styled.article`
  --buried: 0;
  position: sticky;
  display: grid;
  grid-template-rows: 250px auto;
  min-height: 540px;
  border-radius: 26px;
  overflow: hidden;
  transform-origin: 50% 0;
  transform: perspective(1200px) rotateX(calc(var(--buried) * -9deg))
    scale(calc(1 - var(--buried) * 0.07));
  ${({ theme }) => theme.media.md} {
    grid-template-rows: none;
    grid-template-columns: 1.05fr 1fr;
    min-height: 480px;
  }
`;

const Art = styled.div`
  display: grid;
  place-items: center;
  perspective: 900px;
  overflow: hidden;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.02));
  ${({ theme }) => theme.media.md} {
    order: 2;
    .screen {
      width: 360px;
    }
  }
`;

const Copy = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 24px 22px 24px;
  h3 {
    ${display}
    font-size: clamp(28px, 7.6vw, 48px);
    text-wrap: balance;
  }
  p {
    font-size: 16px;
    line-height: 1.48;
    max-width: 46ch;
  }
  ${({ theme }) => theme.media.md} {
    justify-content: center;
    padding: 44px;
    gap: 18px;
  }
`;

const Links = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: auto;
  padding-top: 6px;
  ${({ theme }) => theme.media.md} {
    margin-top: 0;
  }
`;

const PillLink = styled(Link)<{ $solid?: boolean }>`
  ${pill}
  ${({ $solid }) => $solid && `background:${paint.white};border-color:${paint.white};color:${paint.ink};`}
`;
