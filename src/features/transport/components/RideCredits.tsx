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
import { Banner } from '@/components/feedback/Banner';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { Select } from '@/components/primitives/Select';
import { display } from '@/features/marketing/landing/kit/type';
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
import { BigButton, Choices, GiftBand, Mid, Sheet, Small as Fine, Text as Muted, ToggleRow } from './parts';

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
      <H3 id="credit-h">{fundCopy.creditsTitle}</H3>
      <Amount className="tnum">{formatCents(d.coverage.creditCents)}</Amount>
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
          <ToggleRow checked={useCredit} onChange={onUseCredit} label={fundCopy.useCredit} />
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
        <H3 id="sponsor-h">{fundCopy.sponsorTitle}</H3>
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
    <GiftBand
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
      <Mid id="sponsor-h">{fundCopy.sponsorTitle}</Mid>
      <Muted>{fundCopy.sponsorIntro}</Muted>
      <Choices label="Amount" value={amount} onChange={setAmount} options={PRESETS.map((c) => ({ value: c, label: formatCents(c) }))} />
      <Choices label="Giving as" value={kind === 'business' ? 1 : 0} onChange={(v) => setKind(v ? 'business' : 'individual')} options={[{ value: 0, label: 'Myself' }, { value: 1, label: 'A business' }]} />
      {kind === 'business' ? <Input label={fundCopy.sponsorBusinessName} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} /> : null}
      {sponsor.isError ? <Banner tone="warning">{errorText(sponsor.error)}</Banner> : null}
      <BigButton type="submit" disabled={sponsor.isPending || (kind === 'business' && name.trim().length < 2)} aria-busy={sponsor.isPending}>
        Give {formatCents(amount)} to the ride fund
      </BigButton>
    </GiftBand>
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
      <H3 id="partner-h">{fundCopy.partnerTitle}</H3>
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

const Panel = styled(Sheet)`
  gap: 14px;
`;
const H3 = styled.h3`
  ${display}
  font-size: 26px;
`;
const Amount = styled.strong`
  ${display}
  font-size: clamp(52px, 16vw, 72px);
  line-height: 0.95;
`;
const Attest = styled.form`
  display: grid;
  gap: 12px;
`;
const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 6px;
  font-size: 15px;
`;
