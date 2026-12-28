'use client';

/**
 * ═══ The Great Ice Cream Giveaway — sponsor landing page. ═══
 *
 * A separate program from the long-running platform sponsorship (see SponsorshipsInvestors.tsx):
 * one-time 90-day packages, different tier names, a different benefit mix (shout-outs, promotional
 * videos, postcards, event recognition), and a public roster filtered to this program's sponsors.
 * Shares the SponsorCheckout component — only the rate card and the comparison matrix differ.
 *
 * What this page is not: a payment page for people who don't yet have an account. The checkout
 * guard (see SponsorCheckout) sends them to sign-up with a return path. The rate card is
 * readable without an account on purpose; a sponsor has to be able to see what a package costs
 * before deciding whether to make an account.
 */
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import styled from 'styled-components';
import { Skeleton } from '@/components/feedback/Skeleton';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import { formatCents } from '@/lib/money';
import { giveawayProgram } from '../content';
import { PriceSteps } from '../landing/kit/PriceSteps';
import { Band, BandInner, Body, H1, H2s, useTravel } from '../landing/kit/page';
import { display, Lede, pill, Wrap } from '../landing/kit/type';
import { paint } from '../landing/palette';
import { giveawayComparison, shortPrice, type GiveawayCatalogue } from './catalogue';
import { SponsorCheckout } from './SponsorCheckout';
import { SponsorInquiryForm } from './SponsorInquiryForm';
import { Forms, FormTitle, Go, Panel, PanelHead, Picker, Unavailable } from './SponsorshipsInvestors';

interface PublicSponsor {
  id: string;
  name: string;
  logoUrl: string | null;
  tier: string;
  program: string;
  utmCode: string;
}

export interface IceCreamGiveawayPageProps {
  /**
   * The giveaway rate card, read on the server from the backend tier table — the same table the
   * checkout prices from and the fulfilment tracker counts against. Null when it could not be
   * loaded; the page then says so instead of printing a remembered price list.
   */
  catalogue: GiveawayCatalogue | null;
}

