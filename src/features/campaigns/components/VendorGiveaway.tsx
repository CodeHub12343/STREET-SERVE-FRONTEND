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
import { CalendarClock, IceCream2, MapPin, Truck } from 'lucide-react';
import { Banner } from '@/components/feedback/Banner';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Skeleton } from '@/components/feedback/Skeleton';
import { useToast } from '@/components/feedback/ToastProvider';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { Select } from '@/components/primitives/Select';
import { TextArea } from '@/components/primitives/TextArea';
import { AppApiError } from '@/lib/api/errors';
import { useEnroll, useMyCampaign, useWithdraw, type Enrollment } from '../campaigns.api';
import { display } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
import { EVENT_KIND_LABEL, EVENT_STATUS_LABEL, eventDay, formatEventWindow } from '../format';
import { TruckEventTool } from './TruckEventTool';

const ENROLLMENT_LABEL: Record<Enrollment['status'], string> = {
  applied: 'Application under review',
  approved: 'Approved. You can be added to events.',
  rejected: 'Not approved',
  withdrawn: 'Withdrawn',
};

/** How many of applied → approved → serving are lit. A refused or withdrawn truck shows none. */
const STEP: Partial<Record<Enrollment['status'], number>> = { applied: 1, approved: 2 };

export function VendorGiveaway() {
  const { data, isLoading, isError, refetch } = useMyCampaign();
  const [open, setOpen] = useState<{ eventId: string; truckId: string } | null>(null);

  if (isLoading) return <Skeleton $h="320px" $radius={16} />;
  if (isError || !data) {
    return (
      <Banner
        tone="danger"
        action={
          <Button size="compact" onClick={() => void refetch()}>
            Retry
          </Button>
        }
      >
        The giveaway screen couldn’t load.
      </Banner>
    );
  }

  const nameOf = new Map(data.businesses.map((b) => [b.id, b.name]));
  for (const e of data.enrollments) if (e.businessName) nameOf.set(e.businessId, e.businessName);
  const enrolledIds = new Set(
    data.enrollments.filter((e) => e.status !== 'withdrawn').map((e) => e.businessId),
  );
  const canApply = data.businesses.filter((b) => !enrolledIds.has(b.id));

  // Looked up from the latest data, so the shared "left" figure moves as every truck serves.
  const openEvent = open && data.events.find((e) => e.id === open.eventId);
  if (open && openEvent) {
    return (
      <TruckEventTool
        event={openEvent}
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
          Give away free ice cream at StreetServes events and record each one from your phone. See
          the <Link href="/ice-cream-giveaway">public campaign page</Link>.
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

      {canApply.length && data.campaign.status === 'active' ? (
        <ApplyForm businesses={canApply} />
      ) : null}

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
              <EventItem key={ev.id} data-status={ev.status}>
                <DateStub aria-hidden>
                  <span>{eventDay(ev.startsAt).month}</span>
                  <b>{eventDay(ev.startsAt).day}</b>
                </DateStub>
                <EventBody>
                  <Meta>
                    <span>{EVENT_KIND_LABEL[ev.kind]}</span>
                    <Chip data-status={ev.status}>{EVENT_STATUS_LABEL[ev.status]}</Chip>
                  </Meta>
                  <strong>{ev.title}</strong>
                  <Meta>
                    <span>
                      <CalendarClock size={16} aria-hidden />{' '}
                      {formatEventWindow(ev.startsAt, ev.endsAt)}
                    </span>
                    <span>
                      <MapPin size={16} aria-hidden /> {ev.areaLabel}
                    </span>
                  </Meta>
                  {ev.myTruckIds.map((tid) => (
                    <Button
                      key={tid}
                      fullWidth
                      variant={ev.status === 'live' ? 'primary' : 'secondary'}
                      disabled={ev.status === 'cancelled'}
                      onClick={() => setOpen({ eventId: ev.id, truckId: tid })}
                    >
                      {ev.status === 'live' ? 'Open giveaway tool' : 'View'}
                      {ev.myTruckIds.length > 1 ? `: ${nameOf.get(tid) ?? 'truck'}` : ''}
                    </Button>
                  ))}
                </EventBody>
              </EventItem>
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
      <TruckLine>
        <Truck size={24} aria-hidden />
        <div>
          <strong>{name}</strong>
          <p>{ENROLLMENT_LABEL[e.status]}</p>
        </div>
      </TruckLine>
      {STEP[e.status] ? (
        <Steps aria-hidden>
          {['Applied', 'Approved', 'Serving'].map((l, i) => (
            <span key={l} data-on={i < STEP[e.status]!}>
              {l}
            </span>
          ))}
        </Steps>
      ) : null}
      {e.decisionNote ? <Muted>Note from StreetServes: {e.decisionNote}</Muted> : null}
      {e.status === 'applied' || e.status === 'approved' ? (
        <Button
          size="compact"
          variant="tertiary"
          loading={withdraw.isPending}
          onClick={() => {
            if (
              !window.confirm(
                `Withdraw ${name} from the giveaway? It will be taken off upcoming events.`,
              )
            )
              return;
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
        serviceAreas: areas
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean)
          .slice(0, 20),
        availableDates: [],
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      show('Application sent. StreetServes will review it.', 'success');
    } catch (err) {
      setError(
        err instanceof AppApiError ? err.message : 'Couldn’t send the application. Try again.',
      );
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
          <input
            type="checkbox"
            checked={permits}
            onChange={(e) => {
              setPermits(e.target.checked);
              setError('');
            }}
          />
          This truck holds a current health permit for the areas it will serve.
        </Check>
        <Check>
          <input
            type="checkbox"
            checked={insurance}
            onChange={(e) => {
              setInsurance(e.target.checked);
              setError('');
            }}
          />
          This truck is insured for commercial operation.
        </Check>
        <Input
          label="Areas you can serve (optional)"
          placeholder="e.g. Downtown San José, Campbell"
          maxLength={400}
          value={areas}
          onChange={(e) => setAreas(e.target.value)}
          hint="Separate with commas."
        />
        <TextArea
          label="Anything we should know? (optional)"
          rows={3}
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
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
  grid-template-columns: minmax(0, 1fr);
  gap: 36px;
  > header {
    display: grid;
    gap: 12px;
    padding: 28px 20px;
    border-radius: 28px;
    background: ${paint.pink};
    color: ${paint.ink};
  }
  h1 {
    ${display}
    font-size: clamp(34px, 10vw, 52px);
    text-wrap: balance;
  }
  h2 {
    ${display}
    margin-bottom: 8px;
    font-size: 27px;
  }
  a {
    font-weight: 700;
    text-decoration: underline;
  }
`;

const Lede = styled.p`
  max-width: 46ch;
  font-size: 16px;
  line-height: 1.45;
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
  gap: 14px;
  padding: 18px;
  border-radius: 22px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  strong {
    font-size: 20px;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }
`;

const TruckLine = styled.div`
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr);
  gap: 14px;
  svg {
    flex: none;
    color: ${({ theme }) => theme.color.accentPrimaryText};
  }
  p {
    margin-top: 2px;
    font-size: 15px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;

const Steps = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  span {
    padding-top: 8px;
    border-top: 5px solid ${({ theme }) => theme.color.surfaceRaised2};
    font-size: 13px;
    font-weight: 650;
    color: ${({ theme }) => theme.color.textSecondary};
  }
  span[data-on='true'] {
    border-color: ${({ theme }) => theme.color.accentPrimary};
    color: ${({ theme }) => theme.color.textPrimary};
  }
`;

const EventItem = styled.li`
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  overflow: hidden;
  border-radius: 22px;
  background: ${({ theme }) => theme.color.surfaceRaised};
`;

const DateStub = styled.div`
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 4px;
  background: ${paint.navy};
  color: ${paint.white};
  font-size: 14px;
  font-weight: 700;
  b {
    ${display}
    font-size: 38px;
    line-height: 0.9;
  }
  li[data-status='live'] & {
    background: ${paint.brick};
  }
`;

const EventBody = styled.div`
  display: grid;
  gap: 10px;
  min-width: 0;
  padding: 16px;
  strong {
    font-size: 20px;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }
`;

const Chip = styled.span`
  font-weight: 700;
  &[data-status='live'] {
    padding: 2px 10px;
    border-radius: 999px;
    background: ${paint.brick};
    color: ${paint.white};
  }
`;

const Meta = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  font-size: 14px;
  color: ${({ theme }) => theme.color.textSecondary};
  span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  svg {
    flex: none;
  }
`;

const Muted = styled.p`
  font-size: 16px;
  line-height: 1.45;
  color: ${({ theme }) => theme.color.textSecondary};
`;

const Form = styled.form`
  display: grid;
  gap: 20px;
`;

const Check = styled.label`
  display: flex;
  gap: 14px;
  align-items: flex-start;
  padding: 16px;
  border-radius: 18px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  font-size: 16px;
  line-height: 1.4;
  cursor: pointer;
  input {
    flex: none;
    width: 24px;
    height: 24px;
    accent-color: ${({ theme }) => theme.color.accentPrimary};
  }
`;
