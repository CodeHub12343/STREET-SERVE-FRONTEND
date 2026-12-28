'use client';

/**
 * Sponsorship, as a flight of steps. The five annual tiers are 3D blocks; tapping one lifts it and
 * swaps the detail beside it. Prices and quantities come from the backend rate card, passed in from
 * the server page — this file holds no tier data, and says so plainly when the card cannot load.
 */
import { useRef, useState } from 'react';
import Link from 'next/link';
import styled from 'styled-components';
import { sponsorshipTiers } from '../content';
import { shortPrice, type AnnualCatalogue } from '../sponsor/catalogue';
import { sponsors } from './copy';
import { Block, H2, Lede, Note, pill, display, Wrap } from './kit/type';
import { paint, shade } from './palette';

/** Unselected blocks. White on it is 8:1. */
const STONE = '#34486F';

export function SponsorSteps({ catalogue }: { catalogue: AnnualCatalogue | null }) {
  const tiers = catalogue?.tiers ?? [];
  const start = Math.max(
    0,
    tiers.findIndex((t) => t.slug === sponsorshipTiers.featuredSlug),
  );
  const [active, setActive] = useState(start);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const tier = tiers[active];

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
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <Section id="sponsorships" aria-labelledby="sponsorships-title">
      <Wrap>
        <Head>
          <H2 id="sponsorships-title">{sponsors.title}</H2>
          <Lede>{tier ? sponsors.body : sponsors.unavailable}</Lede>
        </Head>

        {tier ? (
          <Layout>
            <Steps role="tablist" aria-label="Annual sponsorship packages" onKeyDown={onKeyDown}>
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
                    id={`tier-tab-${t.slug}`}
                    aria-selected={i === active}
                    aria-controls="tier-panel"
                    aria-label={`${t.name}, ${shortPrice(t.priceCents)} a year`}
                    tabIndex={i === active ? 0 : -1}
                    onClick={() => setActive(i)}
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

            <Detail id="tier-panel" role="tabpanel" aria-labelledby={`tier-tab-${tier.slug}`}>
              <h3>{tier.name}</h3>
              <Price>
                {shortPrice(tier.priceCents)} <small>a year</small>
              </Price>
              <p>{tier.summary}</p>
              <Counts>
                {(
                  [
                    ['Shout-outs', tier.deliverables.shoutouts],
                    ['Videos', tier.deliverables.videos],
                    ['Postcards', tier.deliverables.postcards],
                  ] as const
                ).map(([label, n]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{n.toLocaleString('en-US')}</dd>
                  </div>
                ))}
              </Counts>
              <PillLink
                href={
                  tier.selfServe ? sponsorshipTiers.cta.href : `/sponsor?tier=${tier.slug}#inquiry`
                }
              >
                {tier.selfServe ? sponsors.cta : `Ask about ${tier.name}`}
              </PillLink>
              <Note>{sponsorshipTiers.footnote}</Note>
            </Detail>
          </Layout>
        ) : (
          <PillLink href="/sponsor#inquiry">Send an inquiry</PillLink>
        )}
      </Wrap>
    </Section>
  );
}

const Section = styled(Block)`
  overflow-x: clip;
  background: ${({ theme }) => theme.color.surfaceBase};
`;

const Head = styled.div`
  display: grid;
  gap: 14px;
  p {
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;

const Layout = styled.div`
  display: grid;
  gap: 32px;
  margin-top: 28px;
  ${({ theme }) => theme.media.md} {
    grid-template-columns: 1.25fr 1fr;
    align-items: end;
    gap: 72px;
  }
`;

const Steps = styled.div`
  --deep: 13px;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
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
    font-size: clamp(16px, 4.6vw, 30px);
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
  @media (hover: hover) {
    &:hover:not([aria-selected='true']) {
      transform: translateY(-7px);
    }
  }
`;

const Detail = styled.div`
  display: grid;
  gap: 14px;
  justify-items: start;
  h3 {
    ${display}
    font-size: clamp(30px, 8vw, 46px);
  }
  p {
    font-size: 16px;
    line-height: 1.5;
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;

const Price = styled.div`
  font-size: 20px;
  font-weight: 750;
  small {
    font-size: 15px;
    font-weight: 500;
  }
`;

const Counts = styled.dl`
  display: grid;
  grid-template-columns: repeat(3, auto);
  gap: 24px;
  margin: 0;
  dt {
    font-size: 14px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
  dd {
    ${display}
    margin: 5px 0 0;
    font-size: 27px;
    font-variant-numeric: tabular-nums;
  }
`;

const PillLink = styled(Link)`
  ${pill}
  background: ${({ theme }) => theme.color.textPrimary};
  color: ${({ theme }) => theme.color.surfaceBase};
  border-color: transparent;
`;
