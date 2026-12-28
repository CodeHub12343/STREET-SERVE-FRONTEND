'use client';

/**
 * `/admin/transport` — the rideshare verification queue: documents (opened through a 5-minute
 * signed link, each view audited), operators, drivers, wheelchair-accessible vehicles, suspension.
 * A rejection always carries a reason, because the operator sees it.
 */
import { useState } from 'react';
import styled from 'styled-components';
import { Banner } from '@/components/feedback/Banner';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Skeleton } from '@/components/feedback/Skeleton';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { AppApiError } from '@/lib/api/errors';
import { DOC_LABEL } from '../content';
import {
  useRideCities,
  useSetCityRides,
  type RideCity,
  useDocumentLink,
  useSuspendOperator,
  useTransportDecision,
  useTransportQueue,
  useVerifyWheelchair,
} from '../transport.api';

function errorText(err: unknown) {
  return err instanceof AppApiError || err instanceof Error ? err.message : 'Something went wrong.';
}
const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-US', { dateStyle: 'medium' }) : '—');

/** Where rides are open. Opening asks for the legal-review statement first; closing asks to confirm. */
function Cities() {
  const cities = useRideCities();
  const set = useSetCityRides();
  const [asking, setAsking] = useState<RideCity | null>(null);
  const [reviewed, setReviewed] = useState(false);
  const ask = (c: RideCity | null) => {
    set.reset();
    setReviewed(false);
    setAsking(c);
  };
  return (
    <Section aria-labelledby="city-h">
      <H2 id="city-h">Where rides are open</H2>
      <Muted>While a city is closed, nobody there can book a ride, register a taxi or go on shift. Rides already under way can still finish.</Muted>
      {cities.isError ? <Banner tone="warning">The city list couldn’t load.</Banner> : null}
      {cities.data?.map((c) => (
        <Item key={c.slug}>
          <CityLine>
            <span>
              <strong>
                {c.name}, {c.state}
              </strong>
              <Muted>{c.ridesOpen ? 'Rides are open' : c.live ? 'Rides are closed' : 'StreetServes hasn’t launched here yet'}</Muted>
            </span>
            {asking?.slug === c.slug ? null : (
              <Button size="compact" variant="secondary" disabled={!c.live} onClick={() => ask(c)}>
                {c.ridesOpen ? `Close rides in ${c.name}` : `Open rides in ${c.name}`}
              </Button>
            )}
          </CityLine>
          {asking?.slug === c.slug ? (
            <>
              {c.ridesOpen ? (
                <Muted>New bookings stop straight away. You can open the city again later.</Muted>
              ) : (
                <Confirm>
                  <input type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} />
                  <span>A lawyer has reviewed the taxi booking rules for {c.name}, and rides are cleared to open there. My name is recorded with this.</span>
                </Confirm>
              )}
              {set.isError ? <Banner tone="warning">{errorText(set.error)}</Banner> : null}
              <Line>
                <Button
                  size="compact"
                  variant={c.ridesOpen ? 'destructive' : 'primary'}
                  disabled={(!c.ridesOpen && !reviewed) || set.isPending}
                  loading={set.isPending}
                  onClick={() => set.mutate({ slug: c.slug, open: !c.ridesOpen }, { onSuccess: () => setAsking(null) })}
                >
                  {c.ridesOpen ? 'Yes, close rides' : 'Yes, open rides'}
                </Button>
                <Button size="compact" variant="tertiary" onClick={() => ask(null)}>
                  Cancel
                </Button>
              </Line>
            </>
          ) : null}
        </Item>
      ))}
    </Section>
  );
}

