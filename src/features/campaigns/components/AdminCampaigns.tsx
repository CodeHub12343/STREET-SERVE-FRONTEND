'use client';

/**
 * `/admin/campaigns` — running the Great Ice Cream Giveaway.
 *
 *   • Campaign: open/pause/close; the record-attempt status. "Approved" can only be saved with the
 *     Guinness World Records reference, the confirmed category and the attempt window (the backend
 *     refuses otherwise), because it changes what the public page says.
 *   • Milestones on "The Road to June 2027": ticked here, and only here.
 *   • Truck applications: approve or reject.
 *   • Events: schedule, roster approved trucks, open, close, cancel.
 *   • Reports: the registration summary and three SEPARATE CSV exports — free ice creams,
 *     qualifying sales, registrations. There is no combined export, on purpose.
 *   • Qualifying sales: verify or reject each, once an approved attempt exists.
 */
import { useState, type FormEvent } from 'react';
import styled from 'styled-components';
import { Download } from 'lucide-react';
import { Banner } from '@/components/feedback/Banner';
import { Skeleton } from '@/components/feedback/Skeleton';
import { useToast } from '@/components/feedback/ToastProvider';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { Select } from '@/components/primitives/Select';
import { TextArea } from '@/components/primitives/TextArea';
import { AppApiError } from '@/lib/api/errors';
import {
  downloadCampaignCsv,
  useAdminCampaign,
  useAdminEnrollments,
  useAdminEvents,
  useCreateEvent,
  useDecideEnrollment,
  useQualifyingSales,
  useRegistrationSummary,
  useSetEventStatus,
  useUpdateCampaign,
  useUpdateEvent,
  useVerifySale,
  type AdminCampaign,
  type CampaignEventKind,
  type CampaignStatus,
  type ExportKind,
  type RecordAttemptStatus,
} from '../campaigns.api';
import { EVENT_KIND_LABEL, EVENT_STATUS_LABEL, formatEventWindow } from '../format';

function errText(err: unknown, fallback: string) {
  return err instanceof AppApiError ? err.message : fallback;
}

/** `<input type="datetime-local">` value ↔ ISO, in the admin's own time zone. */
function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function fromLocalInput(v: string): string | null {
  return v ? new Date(v).toISOString() : null;
}

export function AdminCampaigns() {
  const campaign = useAdminCampaign();
  if (campaign.isLoading) return <Skeleton $h="400px" $radius={16} />;
  if (campaign.isError || !campaign.data) {
    return <Banner tone="danger">The campaign couldn’t load. Has the campaigns migration been run?</Banner>;
  }
  const c = campaign.data;
  return (
    <Page>
      <header>
        <h1>{c.name}</h1>
        <Muted>
          {c.region} · <a href="/ice-cream-giveaway" target="_blank" rel="noreferrer">Public page</a>
        </Muted>
      </header>
      <Settings c={c} />
      <Milestones c={c} />
      <Applications />
      <Events />
      <Reports />
      {c.recordAttempt.status === 'approved' ? <QualifyingSales /> : null}
    </Page>
  );
}

