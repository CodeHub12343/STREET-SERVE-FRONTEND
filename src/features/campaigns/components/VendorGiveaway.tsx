'use client';

/**
 * `/vendor/ice-cream-giveaway` — a truck operator's view of the Great Ice Cream Giveaway.
 *
 *   1. Apply: pick one of your trucks, confirm its health permit and insurance (both required;
 *      StreetServes reviews before approving), say where and when you can serve.
 *   2. Your events: the giveaway events an admin has put your approved truck on.
 *   3. During a live event: open the giveaway tool and record each free ice cream.
 */
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import styled from 'styled-components';
import { CalendarClock, IceCream2, MapPin } from 'lucide-react';
import { Banner } from '@/components/feedback/Banner';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Skeleton } from '@/components/feedback/Skeleton';
import { useToast } from '@/components/feedback/ToastProvider';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { Select } from '@/components/primitives/Select';
import { TextArea } from '@/components/primitives/TextArea';
import { AppApiError } from '@/lib/api/errors';
import {
  useEnroll,
  useMyCampaign,
  useWithdraw,
  type Enrollment,
  type MyCampaignEvent,
} from '../campaigns.api';
import { EVENT_KIND_LABEL, EVENT_STATUS_LABEL, formatEventWindow } from '../format';
import { TruckEventTool } from './TruckEventTool';

const ENROLLMENT_LABEL: Record<Enrollment['status'], string> = {
  applied: 'Application under review',
  approved: 'Approved — you can be rostered on events',
  rejected: 'Not approved',
  withdrawn: 'Withdrawn',
};

export function VendorGiveaway() {
  const { data, isLoading, isError, refetch } = useMyCampaign();
  const [open, setOpen] = useState<{ event: MyCampaignEvent; truckId: string } | null>(null);

  if (isLoading) return <Skeleton $h="320px" $radius={16} />;
  if (isError || !data) {
    return (
      <Banner tone="danger" action={<Button size="compact" onClick={() => void refetch()}>Retry</Button>}>
        The giveaway screen couldn’t load.
      </Banner>
    );
  }

  const nameOf = new Map(data.businesses.map((b) => [b.id, b.name]));
  for (const e of data.enrollments) if (e.businessName) nameOf.set(e.businessId, e.businessName);
  const enrolledIds = new Set(data.enrollments.filter((e) => e.status !== 'withdrawn').map((e) => e.businessId));
  const canApply = data.businesses.filter((b) => !enrolledIds.has(b.id));

  if (open) {
    return (
      <TruckEventTool
        event={open.event}
        truckId={open.truckId}
        truckName={nameOf.get(open.truckId) ?? 'Your truck'}
        onClose={() => setOpen(null)}
      />
    );
  }

  return (
    <Page>
      <header>
        <h1>{data.campaign.name}</h1>
        <Lede>
          Give away free ice cream at StreetServes events and record each one from your phone. See the{' '}
          <Link href="/ice-cream-giveaway">public campaign page</Link>.
        </Lede>
      </header>

      {data.businesses.length === 0 ? (
        <EmptyState
          icon={<IceCream2 size={28} strokeWidth={1.75} />}
          title="Register your truck first"
          description="You need a StreetServes business profile for your truck before it can join the giveaway."
          action={<Link href="/vendor/register">Register a business</Link>}
        />
      ) : null}

      {data.enrollments.length ? (
        <Section aria-labelledby="enrol-title">
          <h2 id="enrol-title">Your trucks</h2>
          <List>
            {data.enrollments.map((e) => (
              <EnrollmentRow key={e.id} e={e} name={nameOf.get(e.businessId) ?? 'Truck'} />
            ))}
          </List>
        </Section>
      ) : null}

      {canApply.length && data.campaign.status === 'active' ? <ApplyForm businesses={canApply} /> : null}

      <Section aria-labelledby="events-title">
        <h2 id="events-title">Your giveaway events</h2>
        {data.events.length === 0 ? (
          <Muted>
            No events yet. Once your truck is approved, StreetServes adds it to giveaway events and
            they appear here.
          </Muted>
        ) : (
          <List>
            {data.events.map((ev) => (
              <Item key={ev.id} data-status={ev.status}>
                <strong>
                  {EVENT_KIND_LABEL[ev.kind]} · {ev.title}
                </strong>
                <Meta>
                  <span>
                    <CalendarClock size={14} aria-hidden /> {formatEventWindow(ev.startsAt, ev.endsAt)}
                  </span>
                  <span>
                    <MapPin size={14} aria-hidden /> {ev.areaLabel}
                  </span>
                  <span>{EVENT_STATUS_LABEL[ev.status]}</span>
                </Meta>
                {ev.myTruckIds.map((tid) => (
                  <Button
                    key={tid}
                    size="compact"
                    variant={ev.status === 'live' ? 'primary' : 'secondary'}
                    disabled={ev.status === 'cancelled'}
                    onClick={() => setOpen({ event: ev, truckId: tid })}
                  >
                    {ev.status === 'live' ? 'Open giveaway tool' : 'View'}
                    {ev.myTruckIds.length > 1 ? ` — ${nameOf.get(tid) ?? 'truck'}` : ''}
                  </Button>
                ))}
              </Item>
            ))}
          </List>
        )}
      </Section>
    </Page>
  );
}