export function IceCreamGiveawayPage({ catalogue }: IceCreamGiveawayPageProps) {
  /**
   * The public roster for this program. Platform sponsors are deliberately excluded by passing
   * the program filter — a $3K Silver giveaway sponsor and a long-running $999/mo platform
   * sponsor should not appear in each other's rosters.
   */
  const { data: sponsors, isLoading } = useQuery<PublicSponsor[]>({
    queryKey: ['sponsors', 'public', giveawayProgram.slug],
    queryFn: () =>
      api.get<PublicSponsor[]>(`${endpoints.sponsors}?program=${giveawayProgram.slug}`),
    staleTime: 60_000,
  });

  const { hero, roster, disclaimer, contact } = giveawayProgram;
  const packages = catalogue?.tiers ?? [];
  const comparison = giveawayComparison(packages);
  const [active, setActive] = useState(0);
  const [chosen, setChosen] = useState('');
  const pkg = packages[active];
  const contactOnly = packages.filter((p) => !p.selfServe && p.slug !== pkg?.slug);
  const sign = useTravel<HTMLDivElement>('--turn', 0.95);

  return (
    <div>
      <Band $bg={paint.pink} $ink={paint.ink}>
        <HeroGrid>
          <HeroText>
            <H1>{hero.h1}</H1>
            <Lede>{hero.body}</Lede>
            <Jumps>
              <a href="#packages">See the packages</a>
              <Link href="/ice-cream-giveaway">Live campaign</Link>
            </Jumps>
          </HeroText>
          {/* A blank event sign that swings round as the page scrolls. Decoration: no real logo. */}
          <Stage aria-hidden ref={sign}>
            <Sign>
              <Face>
                Your
                <br />
                logo
              </Face>
              <Face $back>
                At every
                <br />
                giveaway
              </Face>
            </Sign>
            <Post />
          </Stage>
        </HeroGrid>
      </Band>

      <Included aria-label="What every sponsor gets">
        <Inner>
          <ul>
            {hero.bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </Inner>
      </Included>

      <Section id="packages" aria-labelledby="packages-title">
        <Inner>
          <Head>
            <H2s id="packages-title">
              {packages.length
                ? `${packages.length} ways to back the giveaway.`
                : 'Ways to back the giveaway.'}
            </H2s>
            <Body>
              Every package runs 90 days. The price is checked again when you pay, so your receipt
              matches this page to the cent.
            </Body>
          </Head>

          {pkg ? (
            <>
              <Picker>
                <PriceSteps
                  tiers={packages}
                  active={active}
                  onChange={setActive}
                  label="Giveaway sponsorship packages"
                  period="for 90 days"
                  panelId="giveaway-panel"
                />
                <Panel
                  key={pkg.slug}
                  id="giveaway-panel"
                  role="tabpanel"
                  aria-labelledby={`giveaway-panel-${pkg.slug}`}
                >
                  <PanelHead>
                    <h3>{pkg.name}</h3>
                    <p>
                      {formatCents(pkg.priceCents)} <small>/ 90 days</small>
                    </p>
                  </PanelHead>
                  <p>{pkg.pitch}</p>
                  <Lines>
                    {pkg.lines.map((line) => (
                      <li key={line.label}>
                        <span>{line.label}</span>
                        <span className="tnum">{formatCents(line.valueCents)}</span>
                      </li>
                    ))}
                    <li className="total">
                      <span>Proposed rate-card value</span>
                      <span className="tnum">{formatCents(pkg.rateCardCents)}</span>
                    </li>
                  </Lines>
                  {pkg.note ? <Small>{pkg.note}</Small> : null}
                  {pkg.selfServe ? (
                    <Go href="#checkout" onClick={() => setChosen(pkg.slug)}>
                      Choose {pkg.name}
                    </Go>
                  ) : (
                    /* Not a purchase: the checkout only ever offers self-serve packages. */
                    <Go href={giveawayProgram.contactCtaHref(pkg.slug)}>
                      Contact us about {pkg.name}
                    </Go>
                  )}
                  {contactOnly.map((p) => (
                    <Aside key={p.slug}>
                      Thinking bigger?{' '}
                      <a href={giveawayProgram.contactCtaHref(p.slug)}>Contact us about {p.name}</a>
                    </Aside>
                  ))}
                </Panel>
              </Picker>

              <Compare aria-labelledby="comparison-title">
                <CompareTitle id="comparison-title">Side by side</CompareTitle>
                {/*
                  On phones each benefit is a full-width heading with its four values beneath, so
                  nothing scrolls sideways. That layout uses `display: grid`, which strips a table's
                  meaning in some browsers, so the roles are stated.
                */}
                <ComparisonTable role="table" aria-labelledby="comparison-title">
                  <thead role="rowgroup">
                    <tr role="row">
                      <th role="columnheader" scope="col" aria-label="Benefit" />
                      {packages.map((p) => (
                        <th role="columnheader" scope="col" key={p.slug}>
                          {p.name} <small>{shortPrice(p.priceCents)}</small>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody role="rowgroup">
                    {comparison.rows.map((row) => (
                      <tr role="row" key={row.label}>
                        <th role="rowheader" scope="row">
                          {row.label}
                        </th>
                        {row.values.map((v, i) => (
                          <td role="cell" key={`${row.label}-${i}`}>
                            {v}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </ComparisonTable>
              </Compare>
            </>
          ) : (
            <Unavailable role="status">
              Our package details couldn’t be loaded just now. Refresh in a moment, or use the
              inquiry form below and we’ll reply with the current rate card.
            </Unavailable>
          )}

          <Forms>
            <section id="checkout" aria-labelledby="checkout-title">
              <FormTitle id="checkout-title">Buy a package</FormTitle>
              <SponsorCheckout
                program="ice_cream_giveaway"
                returnTo="/sponsor/ice-cream-giveaway"
                catalogue={catalogue}
                tier={chosen}
                onTierChange={setChosen}
              />
            </section>
            <SponsorInquiryForm program="ice_cream_giveaway" catalogue={catalogue} />
          </Forms>
        </Inner>
      </Section>

      <Partners id="roster" aria-labelledby="roster-title">
        <Inner>
          <H2s id="roster-title">{roster.title}</H2s>
          {isLoading ? (
            <Skeleton $h="120px" $radius={16} />
          ) : (sponsors?.length ?? 0) > 0 ? (
            <Roster>
              {sponsors!.map((s) => (
                <RosterCard key={s.id}>
                  {s.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- public sponsor assets are external URLs
                    <img src={s.logoUrl} alt={`${s.name} logo`} loading="lazy" />
                  ) : (
                    <span>{s.name}</span>
                  )}
                </RosterCard>
              ))}
            </Roster>
          ) : (
            <Lede>{roster.empty}</Lede>
          )}
        </Inner>
      </Partners>

      <Fine>
        <Inner>
          <p>{hero.aim}</p>
          <p>{disclaimer}</p>
          <p>
            {contact.label} <a href={`mailto:${contact.email}`}>{contact.email}</a>
            {contact.phone ? <> or call {contact.phone}</> : null}.
          </p>
        </Inner>
      </Fine>
    </div>
  );
}

const Inner = styled(Wrap)`
  display: grid;
  gap: 28px;
`;

const HeroGrid = styled(BandInner)`
  ${({ theme }) => theme.media.md} {
    grid-template-columns: 1.3fr 1fr;
    align-items: center;
  }
`;

const HeroText = styled.div`
  display: grid;
  gap: 18px;
  min-width: 0;
`;

const Jumps = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  a {
    ${pill}
  }
  a:first-child {
    background: ${paint.ink};
    border-color: ${paint.ink};
    color: ${paint.white};
  }
`;

const Stage = styled.div`
  --turn: 0.35;
  display: grid;
  justify-items: center;
  padding-top: 20px;
  perspective: 900px;
`;

const Sign = styled.div`
  position: relative;
  width: min(78vw, 330px);
  height: 210px;
  transform-style: preserve-3d;
  transform: rotateX(4deg) rotateY(calc(-34deg + var(--turn) * 180deg));
`;

const Face = styled.div<{ $back?: boolean }>`
  ${display}
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  text-align: center;
  border-radius: 18px;
  border: 8px solid ${paint.white};
  font-size: 50px;
  color: ${paint.white};
  background: ${({ $back }) => ($back ? paint.navy : paint.brick)};
  backface-visibility: hidden;
  transform: ${({ $back }) => ($back ? 'rotateY(180deg) translateZ(5px)' : 'translateZ(5px)')};
`;

const Post = styled.div`
  width: 14px;
  height: 74px;
  background: linear-gradient(90deg, ${paint.white}, ${paint.mist});
`;

const Included = styled.section`
  padding: 40px 0;
  background: ${paint.navy};
  color: ${paint.white};
  ul {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    padding: 18px 0;
    font-size: clamp(20px, 5.4vw, 30px);
    line-height: 1.25;
    font-weight: 700;
    letter-spacing: -0.015em;
    text-wrap: pretty;
  }
  li + li {
    border-top: 1px solid rgba(255, 255, 255, 0.24);
  }
`;

const Section = styled.section`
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

const Lines = styled.ul`
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 15px;
  li {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
    padding: 9px 0;
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
  }
  li.total {
    border-bottom: 0;
    padding-top: 14px;
    font-weight: 800;
    span:last-child {
      ${display}
      font-size: 27px;
    }
  }
`;

const Small = styled.p`
  && {
    font-size: 13px;
  }
`;

const Aside = styled.p`
  a {
    display: inline-block;
    padding: 10px 0;
    font-weight: 750;
    text-decoration: underline;
    color: ${({ theme }) => theme.color.textPrimary};
  }
`;

const Compare = styled.section`
  display: grid;
  gap: 16px;
`;

const CompareTitle = styled.h3`
  ${display}
  font-size: clamp(26px, 7vw, 36px);
`;

const ComparisonTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 15px;
  th,
  td {
    padding: 14px 10px;
    text-align: left;
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
  }
  thead th {
    font-weight: 800;
  }
  thead small {
    font-size: 13px;
    font-weight: 600;
    color: ${({ theme }) => theme.color.textSecondary};
  }
  tbody th {
    font-weight: 600;
    color: ${({ theme }) => theme.color.textSecondary};
  }
  tbody td {
    font-weight: 750;
    font-variant-numeric: tabular-nums;
  }
  @media (max-width: 767px) {
    &,
    thead,
    tbody {
      display: block;
    }
    tr {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      column-gap: 6px;
    }
    thead {
      position: sticky;
      top: 0;
      z-index: 1;
      background: ${({ theme }) => theme.color.surfaceBase};
    }
    thead th:first-child {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      overflow: hidden;
      clip-path: inset(50%);
    }
    th,
    td {
      padding: 0;
      border: 0;
      font-size: 14px;
    }
    thead tr {
      padding: 10px 0;
      border-bottom: 2px solid ${({ theme }) => theme.color.textPrimary};
    }
    thead small {
      display: block;
    }
    tbody tr {
      row-gap: 5px;
      padding: 13px 0;
      border-bottom: 1px solid ${({ theme }) => theme.color.line};
    }
    tbody th {
      grid-column: 1 / -1;
    }
    tbody td {
      font-size: 15px;
    }
  }
`;

const Partners = styled.section`
  padding: 56px 0;
  background: ${paint.mint};
  color: ${paint.ink};
`;

const Roster = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 12px;
`;

const RosterCard = styled.div`
  display: grid;
  place-items: center;
  min-height: 96px;
  padding: 14px;
  border-radius: 16px;
  background: ${paint.white};
  font-weight: 800;
  text-align: center;
  overflow-wrap: anywhere;
  img {
    max-width: 100%;
    max-height: 60px;
    object-fit: contain;
  }
`;

const Fine = styled.section`
  padding: 40px 0 56px;
  p {
    max-width: 72ch;
    font-size: 14px;
    line-height: 1.6;
    overflow-wrap: anywhere;
    color: ${({ theme }) => theme.color.textSecondary};
  }
  a {
    font-weight: 700;
    text-decoration: underline;
    color: ${({ theme }) => theme.color.textPrimary};
  }
`;
