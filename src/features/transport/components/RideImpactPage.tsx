'use client';

/**
 * `/impact/rides` — the public community ride fund dashboard (spec §7.5).
 *
 * Every number is summed by the server from ledger entries on the city fund's account, so this page
 * equals the ledger by construction. No projections, no "potential impact", no illustrative maths:
 * when nothing has happened yet, the page says so. The audit rows carry a day, an amount and the
 * kind of credit used — never a person.
 */
import Link from 'next/link';
import styled from 'styled-components';
import { Car, HeartHandshake, ShieldCheck } from 'lucide-react';
import { Banner } from '@/components/feedback/Banner';
import { Skeleton } from '@/components/feedback/Skeleton';
import { env } from '@/lib/env';
import { formatCents } from '@/lib/money';
import { fundCopy } from '../content';
import { useRideImpact } from '../transport.api';

const SOURCE_LABEL = { self_attested: 'Monthly credit', partner: 'Partner credit' } as const;

export function RideImpactPage({ city = env.defaultCity }: { city?: string }) {
  const q = useRideImpact(city);
  const d = q.data;
  return (
    <Page>
      <Hero>
        <Badge>
          <HeartHandshake size={16} aria-hidden /> Pay It Forward transportation
        </Badge>
        <H1>{fundCopy.impactTitle}</H1>
        <Lede>{fundCopy.impactIntro}</Lede>
      </Hero>

      {q.isLoading ? <Skeleton $h="240px" $radius={16} /> : null}
      {q.isError ? <Banner tone="warning">The figures could not be loaded. Try again in a moment.</Banner> : null}

      {d ? (
        <>
          {!d.open ? <Banner tone="info">{fundCopy.impactClosed}</Banner> : null}
          <Section aria-labelledby="fund-h">
            <H2 id="fund-h">The fund</H2>
            <Grid>
              <Stat label="In the fund now" value={formatCents(d.balanceCents)} />
              <Stat label="Held for rides in progress" value={formatCents(d.reservedCents)} />
              <Stat label="Available for the next ride" value={formatCents(d.availableCents)} />
              <Stat label="Paid toward rides so far" value={formatCents(d.fundPaidForRidesCents)} />
            </Grid>
          </Section>

          <Section aria-labelledby="in-h">
            <H2 id="in-h">Where the money came from</H2>
            <Grid>
              <Stat label="7% connection fees" value={formatCents(d.connectionFeesCents)} />
              <Stat label="Drivers’ voluntary amounts and passenger round-ups" value={formatCents(d.voluntaryCents)} />
              <Stat label="People who sponsored rides" value={formatCents(d.individualContributionsCents)} />
              <Stat label="Businesses who sponsored rides" value={formatCents(d.businessSponsorshipCents)} />
            </Grid>
          </Section>

          <Section aria-labelledby="rides-h">
            <H2 id="rides-h">Rides</H2>
            <Grid>
              <Stat label="Completed rides" value={d.completedRides.toLocaleString('en-US')} />
              <Stat label="Paid in full by the fund" value={d.freeRides.toLocaleString('en-US')} />
              <Stat label="Part-paid by the fund" value={d.discountedRides.toLocaleString('en-US')} />
              <Stat
                label="Participating operators"
                value={`${d.participatingCompanies} ${d.participatingCompanies === 1 ? 'company' : 'companies'} · ${d.participatingIndependentDrivers} independent`}
              />
            </Grid>
          </Section>

          <Section aria-labelledby="audit-h">
            <H2 id="audit-h">
              <ShieldCheck size={18} aria-hidden /> Recent rides the fund paid for
            </H2>
            {d.recentFundedRides.length === 0 ? (
              <Muted>{fundCopy.impactEmpty}</Muted>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Fare</th>
                    <th scope="col">Fund paid</th>
                    <th scope="col">Credit</th>
                  </tr>
                </thead>
                <tbody>
                  {d.recentFundedRides.map((r, i) => (
                    <tr key={`${r.date}-${i}`}>
                      <td>{r.date}</td>
                      <td>{r.fareCents === null ? '—' : formatCents(r.fareCents)}</td>
                      <td>{formatCents(r.coveredCents)}</td>
                      <td>{r.creditSource ? SOURCE_LABEL[r.creditSource] : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
            <Muted>No names, accounts or locations are shown. Figures as of {new Date(d.asOf).toLocaleString('en-US')}.</Muted>
          </Section>

          <Cta>
            <Car size={18} aria-hidden />
            <span>
              {d.open ? (
                <>
                  <Link href="/ride#sponsor">Sponsor a ride</Link> or <Link href="/ride">book one</Link>. Signing in is needed for both.
                </>
              ) : (
                'Sponsoring and booking open when StreetServes Rideshare opens here.'
              )}
            </span>
          </Cta>
        </>
      ) : null}
    </Page>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <StatBox>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </StatBox>
  );
}

const Page = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[6]}px;
  max-width: 1080px;
  margin: 0 auto;
  padding: ${({ theme }) => theme.space[5]}px ${({ theme }) => theme.space[4]}px ${({ theme }) => theme.space[7]}px;
`;
const Hero = styled.header`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  padding: ${({ theme }) => theme.space[5]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) =>
    `linear-gradient(160deg, color-mix(in srgb, ${theme.color.accentPrimary} 12%, ${theme.color.surfaceRaised}), ${theme.color.surfaceRaised})`};
  border: 1px solid ${({ theme }) => `color-mix(in srgb, ${theme.color.accentPrimary} 26%, ${theme.color.line})`};
`;
const Badge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  width: fit-content;
  font-size: 13px;
  font-weight: 600;
  color: ${({ theme }) => theme.color.accentPrimary};
`;
const H1 = styled.h1`
  margin: 0;
  font-family: ${({ theme }) => theme.typography.fontDisplay};
  font-size: clamp(30px, 6vw, 48px);
  line-height: 1.05;
  letter-spacing: -0.02em;
`;
const Lede = styled.p`
  margin: 0;
  font-size: 18px;
  line-height: 1.55;
  max-width: 760px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const Section = styled.section`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  min-width: 0;
`;
const H2 = styled.h2`
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-family: ${({ theme }) => theme.typography.fontDisplay};
  font-size: 22px;
`;
const Grid = styled.dl`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  margin: 0;
`;
const StatBox = styled.div`
  display: grid;
  gap: 4px;
  padding: 16px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  min-width: 0;
  dt {
    font-size: 14px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
  dd {
    margin: 0;
    font-size: 24px;
    font-weight: 700;
    overflow-wrap: anywhere;
  }
`;
const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  th,
  td {
    text-align: left;
    padding: 8px;
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
  }
  th {
    color: ${({ theme }) => theme.color.textSecondary};
    font-weight: 600;
  }
`;
const Muted = styled.p`
  margin: 0;
  font-size: 14px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const Cta = styled.p`
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  flex-wrap: wrap;
`;