function Settings({ c }: { c: AdminCampaign }) {
  const update = useUpdateCampaign();
  const { show } = useToast();
  const [status, setStatus] = useState<CampaignStatus>(c.status);
  const [raStatus, setRaStatus] = useState<RecordAttemptStatus>(c.recordAttempt.status);
  const [category, setCategory] = useState(c.recordAttempt.categoryText ?? '');
  const [reference, setReference] = useState(c.recordAttempt.gwrReference ?? '');
  const [start, setStart] = useState(toLocalInput(c.recordAttempt.windowStart));
  const [end, setEnd] = useState(toLocalInput(c.recordAttempt.windowEnd));
  const [error, setError] = useState('');

  async function save(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await update.mutateAsync({
        status,
        recordAttempt: {
          status: raStatus,
          categoryText: category.trim() || null,
          gwrReference: reference.trim() || null,
          windowStart: fromLocalInput(start),
          windowEnd: fromLocalInput(end),
        },
      });
      show('Campaign saved.', 'success');
    } catch (err) {
      setError(errText(err, 'Couldn’t save.'));
    }
  }

  return (
    <Card aria-labelledby="settings-title">
      <h2 id="settings-title">Campaign and record attempt</h2>
      <Form onSubmit={(e) => void save(e)}>
        <Select
          label="Campaign status"
          value={status}
          onChange={(e) => setStatus(e.target.value as CampaignStatus)}
          options={[
            { value: 'draft', label: 'Draft (hidden from the public)' },
            { value: 'active', label: 'Active (registration open)' },
            { value: 'paused', label: 'Paused (page visible, registration closed)' },
            { value: 'closed', label: 'Closed' },
          ]}
        />
        <Select
          label="Record attempt status"
          value={raStatus}
          onChange={(e) => setRaStatus(e.target.value as RecordAttemptStatus)}
          options={[
            { value: 'anticipated', label: 'Anticipated (no application yet)' },
            { value: 'application_submitted', label: 'Application submitted to Guinness World Records' },
            { value: 'approved', label: 'Approval received in writing from Guinness World Records' },
            { value: 'withdrawn', label: 'Withdrawn' },
          ]}
        />
        <Input label="Guinness World Records application / claim reference" value={reference} maxLength={120} onChange={(e) => setReference(e.target.value)} />
        <Input label="Confirmed record category (as worded by Guinness World Records)" value={category} maxLength={300} onChange={(e) => setCategory(e.target.value)} />
        <Input label="Attempt window starts (your local time)" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
        <Input label="Attempt window ends (your local time)" type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} />
        {raStatus === 'approved' ? (
          <Banner tone="warning">
            Saving “approval received” changes the public page and starts counting qualifying sales inside the window.
            Only choose it once you hold the written decision; it needs the reference, category and window.
          </Banner>
        ) : null}
        {error ? <Banner tone="danger">{error}</Banner> : null}
        <Button type="submit" loading={update.isPending}>Save</Button>
      </Form>
    </Card>
  );
}

function Milestones({ c }: { c: AdminCampaign }) {
  const update = useUpdateCampaign();
  const { show } = useToast();
  function toggle(key: string, done: boolean) {
    update.mutate(
      {
        milestones: c.milestones.map((m) =>
          m.key === key ? { ...m, completedAt: done ? new Date().toISOString() : null } : m,
        ),
      },
      { onError: (err) => show(errText(err, 'Couldn’t update the milestone.'), 'danger') },
    );
  }
  return (
    <Card aria-labelledby="ms-title">
      <h2 id="ms-title">The Road to June 2027</h2>
      <Muted>Tick a step only when it has actually happened. The public page shows exactly this list.</Muted>
      <List>
        {c.milestones.map((m) => (
          <li key={m.key}>
            <Check>
              <input type="checkbox" checked={Boolean(m.completedAt)} disabled={update.isPending} onChange={(e) => toggle(m.key, e.target.checked)} />
              {m.title}
              {m.targetLabel ? <Muted as="span"> · {m.targetLabel}</Muted> : null}
            </Check>
          </li>
        ))}
      </List>
    </Card>
  );
}

function Applications() {
  const { data, isLoading } = useAdminEnrollments();
  const decide = useDecideEnrollment();
  const { show } = useToast();
  const pending = (data ?? []).filter((e) => e.status === 'applied');
  const approved = (data ?? []).filter((e) => e.status === 'approved');
  return (
    <Card aria-labelledby="apps-title">
      <h2 id="apps-title">Truck applications</h2>
      {isLoading ? <Skeleton $h="80px" /> : null}
      {!isLoading && pending.length === 0 ? <Muted>No applications waiting.</Muted> : null}
      <List>
        {pending.map((e) => (
          <Row key={e.id}>
            <div>
              <strong>{e.businessName ?? e.businessId}</strong>
              <Muted>
                Permit confirmed: {e.permitsConfirmed ? 'yes' : 'no'} · Insurance confirmed:{' '}
                {e.insuranceConfirmed ? 'yes' : 'no'}
                {e.serviceAreas.length ? ` · Areas: ${e.serviceAreas.join(', ')}` : ''}
              </Muted>
              {e.note ? <Muted>“{e.note}”</Muted> : null}
            </div>
            <Actions>
              <Button size="compact" onClick={() => decide.mutate({ id: e.id, approve: true }, { onError: (err) => show(errText(err, 'Failed'), 'danger') })}>
                Approve
              </Button>
              <Button
                size="compact"
                variant="secondary"
                onClick={() => {
                  const note = window.prompt('Reason (shown to the operator):') ?? undefined;
                  decide.mutate({ id: e.id, approve: false, note }, { onError: (err) => show(errText(err, 'Failed'), 'danger') });
                }}
              >
                Reject
              </Button>
            </Actions>
          </Row>
        ))}
      </List>
      <Muted>{approved.length} approved truck{approved.length === 1 ? '' : 's'}.</Muted>
    </Card>
  );
}

