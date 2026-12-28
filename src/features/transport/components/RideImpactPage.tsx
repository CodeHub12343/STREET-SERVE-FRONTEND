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
import { Banner } from '@/components/feedback/Banner';
import { Skeleton } from '@/components/feedback/Skeleton';
import { Band, BandInner, H1, H2s } from '@/features/marketing/landing/kit/page';
import { display, Lede, pill, Wrap } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
import { env } from '@/lib/env';
import { formatCents } from '@/lib/money';
import { fundCopy } from '../content';
import { useRideImpact } from '../transport.api';

const SOURCE_LABEL = { self_attested: 'Monthly credit', partner: 'Partner credit' } as const;

export function RideImpactPage({ city = env.defaultCity }: { city?: string }) {
  const q = useRideImpact(city);
  const d = q.data;
  const sources = d
    ? [
        { label: '7% connection fees', cents: d.connectionFeesCents },
        { label: 'Drivers’ voluntary amounts and passenger round-ups', cents: d.voluntaryCents },
        { label: 'People who sponsored rides', cents: d.individualContributionsCents },
        { label: 'Businesses who sponsored rides', cents: d.businessSponsorshipCents },
      ]
    : [];
  const most = Math.max(1, ...sources.map((x) => x.cents));

  return (
    <div>
      <Band $bg={paint.navy} $ink={paint.white}>
        <BandInner>
          <H1>{fundCopy.impactTitle}</H1>
          <Lede>{fundCopy.impactIntro}</Lede>

          {q.isLoading ? <Skeleton $h="220px" $radius={16} /> : null}
          {q.isError ? (
            <Banner tone="warning">The figures could not be loaded. Try again in a moment.</Banner>
          ) : null}
          {d ? (
            <Fund aria-label="The fund">
              <div>
                <dt>In the fund now</dt>
                <Balance>{formatCents(d.balanceCents)}</Balance>
              </div>
              {d.balanceCents > 0 ? (
                <Meter aria-hidden>
                  <i style={{ flexGrow: Math.max(0, d.availableCents), background: paint.mint }} />
                  <i style={{ flexGrow: d.reservedCents, background: paint.sun }} />
                </Meter>
              ) : null}
              <Pair>
                <div>
                  <dt>
                    <Key style={{ background: paint.mint }} />
                    Available for the next ride
                  </dt>
                  <dd>{formatCents(d.availableCents)}</dd>
                </div>
                <div>
                  <dt>
                    <Key style={{ background: paint.sun }} />
                    Held for rides in progress
                  </dt>
                  <dd>{formatCents(d.reservedCents)}</dd>
                </div>
              </Pair>
            </Fund>
          ) : null}
          {d && !d.open ? <Closed>{fundCopy.impactClosed}</Closed> : null}
          {d?.open ? (
            <Actions>
              <Link href="/ride#sponsor">Sponsor a ride</Link>
              <Link href="/ride">Book a ride</Link>
            </Actions>
          ) : null}
        </BandInner>
      </Band>

      {d ? (
        <>
          <Section aria-labelledby="in-h">
            <Inner>
              <H2s id="in-h">Where the money came from</H2s>
              <Sources>
                {sources.map((x) => (
                  <div key={x.label}>
                    <dt>{x.label}</dt>
                    <dd>{formatCents(x.cents)}</dd>
                    <Track aria-hidden>
                      <i style={{ width: `${(x.cents / most) * 100}%` }} />
                    </Track>
                  </div>
                ))}
              </Sources>
            </Inner>
          </Section>

          <Rides aria-labelledby="rides-h">
            <Inner>
              <H2s id="rides-h">Where it went</H2s>
              <Numbers>
                <Stat big label="paid toward rides so far" value={formatCents(d.fundPaidForRidesCents)} />
                <Stat label="paid in full by the fund" value={d.freeRides.toLocaleString('en-US')} />
                <Stat label="part-paid by the fund" value={d.discountedRides.toLocaleString('en-US')} />
                <Stat label="completed rides in all" value={d.completedRides.toLocaleString('en-US')} />
                <Stat
                  label={`${d.participatingCompanies === 1 ? 'company' : 'companies'} and ${d.participatingIndependentDrivers.toLocaleString('en-US')} independent ${d.participatingIndependentDrivers === 1 ? 'driver' : 'drivers'} taking part`}
                  value={d.participatingCompanies.toLocaleString('en-US')}
                />
              </Numbers>
            </Inner>
          </Rides>

          <Section aria-labelledby="audit-h">
            <Inner>
              <H2s id="audit-h">Recent rides the fund paid for</H2s>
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
              <Muted>
                No names, accounts or locations are shown. Figures as of{' '}
                {new Date(d.asOf).toLocaleString('en-US')}.
                {d.open ? ' Signing in is needed to sponsor or book a ride.' : ''}
              </Muted>
            </Inner>
          </Section>
        </>
      ) : null}
    </div>
  );
}

