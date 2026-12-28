'use client';

/**
 * ═══ Sponsorships & Investors — one public page, two audiences. ═══
 *
 * Reading is public; only the payment is guarded (see SponsorCheckout). The two audiences share a
 * page because they share a nav entry, but they are kept visibly apart: a sponsor is buying a
 * priced, self-serve placement on the navy steps; an investor is not buying anything here, so their
 * band offers a conversation and nothing else.
 */
import { useState } from 'react';
import Link from 'next/link';
import styled from 'styled-components';
import { ArrowDown } from 'lucide-react';
import { sponsorPage } from '../content';
import { marketingConfig } from '../marketing.config';
import { PriceSteps } from '../landing/kit/PriceSteps';
import { Band, BandInner, Body, H1, H2s } from '../landing/kit/page';
import { display, Lede, pill, Wrap } from '../landing/kit/type';
import { paint } from '../landing/palette';
import { shortPrice, type AnnualCatalogue } from './catalogue';
import { SponsorCheckout } from './SponsorCheckout';
import { SponsorInquiryForm } from './SponsorInquiryForm';

export function SponsorshipsInvestors({ catalogue }: { catalogue: AnnualCatalogue | null }) {
  const tiers = catalogue?.tiers ?? [];
  const [active, setActive] = useState(0);
  const [chosen, setChosen] = useState('');
  const tier = tiers[active];
  const hint = sponsorPage.sponsor.giveawayHint;

  return (
    <div>
      <Band $bg={paint.navy} $ink={paint.white}>
        <BandInner>
          <H1>{sponsorPage.title}</H1>
          <Lede>{sponsorPage.lede}</Lede>
          <Jumps>
            <a href="#sponsorships">
              Sponsor <ArrowDown size={18} aria-hidden />
            </a>
            <a href="#investors">
              Invest <ArrowDown size={18} aria-hidden />
            </a>
          </Jumps>
        </BandInner>
      </Band>

      <Sponsors id="sponsorships" aria-labelledby="sponsorships-title">
        <Inner>
          <Head>
            <H2s id="sponsorships-title">{sponsorPage.sponsor.title}</H2s>
            <Body>{sponsorPage.sponsor.body}</Body>
          </Head>

          {tier ? (
            <Picker>
              <PriceSteps
                tiers={tiers}
                active={active}
                onChange={setActive}
                label="Annual sponsorship packages"
                period="a year"
                panelId="annual-panel"
              />
              <Panel
                key={tier.slug}
                id="annual-panel"
                role="tabpanel"
                aria-labelledby={`annual-panel-${tier.slug}`}
              >
                <PanelHead>
                  <h3>{tier.name}</h3>
                  <p>
                    {shortPrice(tier.priceCents)} <small>a year</small>
                  </p>
                </PanelHead>
                <p>{tier.summary}</p>
                <Counts>
                  {(
                    [
                      ['shout-outs', tier.deliverables.shoutouts],
                      ['videos', tier.deliverables.videos],
                      ['postcards', tier.deliverables.postcards],
                    ] as const
                  ).map(([label, n]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{n.toLocaleString('en-US')}</dd>
                    </div>
                  ))}
                </Counts>
                {tier.perks.length ? (
                  <Perks>
                    {tier.perks.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </Perks>
                ) : null}
                {tier.selfServe ? (
                  <Go href="#checkout" onClick={() => setChosen(tier.slug)}>
                    Choose {tier.name}
                  </Go>
                ) : (
                  <Go href={`/sponsor?tier=${tier.slug}#inquiry`}>Ask about {tier.name}</Go>
                )}
              </Panel>
            </Picker>
          ) : (
            <Unavailable role="status">
              Our package details couldn’t be loaded just now. Refresh in a moment, or use the
              inquiry form below and we’ll reply with the current rate card.
            </Unavailable>
          )}

          <Hint href={hint.href}>
            <span>{hint.label}</span>
            <b>{hint.cta}</b>
          </Hint>

          <Forms>
            <section id="checkout" aria-labelledby="checkout-title">
              <FormTitle id="checkout-title">Buy a package</FormTitle>
              <SponsorCheckout catalogue={catalogue} tier={chosen} onTierChange={setChosen} />
            </section>
            <SponsorInquiryForm program="platform" catalogue={catalogue} />
          </Forms>
        </Inner>
      </Sponsors>

      <Investors id="investors" aria-labelledby="investors-title">
        <Inner>
          <H2s id="investors-title">{sponsorPage.investors.title}</H2s>
          <InvestLede>{sponsorPage.investors.body}</InvestLede>
          <Points>
            {sponsorPage.investors.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </Points>
          {/*
            A mailto, deliberately — and the only CTA in this section. There is no "invest now"
            button because there is nothing here to buy: quoting a price or a return for an
            instrument that does not exist would be a solicitation, not a landing page.
          */}
          <InvestCta href={sponsorPage.investors.cta.href}>
            {sponsorPage.investors.cta.label}
          </InvestCta>
          <Disclaimer>{sponsorPage.investors.note}</Disclaimer>
        </Inner>
      </Investors>

      <Contact>
        Questions about either? Email{' '}
        <a href={`mailto:${marketingConfig.contactEmail}`}>{marketingConfig.contactEmail}</a>.
      </Contact>
    </div>
  );
}

const Inner = styled(Wrap)`
  display: grid;
  gap: 28px;
`;

const Jumps = styled.nav`
  display: flex;
  gap: 10px;
  margin-top: 8px;
  a {
    ${pill}
  }
  a:first-child {
    background: ${paint.brick};
    border-color: ${paint.brick};
  }
`;

const Sponsors = styled.section`
  overflow-x: clip;
  padding: 56px 0;
  scroll-margin-top: 56px;
  background: ${({ theme }) => theme.color.surfaceBase};
  ${({ theme }) => theme.media.md} {
    padding: 96px 0;
  }
`;

const Head = styled.div`
  display: grid;
  gap: 14px;
`;

export const Picker = styled.div`
  display: grid;
  gap: 28px;
  ${({ theme }) => theme.media.md} {
    grid-template-columns: 1.15fr 1fr;
    align-items: end;
    gap: 72px;
  }
`;

export const Panel = styled.div`
  display: grid;
  gap: 16px;
  animation: panel-in 320ms ${({ theme }) => theme.motion.easeOut};
  > p {
    font-size: 16px;
    line-height: 1.5;
    color: ${({ theme }) => theme.color.textSecondary};
  }
  @keyframes panel-in {
    from {
      transform: translateY(14px);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const PanelHead = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px 16px;
  h3 {
    ${display}
    font-size: clamp(34px, 10vw, 52px);
  }
  p {
    font-size: 21px;
    font-weight: 750;
    font-variant-numeric: tabular-nums;
  }
  small {
    font-size: 15px;
    font-weight: 500;
  }
`;

const Counts = styled.dl`
  display: grid;
  margin: 0;
  > div {
    display: flex;
    flex-direction: row-reverse;
    justify-content: flex-end;
    align-items: baseline;
    gap: 10px;
    padding: 8px 0;
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
  }
  dt {
    font-size: 17px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
  dd {
    ${display}
    margin: 0;
    font-size: clamp(34px, 10vw, 46px);
    font-variant-numeric: tabular-nums;
  }
`;

const Perks = styled.ul`
  display: grid;
  gap: 6px;
  margin: 0;
  padding-left: 18px;
  font-size: 15px;
  line-height: 1.5;
`;

export const Go = styled.a`
  ${pill}
  width: 100%;
  min-height: 54px;
  font-size: 17px;
  background: ${paint.brick};
  border-color: ${paint.brick};
  color: ${paint.white};
  ${({ theme }) => theme.media.sm} {
    width: auto;
    justify-self: start;
  }
`;

export const Unavailable = styled.p`
  padding: 24px;
  border-radius: 20px;
  border: 1.5px dashed ${({ theme }) => theme.color.line2};
  color: ${({ theme }) => theme.color.textSecondary};
  line-height: 1.6;
`;

const Hint = styled(Link)`
  display: grid;
  gap: 4px;
  padding: 22px;
  border-radius: 24px;
  background: ${paint.pink};
  color: ${paint.ink};
  font-size: 17px;
  b {
    font-weight: 800;
  }
`;

export const Forms = styled.div`
  display: grid;
  gap: 48px;
  > * {
    min-width: 0;
    scroll-margin-top: 72px;
  }
  ${({ theme }) => theme.media.md} {
    grid-template-columns: 1fr 1fr;
    align-items: start;
  }
`;

export const FormTitle = styled.h3`
  ${display}
  margin-bottom: 18px;
  font-size: clamp(26px, 7vw, 36px);
`;

const Investors = styled.section`
  padding: 56px 0;
  scroll-margin-top: 56px;
  background: ${paint.sun};
  color: ${paint.ink};
  ${({ theme }) => theme.media.md} {
    padding: 96px 0;
  }
`;

const InvestLede = styled.p`
  max-width: 58ch;
  font-size: 18px;
  line-height: 1.5;
`;

const Points = styled.ul`
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
  li {
    max-width: 34ch;
    padding: 18px 0;
    font-size: clamp(21px, 5.6vw, 30px);
    line-height: 1.22;
    font-weight: 750;
    letter-spacing: -0.015em;
    text-wrap: pretty;
  }
  li + li {
    border-top: 2px solid ${paint.ink};
  }
`;

const InvestCta = styled.a`
  ${pill}
  justify-self: start;
  background: ${paint.ink};
  border-color: ${paint.ink};
  color: ${paint.white};
`;

const Disclaimer = styled.p`
  max-width: 60ch;
  font-size: 14px;
  line-height: 1.5;
`;

const Contact = styled.p`
  padding: 32px 20px;
  text-align: center;
  font-size: 15px;
  overflow-wrap: anywhere;
  color: ${({ theme }) => theme.color.textSecondary};
  a {
    font-weight: 700;
    text-decoration: underline;
    color: ${({ theme }) => theme.color.textPrimary};
  }
`;