const KINDS: CampaignEventKind[] = ['test_day', 'giveaway', 'sponsored_giveaway', 'record_attempt'];

function Events() {
  const events = useAdminEvents();
  const enrollments = useAdminEnrollments();
  const create = useCreateEvent();
  const setStatus = useSetEventStatus();
  const updateEvent = useUpdateEvent();
  const { show } = useToast();
  const approved = (enrollments.data ?? []).filter((e) => e.status === 'approved');

  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<CampaignEventKind>('test_day');
  const [area, setArea] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [capacity, setCapacity] = useState('');
  const [eligibility, setEligibility] = useState('One free ice cream per person while supplies last.');
  const [trucks, setTrucks] = useState<string[]>([]);
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const la = Number(lat);
    const ln = Number(lng);
    const hasPoint = lat.trim() !== '' && lng.trim() !== '';
    if (hasPoint && (!Number.isFinite(la) || !Number.isFinite(ln) || Math.abs(la) > 90 || Math.abs(ln) > 180)) {
      setError('Latitude and longitude must be valid numbers (or leave both empty).');
      return;
    }
    if (!start || !end) {
      setError('Set a start and an end time.');
      return;
    }
    try {
      await create.mutateAsync({
        title: title.trim(),
        kind,
        areaLabel: area.trim(),
        location: hasPoint ? { lat: la, lng: ln } : null,
        startsAt: fromLocalInput(start)!,
        endsAt: fromLocalInput(end)!,
        truckIds: trucks,
        capacity: capacity.trim() ? Number(capacity) : null,
        eligibility: eligibility.trim() || null,
      });
      show('Event scheduled.', 'success');
      setTitle('');
      setTrucks([]);
    } catch (err) {
      setError(errText(err, 'Couldn’t create the event.'));
    }
  }

  return (
    <Card aria-labelledby="events-admin-title">
      <h2 id="events-admin-title">Giveaway events</h2>
      <Form onSubmit={(e) => void submit(e)}>
        <Input label="Title" required minLength={3} maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="StreetServes Test Day" />
        <Select label="Kind" value={kind} onChange={(e) => setKind(e.target.value as CampaignEventKind)} options={KINDS.map((k) => ({ value: k, label: EVENT_KIND_LABEL[k] }))} />
        <Input label="Area (shown publicly; counts as a community served)" required maxLength={120} value={area} onChange={(e) => setArea(e.target.value)} placeholder="Downtown San José" />
        <Two>
          <Input label="Latitude (optional, for the map)" inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} />
          <Input label="Longitude (optional)" inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} />
        </Two>
        <Two>
          <Input label="Starts (your local time)" type="datetime-local" required value={start} onChange={(e) => setStart(e.target.value)} />
          <Input label="Ends" type="datetime-local" required value={end} onChange={(e) => setEnd(e.target.value)} />
        </Two>
        <Input label="Free ice creams available (leave empty for no cap)" inputMode="numeric" value={capacity} onChange={(e) => setCapacity(e.target.value.replace(/\D/g, ''))} />
        <TextArea label="Eligibility (shown publicly)" rows={2} maxLength={500} value={eligibility} onChange={(e) => setEligibility(e.target.value)} />
        <fieldset>
          <legend>Trucks on the roster (approved trucks only)</legend>
          {approved.length === 0 ? <Muted>No approved trucks yet.</Muted> : null}
          {approved.map((e) => (
            <Check key={e.businessId}>
              <input
                type="checkbox"
                checked={trucks.includes(e.businessId)}
                onChange={(ev) => setTrucks((cur) => (ev.target.checked ? [...cur, e.businessId] : cur.filter((x) => x !== e.businessId)))}
              />
              {e.businessName ?? e.businessId}
            </Check>
          ))}
        </fieldset>
        {error ? <Banner tone="danger">{error}</Banner> : null}
        <Button type="submit" loading={create.isPending}>Schedule event</Button>
      </Form>

      {events.isLoading ? <Skeleton $h="80px" /> : null}
      <List>
        {(events.data ?? []).map((ev) => (
          <Row key={ev.id}>
            <div>
              <strong>
                {EVENT_KIND_LABEL[ev.kind]} · {ev.title}
              </strong>
              <Muted>
                {formatEventWindow(ev.startsAt, ev.endsAt)} · {ev.areaLabel} · {EVENT_STATUS_LABEL[ev.status]}
              </Muted>
              <Muted className="tnum">
                Free ice creams given: {ev.complimentaryGiven.toLocaleString('en-US')}
                {ev.capacity != null ? ` of ${ev.capacity.toLocaleString('en-US')}` : ''} · Trucks:{' '}
                {ev.trucks.map((t) => t.name).join(', ') || 'none'}
              </Muted>
            </div>
            <Actions>
              {ev.status === 'scheduled' ? (
                <>
                  <Button size="compact" onClick={() => setStatus.mutate({ id: ev.id, status: 'live' }, { onError: (err) => show(errText(err, 'Failed'), 'danger') })}>
                    Open now
                  </Button>
                  <Button
                    size="compact"
                    variant="secondary"
                    onClick={() => {
                      const v = window.prompt('Free ice creams available (empty for no cap):', ev.capacity?.toString() ?? '');
                      if (v === null) return;
                      updateEvent.mutate(
                        { id: ev.id, patch: { capacity: v.trim() ? Number(v.replace(/\D/g, '')) : null } },
                        { onError: (err) => show(errText(err, 'Failed'), 'danger') },
                      );
                    }}
                  >
                    Edit cap
                  </Button>
                </>
              ) : null}
              {ev.status === 'live' ? (
                <Button size="compact" onClick={() => setStatus.mutate({ id: ev.id, status: 'completed' }, { onError: (err) => show(errText(err, 'Failed'), 'danger') })}>
                  Close event
                </Button>
              ) : null}
              {ev.status === 'scheduled' || ev.status === 'live' ? (
                <Button
                  size="compact"
                  variant="tertiary"
                  onClick={() => {
                    if (window.confirm(`Cancel “${ev.title}”?`)) {
                      setStatus.mutate({ id: ev.id, status: 'cancelled' }, { onError: (err) => show(errText(err, 'Failed'), 'danger') });
                    }
                  }}
                >
                  Cancel
                </Button>
              ) : null}
              {ev.complimentaryGiven > 0 ? (
                <Button size="compact" variant="tertiary" onClick={() => void downloadCampaignCsv('redemptions', ev.id).catch((err: unknown) => show(errText(err, 'Export failed'), 'danger'))}>
                  <Download size={14} aria-hidden /> CSV
                </Button>
              ) : null}
            </Actions>
          </Row>
        ))}
      </List>
    </Card>
  );
}

