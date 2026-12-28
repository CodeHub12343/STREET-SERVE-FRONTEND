'use client';

/**
 * Admin — the city ride fund (Phase 4, spec §7): balance next to the ledger, open collusion flags
 * to review, partner organisations that may issue ride credit, and recent contributions.
 *
 * Flags are for a person to look at. They never block a payout or punish a driver by themselves:
 * a lost GPS signal is not fraud.
 */
import { useState } from 'react';
import styled from 'styled-components';
import { Banner } from '@/components/feedback/Banner';
import { Skeleton } from '@/components/feedback/Skeleton';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { AppApiError } from '@/lib/api/errors';
import { env } from '@/lib/env';
import { formatCents } from '@/lib/money';
import { FLAG_REASON_LABEL } from '../content';
import { useRideFundAdmin, useRideFundAdminActions } from '../transport.api';

function errorText(err: unknown): string {
  if (err instanceof AppApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong. Try again.';
}

export function AdminRideFund({ city = env.defaultCity }: { city?: string }) {
  const q = useRideFundAdmin(city);
  const act = useRideFundAdminActions();
  const [resolution, setResolution] = useState<Record<string, string>>({});
  const [partner, setPartner] = useState({ email: '', name: '', cap: '1000' });

  if (q.isLoading) return <Skeleton $h="200px" $radius={16} />;
  if (q.isError) return <Banner tone="danger">The ride fund couldn’t load.</Banner>;
  const d = q.data!;

  return (
    <Page>
      <Section aria-labelledby="fund-h">
        <H2 id="fund-h">Ride fund · {city}</H2>
        <Line>
          <span>Balance {formatCents(d.fund.balanceCents)}</span>
          <span>Reserved {formatCents(d.fund.reservedCents)}</span>
          <span>Ledger {formatCents(d.fund.ledgerBalanceCents)}</span>
        </Line>
        {d.fund.inSync ? (
          <Muted>The balance matches the ledger.</Muted>
        ) : (
          <Banner tone="danger">The fund balance and the ledger disagree. The nightly reconciliation will page on-call; do not issue credit until it is explained.</Banner>
        )}
      </Section>

      <Section aria-labelledby="flags-h">
        <H2 id="flags-h">Funded rides to review ({d.flags.length})</H2>
        {d.flags.length === 0 ? <Muted>Nothing to review.</Muted> : null}
        {act.resolve.isError ? <Banner tone="warning">{errorText(act.resolve.error)}</Banner> : null}
        {d.flags.map((f) => (
          <Item key={f.id}>
            <strong>{FLAG_REASON_LABEL[f.reason]}</strong>
            <Muted>
              Ride {f.rideId} · driver {f.driverUserId} · {f.detail ?? ''}
            </Muted>
            <Line>
              <Input
                label="What you found"
                value={resolution[f.id] ?? ''}
                onChange={(e) => setResolution((m) => ({ ...m, [f.id]: e.target.value }))}
              />
              <Button
                size="compact"
                variant="secondary"
                disabled={(resolution[f.id]?.trim().length ?? 0) < 3}
                loading={act.resolve.isPending}
                onClick={() => act.resolve.mutate({ id: f.id, resolution: resolution[f.id]!.trim() })}
              >
                Resolve
              </Button>
            </Line>
          </Item>
        ))}
      </Section>

      <Section aria-labelledby="partners-h">
        <H2 id="partners-h">Credit partners</H2>
        <Muted>Organisations such as shelters and clinics that may give ride credit to people they work with.</Muted>
        {d.partners.map((p) => (
          <Item key={p.id}>
            <strong>{p.name}</strong>
            <Muted>
              {p.city} · up to {formatCents(p.monthlyIssueCapCents)} a month · {p.active ? 'active' : 'switched off'}
            </Muted>
            <Line>
              <Button size="compact" variant={p.active ? 'destructive' : 'secondary'} onClick={() => act.setActive.mutate({ id: p.id, active: !p.active })} loading={act.setActive.isPending}>
                {p.active ? 'Switch off' : 'Switch on'}
              </Button>
            </Line>
          </Item>
        ))}
        <Form
          onSubmit={(e) => {
            e.preventDefault();
            act.addPartner.mutate(
              { email: partner.email.trim(), name: partner.name.trim(), city, monthlyIssueCapCents: Math.round(Number(partner.cap) * 100) },
              { onSuccess: () => setPartner({ email: '', name: '', cap: '1000' }) },
            );
          }}
        >
          <Input label="Partner’s account email" type="email" value={partner.email} onChange={(e) => setPartner((p) => ({ ...p, email: e.target.value }))} required />
          <Input label="Organisation name" value={partner.name} onChange={(e) => setPartner((p) => ({ ...p, name: e.target.value }))} required />
          <Input label="Monthly credit budget (USD)" type="number" min={0} value={partner.cap} onChange={(e) => setPartner((p) => ({ ...p, cap: e.target.value }))} />
          {act.addPartner.isError ? <Banner tone="warning">{errorText(act.addPartner.error)}</Banner> : null}
          <Button type="submit" size="compact" loading={act.addPartner.isPending} disabled={!partner.email || partner.name.trim().length < 2}>
            Add partner
          </Button>
        </Form>
      </Section>

      <Section aria-labelledby="contrib-h">
        <H2 id="contrib-h">Recent contributions</H2>
        {d.contributions.length === 0 ? <Muted>None yet.</Muted> : null}
        {d.contributions.map((c) => (
          <Line key={c.id}>
            <span>{formatCents(c.amountCents)}</span>
            <span>{c.kind === 'business' ? c.displayName ?? 'Business' : 'Individual'}</span>
            <span>{c.status}</span>
          </Line>
        ))}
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
  gap: 6px;
  padding: 12px 0;
  border-top: 1px solid ${({ theme }) => theme.color.line};
`;
const Line = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: end;
`;
const Form = styled.form`
  display: grid;
  gap: 8px;
  padding-top: 12px;
  border-top: 1px solid ${({ theme }) => theme.color.line};
`;
const Muted = styled.p`
  margin: 0;
  font-size: 14px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
