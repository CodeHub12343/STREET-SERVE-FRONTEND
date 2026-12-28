'use client';

/**
 * Phase 4 — Pay It Forward transportation, passenger and partner side (spec §7):
 *  - `RideCreditsPanel`: what the ride fund would cover, the monthly self-attestation (no documents),
 *    and the "use my ride credit" switch that the booking form sends with the request.
 *  - `SponsorRideSheet`: give to the city's ride fund. The fund rises only when the payment is
 *    confirmed (server webhook), so the thank-you copy says exactly that.
 *  - `PartnerIssuePanel`: shown only to an approved partner organisation.
 */
import { useState } from 'react';
import styled from 'styled-components';
import { Gift, HeartHandshake, Ticket } from 'lucide-react';
import { Banner } from '@/components/feedback/Banner';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { Select } from '@/components/primitives/Select';
import { Switch } from '@/components/primitives/Switch';
import { PaymentSheet } from '@/features/payments';
import { AppApiError } from '@/lib/api/errors';
import { formatCents } from '@/lib/money';
import { ATTEST_REASON_LABEL, fundCopy } from '../content';
import {
  useAttestCredit,
  useIssueCredit,
  usePartnerPortal,
  useRideCredits,
  useSponsorRides,
  type AttestReason,
  type RideCredits,
} from '../transport.api';

function errorText(err: unknown): string {
  if (err instanceof AppApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Something went wrong. Try again.';
}

/** Why the fund can't cover a ride right now, in the order the server checks it. */
export function coverageBlocker(c: RideCredits['coverage'], newAccountDays: number): string | null {
  if (c.maxCoverCents > 0) return null;
  if (c.newAccountHold) return fundCopy.coverNone.newAccount(newAccountDays);
  if (c.usedToday) return fundCopy.coverNone.usedToday;
  if (c.creditCents === 0) return fundCopy.coverNone.noCredit;
  if (c.fundAvailableCents === 0) return fundCopy.coverNone.fundEmpty;
  return fundCopy.coverNone.monthLimit;
}

export function RideCreditsPanel({
  city,
  useCredit,
  onUseCredit,
  ceilingCents,
  groupBooking,
}: {
  city: string;
  useCredit: boolean;
  onUseCredit: (v: boolean) => void;
  /** The fare ceiling for the chosen trip (estimate + 20%), once fares are known. */
  ceilingCents: number | null;
  groupBooking: boolean;
}) {
  const credits = useRideCredits(city);
  const attest = useAttestCredit();
  const [reason, setReason] = useState<AttestReason | ''>('');
  const d = credits.data;
  if (credits.isError) return null; // closed city or signed out: the booking form says why
  if (!d) return null;

  const blocker = coverageBlocker(d.coverage, d.rules.newAccountDays);
  const cover = ceilingCents === null ? d.coverage.maxCoverCents : Math.min(d.coverage.maxCoverCents, ceilingCents);
  const live = d.grants.filter((g) => !g.expired && g.remainingCents > 0);

  return (
    <Panel aria-labelledby="credit-h">
      <Head>
        <Ticket size={18} aria-hidden />
        <H3 id="credit-h">{fundCopy.creditsTitle}</H3>
        <Amount>{formatCents(d.coverage.creditCents)}</Amount>
      </Head>
      <Muted>{fundCopy.creditsIntro}</Muted>
      {live.length ? (
        <List>
          {live.map((g) => (
            <li key={g.id}>
              {formatCents(g.remainingCents)} {g.source === 'partner' ? `from ${g.partnerName ?? 'a partner'}` : 'monthly credit'} · expires{' '}
              {new Date(g.expiresAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </li>
          ))}
        </List>
      ) : null}

      {d.canAttestThisMonth ? (
        <Attest
          onSubmit={(e) => {
            e.preventDefault();
            if (reason) attest.mutate({ city, reason });
          }}
        >
          <Muted>{fundCopy.attestIntro(formatCents(d.selfAttestMonthlyCents))}</Muted>
          <Select
            label="What applies to you"
            value={reason}
            onChange={(e) => setReason(e.target.value as AttestReason)}
            options={[{ value: '', label: 'Choose one' }, ...Object.entries(ATTEST_REASON_LABEL).map(([value, label]) => ({ value, label }))]}
          />
          <Button type="submit" variant="secondary" size="compact" disabled={!reason} loading={attest.isPending}>
            Claim {formatCents(d.selfAttestMonthlyCents)} of ride credit
          </Button>
          {attest.isError ? <Banner tone="warning">{errorText(attest.error)}</Banner> : null}
        </Attest>
      ) : (
        <Muted>{fundCopy.attestDone}</Muted>
      )}

      {groupBooking ? (
        <Muted>Ride credit covers one vehicle. Book a single vehicle to use it.</Muted>
      ) : blocker ? (
        <Muted>{blocker}</Muted>
      ) : (
        <>
          <Switch checked={useCredit} onChange={onUseCredit} label={fundCopy.useCredit} />
          {useCredit ? <Muted>{fundCopy.useCreditHelp(formatCents(cover))} {fundCopy.driverPaid}</Muted> : null}
        </>
      )}
      <Fine>
        {fundCopy.limits(formatCents(d.rules.perRideCapCents), formatCents(d.rules.monthlyCapCents), d.rules.creditExpiryDays)}
      </Fine>
    </Panel>
  );
}

const PRESETS = [1_000, 2_500, 5_000, 10_000];

export function SponsorRideSheet({ city }: { city: string }) {
  const sponsor = useSponsorRides();
  const [amount, setAmount] = useState(2_500);
  const [kind, setKind] = useState<'individual' | 'business'>('individual');
  const [name, setName] = useState('');
  const [pay, setPay] = useState<{ clientSecret: string; amountCents: number } | null>(null);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <Panel aria-labelledby="sponsor-h">
        <Head>
          <HeartHandshake size={18} aria-hidden />
          <H3 id="sponsor-h">{fundCopy.sponsorTitle}</H3>
        </Head>
        <Banner tone="success">{fundCopy.sponsorThanks}</Banner>
        <Button variant="tertiary" size="compact" onClick={() => setDone(false)}>
          Sponsor another ride
        </Button>
      </Panel>
    );
  }

  if (pay) {
    return (
      <Panel aria-labelledby="sponsor-h">
        <H3 id="sponsor-h">Confirm your card</H3>
        <PaymentSheet
          clientSecret={pay.clientSecret}
          amountCents={pay.amountCents}
          onSuccess={() => {
            setPay(null);
            setDone(true);
          }}
        />
      </Panel>
    );
  }

  return (
    <Panel
      as="form"
      id="sponsor"
      aria-labelledby="sponsor-h"
      onSubmit={(e: React.FormEvent) => {
        e.preventDefault();
        sponsor.mutate(
          { city, amountCents: amount, kind, ...(kind === 'business' ? { displayName: name.trim() } : {}) },
          { onSuccess: (r) => r.clientSecret && setPay({ clientSecret: r.clientSecret, amountCents: r.amountCents }) },
        );
      }}
    >
      <Head>
        <Gift size={18} aria-hidden />
        <H3 id="sponsor-h">{fundCopy.sponsorTitle}</H3>
      </Head>
      <Muted>{fundCopy.sponsorIntro}</Muted>
      <Presets role="radiogroup" aria-label="Amount">
        {PRESETS.map((c) => (
          <Chip key={c} type="button" role="radio" aria-checked={amount === c} $on={amount === c} onClick={() => setAmount(c)}>
            {formatCents(c)}
          </Chip>
        ))}
      </Presets>
      <Select
        label="Giving as"
        value={kind}
        onChange={(e) => setKind(e.target.value as 'individual' | 'business')}
        options={[
          { value: 'individual', label: 'Myself' },
          { value: 'business', label: 'A business' },
        ]}
      />
      {kind === 'business' ? <Input label={fundCopy.sponsorBusinessName} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} /> : null}
      {sponsor.isError ? <Banner tone="warning">{errorText(sponsor.error)}</Banner> : null}
      <Button type="submit" loading={sponsor.isPending} disabled={kind === 'business' && name.trim().length < 2}>
        Give {formatCents(amount)} to the ride fund
      </Button>
    </Panel>
  );
}