export function AdminTransport() {
  const q = useTransportQueue();
  const decide = useTransportDecision();
  const link = useDocumentLink();
  const verify = useVerifyWheelchair();
  const suspend = useSuspendOperator();
  const [reason, setReason] = useState<Record<string, string>>({});
  const [suspendId, setSuspendId] = useState('');
  const [suspendReason, setSuspendReason] = useState('');

  if (q.isLoading) return <Skeleton $h="240px" $radius={16} />;
  if (q.isError) return <Banner tone="danger">The rideshare queue couldn’t load.</Banner>;
  const data = q.data!;
  const empty = !data.documents.length && !data.operators.length && !data.drivers.length && !data.wheelchairVehicles.length;

  const rejectFor = (kind: 'document' | 'operator' | 'member', id: string) => {
    const r = reason[id]?.trim();
    if (!r) return;
    decide.mutate({ kind, id, decision: 'reject', reason: r });
  };

  // A plain function, not a component: defined in render, a component would remount on every
  // keystroke and drop the reviewer's focus.
  const rejectRow = (kind: 'document' | 'operator' | 'member', id: string) => (
    <Line>
      <Input label="Reason (shown to the operator)" value={reason[id] ?? ''} onChange={(e) => setReason((m) => ({ ...m, [id]: e.target.value }))} />
      <Button variant="destructive" size="compact" disabled={!reason[id]?.trim()} onClick={() => rejectFor(kind, id)}>
        Reject
      </Button>
    </Line>
  );

  return (
    <Page>
      <Cities />
      {decide.isError ? <Banner tone="warning">{errorText(decide.error)}</Banner> : null}
      {empty ? <EmptyState title="Nothing waiting" description="New operator applications, driver licences and documents appear here." /> : null}

      {data.documents.length ? (
        <Section aria-labelledby="docs-h">
          <H2 id="docs-h">Documents ({data.documents.length})</H2>
          {data.documents.map((d) => (
            <Item key={d.id}>
              <strong>{DOC_LABEL[d.docType]}</strong>
              <Muted>
                {d.subjectType} · uploaded {date(d.createdAt)} · stated expiry {date(d.expiresAt)}
              </Muted>
              <Line>
                <Button
                  variant="secondary"
                  size="compact"
                  onClick={() => link.mutate(d.id, { onSuccess: (r) => window.open(r.url, '_blank', 'noopener,noreferrer') })}
                >
                  Open (5-minute link)
                </Button>
                <Button size="compact" onClick={() => decide.mutate({ kind: 'document', id: d.id, decision: 'approve' })}>
                  Approve
                </Button>
              </Line>
              {rejectRow('document', d.id)}
            </Item>
          ))}
        </Section>
      ) : null}

      {data.operators.length ? (
        <Section aria-labelledby="ops-h">
          <H2 id="ops-h">Operators ({data.operators.length})</H2>
          {data.operators.map((o) => (
            <Item key={o.id}>
              <strong>{o.dba ?? o.legalName}</strong>
              <Muted>
                {o.kind === 'company' ? 'Company' : 'Independent driver'} · permit {o.permitNumber ?? '—'} ({o.permitJurisdiction ?? '—'}) · background checks attested{' '}
                {date(o.backgroundCheckAttestedAt)}
              </Muted>
              <Button size="compact" onClick={() => decide.mutate({ kind: 'operator', id: o.id, decision: 'approve' })}>
                Approve operator
              </Button>
              {rejectRow('operator', o.id)}
            </Item>
          ))}
        </Section>
      ) : null}

      {data.drivers.length ? (
        <Section aria-labelledby="drv-h">
          <H2 id="drv-h">Drivers ({data.drivers.length})</H2>
          {data.drivers.map((m) => (
            <Item key={m.id}>
              <strong>{m.displayName ?? 'Driver'}</strong>
              <Muted>
                Licence {m.licenceClass ?? '—'}, expires {date(m.licenceExpiresAt)}
                {m.permitMedallion ? ` · permit ${m.permitMedallion}` : ''}
              </Muted>
              <Button size="compact" onClick={() => decide.mutate({ kind: 'member', id: m.id, decision: 'approve' })}>
                Approve driver
              </Button>
              {rejectRow('member', m.id)}
            </Item>
          ))}
        </Section>
      ) : null}

      {data.wheelchairVehicles.length ? (
        <Section aria-labelledby="wav-h">
          <H2 id="wav-h">Wheelchair-accessible vehicles to check</H2>
          {verify.isError ? <Banner tone="warning">{errorText(verify.error)}</Banner> : null}
          {data.wheelchairVehicles.map((v) => (
            <Item key={v.id}>
              <strong>
                {v.year} {v.make} {v.model} · {v.plate}
              </strong>
              <Button size="compact" onClick={() => verify.mutate({ id: v.id, verified: true })}>
                Confirm accessible
              </Button>
            </Item>
          ))}
        </Section>
      ) : null}

      <Section aria-labelledby="sus-h">
        <H2 id="sus-h">Suspend an operator</H2>
        <Muted>Takes every driver of that operator off shift at once.</Muted>
        <Input label="Operator ID" value={suspendId} onChange={(e) => setSuspendId(e.target.value.trim())} />
        <Input label="Reason" value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} />
        {suspend.isError ? <Banner tone="warning">{errorText(suspend.error)}</Banner> : null}
        {suspend.isSuccess ? <Banner tone="success">Suspended.</Banner> : null}
        <Button
          variant="destructive"
          disabled={suspendId.length !== 24 || suspendReason.trim().length < 3}
          loading={suspend.isPending}
          onClick={() => suspend.mutate({ id: suspendId, reason: suspendReason.trim() })}
        >
          Suspend
        </Button>
      </Section>
    </Page>
  );
}

const Page = styled.div`
  display: grid;
  gap: 16px;
`;
const H2 = styled.h2`
  margin: 0;
  font-size: 18px;
`;
const Section = styled.section`
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
`;
const Item = styled.div`
  display: grid;
  gap: 8px;
  padding-top: 12px;
  border-top: 1px solid ${({ theme }) => theme.color.line};
`;
const Line = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: end;
`;
const CityLine = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`;
const Confirm = styled.label`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 12px;
  align-items: start;
  line-height: 1.45;
  input {
    width: 22px;
    height: 22px;
  }
`;
const Muted = styled.p`
  margin: 0;
  font-size: 14px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