function Stat({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <StatBox data-big={big}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </StatBox>
  );
}

const Inner = styled(Wrap)`
  display: grid;
  gap: 26px;
`;

const Fund = styled.dl`
  display: grid;
  gap: 16px;
  margin: 10px 0 0;
  dt {
    font-size: 15px;
    line-height: 1.35;
    color: ${paint.mist};
  }
  dd {
    margin: 4px 0 0;
    font-variant-numeric: tabular-nums;
  }
`;

const Balance = styled.dd`
  ${display}
  && {
    font-size: clamp(60px, 19vw, 150px);
    line-height: 0.95;
    overflow-wrap: anywhere;
  }
`;

const Meter = styled.div`
  display: flex;
  gap: 3px;
  height: 26px;
  i {
    flex: 0 0 0;
    border-radius: 7px;
  }
`;

const Key = styled.i`
  display: inline-block;
  width: 13px;
  height: 13px;
  margin-right: 8px;
  border-radius: 4px;
`;

const Pair = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 16px;
  max-width: 560px;
  > div {
    display: grid;
    align-content: space-between;
  }
  dd {
    ${display}
    font-size: 27px;
  }
`;

const Closed = styled.p`
  max-width: 60ch;
  padding: 16px 18px;
  border-radius: 18px;
  background: ${paint.navyRaised};
  font-size: 16px;
  line-height: 1.5;
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  a {
    ${pill}
  }
  a:first-child {
    background: ${paint.brick};
    border-color: ${paint.brick};
  }
`;

const Section = styled.section`
  padding: 56px 0;
  ${({ theme }) => theme.media.md} {
    padding: 96px 0;
  }
`;

const Sources = styled.dl`
  display: grid;
  gap: 22px;
  margin: 0;
  > div {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: end;
    gap: 8px 16px;
  }
  dt {
    font-size: 16px;
    line-height: 1.35;
  }
  dd {
    ${display}
    margin: 0;
    font-size: 25px;
    font-variant-numeric: tabular-nums;
  }
`;

const Track = styled.div`
  grid-column: 1 / -1;
  height: 16px;
  border-radius: 6px;
  background: ${({ theme }) => theme.color.line2};
  i {
    display: block;
    height: 100%;
    border-radius: 6px;
    background: ${paint.brick};
  }
`;

const Rides = styled(Section)`
  background: ${paint.mint};
  color: ${paint.ink};
`;

const Numbers = styled.dl`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 26px 18px;
  margin: 0;
  ${({ theme }) => theme.media.md} {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
`;

const StatBox = styled.div`
  display: flex;
  flex-direction: column-reverse;
  justify-content: flex-end;
  gap: 6px;
  min-width: 0;
  &[data-big='true'] {
    grid-column: 1 / -1;
  }
  dt {
    max-width: 24ch;
    font-size: 16px;
    line-height: 1.3;
  }
  dd {
    ${display}
    margin: 0;
    font-size: clamp(44px, 13vw, 72px);
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }
  &[data-big='true'] dd {
    font-size: clamp(56px, 17vw, 120px);
  }
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  th,
  td {
    padding: 13px 8px 13px 0;
    text-align: left;
    border-bottom: 1px solid ${({ theme }) => theme.color.line};
  }
  th {
    font-weight: 600;
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;

const Muted = styled.p`
  max-width: 62ch;
  font-size: 15px;
  line-height: 1.5;
  color: ${({ theme }) => theme.color.textSecondary};
`;