export function PartnerIssuePanel() {
  const portal = usePartnerPortal();
  const issue = useIssueCredit();
  const [email, setEmail] = useState('');
  const [amount, setAmount] = useState('10');
  const [note, setNote] = useState('');
  const p = portal.data?.partner;
  if (!p) return null;
  const cents = Math.round(Number(amount) * 100);
  const left = Math.max(0, p.monthlyIssueCapCents - p.issuedThisMonthCents);

  return (
    <Panel
      as="form"
      aria-labelledby="partner-h"
      onSubmit={(e: React.FormEvent) => {
        e.preventDefault();
        issue.mutate(
          { recipientEmail: email.trim(), amountCents: cents, ...(note.trim() ? { note: note.trim() } : {}) },
          { onSuccess: () => { setEmail(''); setNote(''); } },
        );
      }}
    >
      <Head>
        <HeartHandshake size={18} aria-hidden />
        <H3 id="partner-h">{fundCopy.partnerTitle}</H3>
      </Head>
      <Muted>
        {fundCopy.partnerIntro} {p.name}: {formatCents(left)} left of {formatCents(p.monthlyIssueCapCents)} this month, up to{' '}
        {formatCents(p.perRecipientMonthlyCents)} per person.
      </Muted>
      <Input label="Their account email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      <Input label="Amount (USD)" type="number" min={1} step={1} value={amount} onChange={(e) => setAmount(e.target.value)} />
      <Input label="Note for your records (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} />
      {issue.isError ? <Banner tone="warning">{errorText(issue.error)}</Banner> : null}
      {issue.isSuccess ? <Banner tone="success">Credit issued. They have been notified.</Banner> : null}
      <Button type="submit" variant="secondary" loading={issue.isPending} disabled={!email || !(cents >= 100)}>
        Issue {cents >= 100 ? formatCents(cents) : ''} of ride credit
      </Button>
    </Panel>
  );
}

const Panel = styled.section`
  display: grid;
  gap: 10px;
  padding: 16px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  min-width: 0;
`;
const Head = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  color: ${({ theme }) => theme.color.accentPrimary};
`;
const H3 = styled.h3`
  margin: 0;
  font-size: 16px;
  color: ${({ theme }) => theme.color.textPrimary};
  flex: 1;
`;
const Amount = styled.strong`
  color: ${({ theme }) => theme.color.textPrimary};
`;
const Attest = styled.form`
  display: grid;
  gap: 8px;
`;
const List = styled.ul`
  margin: 0;
  padding-left: 18px;
  font-size: 14px;
`;
const Presets = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;
const Chip = styled.button<{ $on: boolean }>`
  min-height: 44px;
  min-width: 72px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px solid ${({ theme, $on }) => ($on ? theme.color.accentPrimary : theme.color.line)};
  background: transparent;
  color: ${({ theme }) => theme.color.textPrimary};
  font-weight: ${({ $on }) => ($on ? 700 : 500)};
  cursor: pointer;
`;
const Muted = styled.p`
  margin: 0;
  font-size: 14px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const Fine = styled.p`
  margin: 0;
  font-size: 13px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