const EXPORTS: Array<{ kind: ExportKind; label: string }> = [
  { kind: 'redemptions', label: 'Free ice creams (complimentary)' },
  { kind: 'qualifying_sales', label: 'Qualifying record-attempt sales' },
  { kind: 'registrations', label: 'Registrations' },
];

function Reports() {
  const { data } = useRegistrationSummary();
  const { show } = useToast();
  return (
    <Card aria-labelledby="reports-title">
      <h2 id="reports-title">Reports</h2>
      {data ? (
        <Muted className="tnum">
          {data.total.toLocaleString('en-US')} registered · {data.recordChallenge.toLocaleString('en-US')} on the record
          challenge list · reminders by email {data.reminderConsent.email}, by text {data.reminderConsent.sms}
          {data.topZips.length ? ` · top ZIPs: ${data.topZips.slice(0, 5).map((z) => `${z.zip} (${z.count})`).join(', ')}` : ''}
        </Muted>
      ) : null}
      <Muted>Each export is its own file. Free ice creams and qualifying sales are never combined.</Muted>
      <Actions>
        {EXPORTS.map((x) => (
          <Button key={x.kind} size="compact" variant="secondary" onClick={() => void downloadCampaignCsv(x.kind).catch((err: unknown) => show(errText(err, 'Export failed'), 'danger'))}>
            <Download size={14} aria-hidden /> {x.label}
          </Button>
        ))}
      </Actions>
    </Card>
  );
}