function EnrollmentRow({ e, name }: { e: Enrollment; name: string }) {
  const withdraw = useWithdraw();
  const { show } = useToast();
  return (
    <Item>
      <strong>{name}</strong>
      <Muted>{ENROLLMENT_LABEL[e.status]}</Muted>
      {e.decisionNote ? <Muted>Note from StreetServes: {e.decisionNote}</Muted> : null}
      {e.status === 'applied' || e.status === 'approved' ? (
        <Button
          size="compact"
          variant="tertiary"
          loading={withdraw.isPending}
          onClick={() => {
            if (!window.confirm(`Withdraw ${name} from the giveaway? It will be taken off upcoming events.`)) return;
            withdraw.mutate(e.id, {
              onSuccess: () => show('Withdrawn from the giveaway.', 'success'),
              onError: () => show('Couldn’t withdraw — try again.', 'danger'),
            });
          }}
        >
          Withdraw
        </Button>
      ) : null}
    </Item>
  );
}

function ApplyForm({ businesses }: { businesses: Array<{ id: string; name: string }> }) {
  const enroll = useEnroll();
  const { show } = useToast();
  const [businessId, setBusinessId] = useState(businesses[0]?.id ?? '');
  const [permits, setPermits] = useState(false);
  const [insurance, setInsurance] = useState(false);
  const [areas, setAreas] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!permits || !insurance) {
      setError('Both confirmations are required to apply.');
      return;
    }
    setError('');
    try {
      await enroll.mutateAsync({
        businessId,
        permitsConfirmed: true,
        insuranceConfirmed: true,
        serviceAreas: areas.split(',').map((a) => a.trim()).filter(Boolean).slice(0, 20),
        availableDates: [],
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      show('Application sent. StreetServes will review it.', 'success');
    } catch (err) {
      setError(err instanceof AppApiError ? err.message : 'Couldn’t send the application. Try again.');
    }
  }

  return (
    <Section aria-labelledby="apply-title">
      <h2 id="apply-title">Apply with a truck</h2>
      <Form onSubmit={(e) => void submit(e)} noValidate>
        {businesses.length > 1 ? (
          <Select
            label="Truck"
            value={businessId}
            onChange={(e) => setBusinessId(e.target.value)}
            options={businesses.map((b) => ({ value: b.id, label: b.name }))}
          />
        ) : (
          <Muted>Truck: {businesses[0]?.name}</Muted>
        )}
        <Check>
          <input type="checkbox" checked={permits} onChange={(e) => setPermits(e.target.checked)} />
          This truck holds a current health permit for the areas it will serve.
        </Check>
        <Check>
          <input type="checkbox" checked={insurance} onChange={(e) => setInsurance(e.target.checked)} />
          This truck is insured for commercial operation.
        </Check>
        <Input label="Areas you can serve (optional)" placeholder="e.g. Downtown San José, Campbell" maxLength={400} value={areas} onChange={(e) => setAreas(e.target.value)} hint="Separate with commas." />
        <TextArea label="Anything we should know? (optional)" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
        {error ? <Banner tone="danger">{error}</Banner> : null}
        <Button type="submit" loading={enroll.isPending}>
          Send application
        </Button>
      </Form>
    </Section>
  );
}

const Page = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[5]}px;
  h1 {
    font-size: 24px;
  }
  h2 {
    font-size: 18px;
    margin-bottom: ${({ theme }) => theme.space[2]}px;
  }
  a {
    color: ${({ theme }) => theme.color.accentPrimaryText};
    font-weight: 600;
  }
`;

const Lede = styled.p`
  font-size: 15px;
  color: ${({ theme }) => theme.color.textSecondary};
`;

const Section = styled.section`
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
`;

const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
`;

const Item = styled.li`
  display: grid;
  gap: 6px;
  justify-items: start;
  padding: ${({ theme }) => theme.space[3]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  border: 1px solid ${({ theme }) => theme.color.line};
  &[data-status='live'] {
    border-color: ${({ theme }) => theme.color.statusLive};
  }
`;

const Meta = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  font-size: 13px;
  color: ${({ theme }) => theme.color.textSecondary};
  span {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  svg {
    flex: none;
  }
`;

const Muted = styled.p`
  font-size: 14px;
  color: ${({ theme }) => theme.color.textSecondary};
`;

const Form = styled.form`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
`;

const Check = styled.label`
  display: flex;
  gap: 10px;
  align-items: flex-start;
  font-size: 15px;
  input {
    flex: none;
    width: 20px;
    height: 20px;
    accent-color: ${({ theme }) => theme.color.accentPrimary};
  }
`;
