'use client';

/**
 * Sponsorship, as a flight of steps. The five annual tiers are 3D blocks; tapping one lifts it and
 * swaps the detail beside it. Prices and quantities come from the backend rate card, passed in from
 * the server page — this file holds no tier data, and says so plainly when the card cannot load.
 */
import { useState } from 'react';
import Link from 'next/link';
import styled from 'styled-components';
import { sponsorshipTiers } from '../content';
import { shortPrice, type AnnualCatalogue } from '../sponsor/catalogue';
import { sponsors } from './copy';
import { PriceSteps } from './kit/PriceSteps';
import { Block, H2, Lede, Note, pill, display, Wrap } from './kit/type';

export function SponsorSteps({ catalogue }: { catalogue: AnnualCatalogue | null }) {
  const tiers = catalogue?.tiers ?? [];
  const start = Math.max(
    0,
    tiers.findIndex((t) => t.slug === sponsorshipTiers.featuredSlug),
  );
  const [active, setActive] = useState(start);
  const tier = tiers[active];

  return (
    <Section id="sponsorships" aria-labelledby="sponsorships-title">
      <Wrap>
        <Head>
          <H2 id="sponsorships-title">{sponsors.title}</H2>
          <Lede>{tier ? sponsors.body : sponsors.unavailable}</Lede>
        </Head>

        {tier ? (
          <Layout>
            <PriceSteps
              tiers={tiers}
              active={active}
              onChange={setActive}
              label="Annual sponsorship packages"
              period="a year"
              panelId="tier-panel"
            />

            <Detail id="tier-panel" role="tabpanel" aria-labelledby={`tier-panel-${tier.slug}`}>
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