function QualifyingSales() {
  const { data, isLoading } = useQualifyingSales();
  const verify = useVerifySale();
  const { show } = useToast();
  return (
    <Card aria-labelledby="qs-title">
      <h2 id="qs-title">Qualifying sales — verification</h2>
      <Muted>Paid orders from rostered trucks inside the approved window. Rejected sales never count.</Muted>
      {isLoading ? <Skeleton $h="60px" /> : null}
      {data && data.length === 0 ? <Muted>None recorded yet.</Muted> : null}
      <List>
        {(data ?? []).map((s) => (
          <Row key={s.id}>
            <div>
              <strong className="tnum">{s.quantity} item{s.quantity === 1 ? '' : 's'}</strong>
              <Muted>
                Order {s.orderId} · {new Date(s.paidAt).toLocaleString('en-US')} · {s.verificationStatus}
              </Muted>
            </div>
            <Actions>
              <Button size="compact" disabled={s.verificationStatus === 'verified'} onClick={() => verify.mutate({ id: s.id, status: 'verified' }, { onError: (err) => show(errText(err, 'Failed'), 'danger') })}>
                Verify
              </Button>
              <Button
                size="compact"
                variant="secondary"
                disabled={s.verificationStatus === 'rejected'}
                onClick={() => {
                  const note = window.prompt('Why is this sale rejected?') ?? undefined;
                  verify.mutate({ id: s.id, status: 'rejected', note }, { onError: (err) => show(errText(err, 'Failed'), 'danger') });
                }}
              >
                Reject
              </Button>
            </Actions>
          </Row>
        ))}
      </List>
    </Card>
  );
}

const Page = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[4]}px;
  h1 {
    font-size: 24px;
  }
  a {
    color: ${({ theme }) => theme.color.accentPrimaryText};
  }
`;

const Card = styled.section`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  padding: ${({ theme }) => theme.space[4]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  border: 1px solid ${({ theme }) => theme.color.line};
  h2 {
    font-size: 18px;
  }
`;

const Form = styled.form`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  fieldset {
    border: 0;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 6px;
  }
  legend {
    font-size: 14px;
    font-weight: 700;
    margin-bottom: 4px;
  }
`;

const Two = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space[3]}px;
  @media (min-width: 640px) {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
`;

const List = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
`;

const Row = styled.li`
  display: grid;
  gap: ${({ theme }) => theme.space[2]}px;
  padding: ${({ theme }) => theme.space[3]}px;
  border-radius: ${({ theme }) => theme.radius.card}px;
  border: 1px solid ${({ theme }) => theme.color.line};
  @media (min-width: 720px) {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
  }
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space[2]}px;
`;

const Muted = styled.p`
  font-size: 13px;
  color: ${({ theme }) => theme.color.textSecondary};
  overflow-wrap: anywhere;
`;

const Check = styled.label`
  display: flex;
  gap: 10px;
  align-items: flex-start;
  font-size: 15px;
  input {
    flex: none;
    width: 18px;
    height: 18px;
    accent-color: ${({ theme }) => theme.color.accentPrimary};
  }
`;
