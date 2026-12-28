'use client';

/**
 * `/operator` — the taxi company / independent driver portal (spec §6.6): register, then a short list
 * of steps with one open at a time. The roof light at the top fills as steps are finished.
 * A step counts as finished only from what the server holds; nothing is marked approved here.
 */
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import styled from 'styled-components';
import { Check, ChevronDown, FileUp } from 'lucide-react';
import { Banner } from '@/components/feedback/Banner';
import { Skeleton } from '@/components/feedback/Skeleton';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { display } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
import { AppApiError } from '@/lib/api/errors';
import { env } from '@/lib/env';
import { formatCents } from '@/lib/money';
import { DOC_LABEL, VERIFICATION_LABEL, operatorCopy, rideCopy } from '../content';
import {
  useAddVehicle,
  useInviteDriver,
  useOperatorPortal,
  useRegisterOperator,
  useRideImpact,
  useSetTariff,
  useSubmitOperator,
  useUpdateMember,
  useUpdateOperator,
  useUploadDocument,
  type DocSubject,
  type DocType,
  type OperatorDocument,
  type OperatorPortal as Portal,
} from '../transport.api';
import { Big, bleed, BigButton, Choices, Mid, Page, Plate, RoofLight, Sheet, Small, Stack, Text, ToggleRow } from './parts';

function errorText(err: unknown) {
  return err instanceof AppApiError || err instanceof Error ? err.message : 'Something went wrong. Try again.';
}
const dollars = (s: string) => Math.round(Number(s || '0') * 100);
/** A document that still counts: waiting for review, or approved. */
const inHand = (d: OperatorDocument | null) => d?.status === 'pending' || d?.status === 'approved';

export function OperatorPortal() {
  const portal = useOperatorPortal();
  if (portal.isLoading) return <Skeleton $h="320px" $radius={24} />;
  if (portal.isError) return <Banner tone="danger">The operator portal couldn’t load.</Banner>;
  const p = portal.data!;
  if (!p.operator) return <Register />;
  return <Manage p={p} />;
}

function Hero({ lit, title, children }: { lit: number; title: string; children: ReactNode }) {
  return (
    <HeroBand>
      <RoofLight lit={lit} />
      <HeroText>
        <Big>{title}</Big>
        {children}
      </HeroText>
    </HeroBand>
  );
}

function Register() {
  const reg = useRegisterOperator();
  const market = useRideImpact(env.defaultCity);
  const [kind, setKind] = useState<'individual' | 'company'>('individual');
  const [f, setF] = useState({ legalName: '', dba: '', einLast4: '', permitNumber: '', permitJurisdiction: '', contactPhone: '', contactEmail: '', displayName: '' });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
  const closed = market.data?.open === false;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const opt = (v: string) => (v.trim() ? v.trim() : undefined);
    reg.mutate({
      kind,
      legalName: f.legalName.trim(),
      dba: opt(f.dba),
      einLast4: opt(f.einLast4),
      permitNumber: opt(f.permitNumber),
      permitJurisdiction: opt(f.permitJurisdiction),
      contactPhone: f.contactPhone.trim(),
      contactEmail: f.contactEmail.trim(),
      displayName: opt(f.displayName),
      city: env.defaultCity,
    });
  };
  return (
    <Page>
      <Hero lit={0} title="Your taxi. Your fares. Your business.">
        <Text>{operatorCopy.intro}</Text>
      </Hero>
      <Stack as="section" aria-labelledby="need-h">
        <Mid id="need-h">Have these ready</Mid>
        <Need>
          <li>Taxi operating permit</li>
          <li>Commercial insurance certificate</li>
          <li>Driver licence</li>
          <li>Vehicle registration and inspection</li>
          <li>The rates you are licensed to charge</li>
        </Need>
      </Stack>
      {closed ? (
        <Banner tone="info" title="Registration opens with your city">
          {rideCopy.closed}
        </Banner>
      ) : (
        <Sheet as="form" onSubmit={submit} aria-labelledby="reg-h">
          <Mid id="reg-h">Register your taxi business</Mid>
          <Choices
            label="I am"
            value={kind === 'company' ? 1 : 0}
            onChange={(v) => setKind(v ? 'company' : 'individual')}
            options={[
              { value: 0, label: 'I drive my own taxi' },
              { value: 1, label: 'I run a taxi company' },
            ]}
          />
          <Input label="Legal business name" required value={f.legalName} onChange={set('legalName')} />
          <Input label="Trading name (optional)" value={f.dba} onChange={set('dba')} />
          {kind === 'individual' ? <Input label="Name passengers see" value={f.displayName} onChange={set('displayName')} /> : null}
          <Input label="Business phone" type="tel" required value={f.contactPhone} onChange={set('contactPhone')} />
          <Input label="Business email" type="email" required value={f.contactEmail} onChange={set('contactEmail')} />
          <Input label="Taxi permit number" value={f.permitNumber} onChange={set('permitNumber')} />
          <Input label="Issued by (city or county)" value={f.permitJurisdiction} onChange={set('permitJurisdiction')} />
          <Input label="EIN, last 4 digits (optional)" inputMode="numeric" maxLength={4} value={f.einLast4} onChange={set('einLast4')} hint={operatorCopy.einNote} />
          {reg.isError ? <Banner tone="warning">{errorText(reg.error)}</Banner> : null}
          <BigButton type="submit" disabled={reg.isPending} aria-busy={reg.isPending}>
            {reg.isPending ? 'Registering…' : 'Register'}
          </BigButton>
        </Sheet>
      )}
    </Page>
  );
}

interface StepDef {
  id: string;
  title: string;
  summary: string;
  done: boolean;
  body: ReactNode;
}

function Manage({ p }: { p: Portal }) {
  const op = p.operator!;
  const me = p.membership!;
  const submit = useSubmitOperator(op.id);
  const update = useUpdateOperator(op.id);
  const docFor = (subject: DocSubject, id: string, type: DocType) => {
    const all = p.documents.filter((d) => d.subjectType === subject && d.subjectId === id && d.docType === type);
    return all.find(inHand) ?? all[0] ?? null;
  };
  // A company owner who doesn't drive needs no licence.
  const drives = !(me.isOwner && op.kind === 'company');
  const people = me.isOwner && op.kind === 'company' ? p.members.filter((m) => m.status === 'active' && m.role === 'driver') : [me];
  const businessDocs: DocItem[] = (['operating_permit', 'commercial_insurance'] as DocType[]).map((t) => ({ subject: 'operator', id: op.id, type: t, doc: docFor('operator', op.id, t) }));
  const driverDocs: DocItem[] = people.flatMap((m) =>
    (['driver_licence', 'taxi_permit'] as DocType[]).map((t) => ({ subject: 'member' as const, id: m.id, type: t, doc: docFor('member', m.id, t), who: op.kind === 'company' ? (m.displayName ?? 'Driver') : undefined, optional: t === 'taxi_permit' })),
  );
  const vehicleDocs: DocItem[] = p.vehicles.flatMap((v) =>
    (['vehicle_registration', 'vehicle_inspection'] as DocType[]).map((t) => ({ subject: 'vehicle' as const, id: v.id, type: t, doc: docFor('vehicle', v.id, t), who: v.plate })),
  );
  const have = (items: DocItem[]) => items.filter((i) => !i.optional).every((i) => inHand(i.doc));
  const count = (items: DocItem[]) => {
    const need = items.filter((i) => !i.optional);
    return `${need.filter((i) => inHand(i.doc)).length} of ${need.length} uploaded`;
  };

  const steps: StepDef[] = [];
  if (me.isOwner) {
    steps.push({ id: 'business', title: 'Business documents', summary: count(businessDocs), done: have(businessDocs), body: <Docs items={businessDocs} /> });
  }
  if (drives) {
    steps.push({
      id: 'licence',
      title: 'Your licence',
      summary: me.licenceExpiresAt ? VERIFICATION_LABEL[me.driverStatus] : 'Class and expiry date',
      done: Boolean(me.licenceExpiresAt) && have(driverDocs),
      body: (
        <Stack $gap={24}>
          <DriverDetails p={p} />
          <Docs items={driverDocs} />
        </Stack>
      ),
    });
  }
  if (me.isOwner) {
    steps.push(
      {
        id: 'vehicle',
        title: p.vehicles.length > 1 ? 'Your vehicles' : 'Your vehicle',
        summary: p.vehicles.length ? count(vehicleDocs) : 'Add the taxi you drive',
        done: p.vehicles.length > 0 && have(vehicleDocs),
        body: <Vehicles p={p} docs={vehicleDocs} />,
      },
      {
        id: 'rates',
        title: 'Your rates',
        summary: p.tariff ? `${formatCents(p.tariff.baseCents)} base, ${formatCents(p.tariff.perMileCents)} a mile` : 'What passengers are quoted',
        done: Boolean(p.tariff),
        body: <Rates p={p} />,
      },
      {
        id: 'checks',
        title: 'Background checks',
        summary: op.backgroundCheckAttestedAt ? 'Confirmed' : 'Your confirmation',
        done: Boolean(op.backgroundCheckAttestedAt),
        body: (
          <Stack>
            <ToggleRow
              checked={Boolean(op.backgroundCheckAttestedAt)}
              disabled={Boolean(op.backgroundCheckAttestedAt) || update.isPending}
              onChange={(on) => on && update.mutate({ backgroundCheckAttested: true })}
              label={operatorCopy.attest}
            />
            {update.isError ? <Banner tone="warning">{errorText(update.error)}</Banner> : null}
          </Stack>
        ),
      },
    );
    if (op.kind === 'company') {
      steps.push({
        id: 'drivers',
        title: 'Your drivers',
        summary: people.length ? `${people.length} joined` : 'Invite the people who drive',
        done: people.length > 0,
        body: (
          <Stack $gap={24}>
            <Invite operatorId={op.id} />
            {driverDocs.length ? <Docs items={driverDocs} /> : null}
            <Stack>
              <strong>Who receives ride earnings</strong>
              <Choices
                label="Who receives ride earnings"
                value={op.payoutPolicy === 'driver' ? 1 : 0}
                onChange={(v) => update.mutate({ payoutPolicy: v ? 'driver' : 'company' })}
                options={[
                  { value: 0, label: 'The company' },
                  { value: 1, label: 'Each driver' },
                ]}
              />
            </Stack>
          </Stack>
        ),
      });
    }
  }

  const doneCount = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done)?.id ?? null;
  const [choice, setChoice] = useState<string | null | undefined>(undefined);
  // Finishing a step hands over to the next unfinished one.
  useEffect(() => setChoice(undefined), [doneCount]);
  const open = choice === undefined ? next : choice;

  const canSubmit = me.isOwner && (op.status === 'draft' || op.status === 'rejected');
  const left = steps.length - doneCount;
  const headline =
    op.status === 'approved' && left === 0
      ? 'You’re approved.'
      : op.status === 'pending'
        ? 'We’re checking your papers.'
        : left === 0
          ? 'Everything’s here.'
          : `${left} ${left === 1 ? 'step' : 'steps'} to go.`;

  return (
    <Page>
      <Hero lit={steps.length ? doneCount / steps.length : 1} title={headline}>
        <Text>
          {op.dba ?? op.legalName}. Status: <Status data-status={op.status}>{VERIFICATION_LABEL[op.status]}</Status>
        </Text>
        {op.status === 'approved' ? <DriveLink href="/drive/taxi">Go to your driver screen</DriveLink> : <Text>{operatorCopy.reviewNote}</Text>}
      </Hero>
      {op.statusReason ? <Banner tone="warning">{op.statusReason}</Banner> : null}

      <Steps>
        {steps.map((s, i) => {
          const isOpen = open === s.id;
          return (
            <Step key={s.id} $open={isOpen}>
              <StepButton type="button" aria-expanded={isOpen} aria-controls={`step-${s.id}`} onClick={() => setChoice(isOpen ? null : s.id)}>
                <Mark data-done={s.done || undefined}>{s.done ? <Check size={22} strokeWidth={3} aria-hidden /> : i + 1}</Mark>
                <span>
                  <strong>{s.title}</strong>
                  <small>{s.summary}</small>
                </span>
                <ChevronDown size={22} aria-hidden />
              </StepButton>
              <StepBody id={`step-${s.id}`} role="region" aria-label={s.title} hidden={!isOpen}>
                {s.body}
              </StepBody>
            </Step>
          );
        })}
      </Steps>

      {canSubmit ? (
        <Stack>
          {submit.isError ? <Banner tone="warning">{errorText(submit.error)}</Banner> : null}
          {left ? <Small>Finish every step to send your application.</Small> : null}
          <BigButton type="button" onClick={() => submit.mutate(undefined)} disabled={left > 0 || submit.isPending} aria-busy={submit.isPending}>
            Submit for review
          </BigButton>
        </Stack>
      ) : null}
    </Page>
  );
}

function DriverDetails({ p }: { p: Portal }) {
  const me = p.membership!;
  const update = useUpdateMember();
  const [licenceClass, setClass] = useState(me.licenceClass ?? '');
  const [expires, setExpires] = useState(me.licenceExpiresAt?.slice(0, 10) ?? '');
  const [medallion, setMedallion] = useState(me.permitMedallion ?? '');
  const [ecName, setEcName] = useState('');
  const [ecPhone, setEcPhone] = useState('');
  return (
    <Stack
      as="form"
      aria-label="Your driver details"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        update.mutate({
          id: me.id,
          licenceClass: licenceClass || undefined,
          licenceExpiresAt: expires ? new Date(`${expires}T23:59:59`).toISOString() : undefined,
          permitMedallion: medallion || undefined,
          ...(ecName ? { emergencyContactName: ecName } : {}),
          ...(ecPhone ? { emergencyContactPhone: ecPhone } : {}),
        });
      }}
    >
      {me.driverStatusReason ? <Banner tone="warning">{me.driverStatusReason}</Banner> : null}
      <Pair>
        <Input label="Licence class" value={licenceClass} onChange={(e) => setClass(e.target.value)} />
        <Input label="Licence expires" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
      </Pair>
      <Input label="Taxi permit / medallion (if your city issues one)" value={medallion} onChange={(e) => setMedallion(e.target.value)} />
      <Input label="Emergency contact name" value={ecName} onChange={(e) => setEcName(e.target.value)} />
      <Input label="Emergency contact phone" type="tel" value={ecPhone} onChange={(e) => setEcPhone(e.target.value)} />
      {update.isError ? <Banner tone="warning">{errorText(update.error)}</Banner> : null}
      <Button type="submit" variant="secondary" fullWidth loading={update.isPending}>
        Save details
      </Button>
      {update.isSuccess ? <Small role="status">Saved.</Small> : null}
    </Stack>
  );
}

interface DocItem {
  subject: DocSubject;
  id: string;
  type: DocType;
  doc: OperatorDocument | null;
  who?: string;
  optional?: boolean;
}

function Docs({ items }: { items: DocItem[] }) {
  return (
    <Stack $gap={20}>
      {items.map((it) => (
        <DocRow key={`${it.subject}-${it.id}-${it.type}`} {...it} />
      ))}
    </Stack>
  );
}

const DOC_STATUS: Record<OperatorDocument['status'], string> = { pending: 'Under review', approved: 'Approved', expired: 'Expired', rejected: 'Rejected' };

function DocRow({ subject, id, type, doc, who, optional }: DocItem) {
  const upload = useUploadDocument();
  const [file, setFile] = useState<File | null>(null);
  const [expires, setExpires] = useState('');
  const [renewing, setRenewing] = useState(false);
  const asking = !inHand(doc) || renewing;
  return (
    <Doc data-in={inHand(doc) || undefined}>
      <div>
        <strong>{DOC_LABEL[type]}</strong>
        <Small>
          {[who, optional ? 'only if your city issues one' : null].filter(Boolean).join(', ')}
        </Small>
        {doc ? (
          <Small>
            {DOC_STATUS[doc.status]}, expires {new Date(doc.expiresAt).toLocaleDateString('en-US', { dateStyle: 'medium' })}
            {doc.reason ? `. ${doc.reason}` : ''}
          </Small>
        ) : (
          <Small>Not uploaded</Small>
        )}
      </div>
      {asking ? (
        <Stack
          as="form"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (!file || !expires) return;
            upload.mutate(
              { file, subjectType: subject, subjectId: id, docType: type, expiresAt: expires },
              {
                onSuccess: () => {
                  setFile(null);
                  setRenewing(false);
                },
              },
            );
          }}
        >
          <Drop data-chosen={file ? true : undefined}>
            <FileUp size={24} aria-hidden />
            <span>{file ? file.name : 'Take a photo or choose a file'}</span>
            <input type="file" aria-label={`${DOC_LABEL[type]} file (PDF, JPG or PNG)`} accept="application/pdf,image/jpeg,image/png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </Drop>
          <Input label="Expires" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
          {upload.isError ? <Banner tone="warning">{errorText(upload.error)}</Banner> : null}
          <Button type="submit" fullWidth disabled={!file || !expires || upload.isPending} loading={upload.isPending}>
            Upload
          </Button>
        </Stack>
      ) : doc?.status === 'approved' ? (
        <Button variant="tertiary" size="compact" onClick={() => setRenewing(true)}>
          Upload renewal
        </Button>
      ) : null}
    </Doc>
  );
}

const NO_VEHICLE = { make: '', model: '', year: '', plate: '', plateState: 'CA', seats: '4' };

function Vehicles({ p, docs }: { p: Portal; docs: DocItem[] }) {
  const add = useAddVehicle(p.operator!.id);
  const [v, setV] = useState(NO_VEHICLE);
  const [wav, setWav] = useState(false);
  const [adding, setAdding] = useState(false);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [k]: e.target.value }));
  return (
    <Stack $gap={24}>
      {p.vehicles.map((x) => (
        <Stack key={x.id} $gap={16}>
          <Plate>{x.plate}</Plate>
          <Text>
            {x.year} {x.make} {x.model}, {x.seats} seats
            {x.wheelchairAccessible ? (x.wheelchairVerified ? ', wheelchair-accessible (verified)' : ', wheelchair-accessible (awaiting check)') : ''}
          </Text>
          <Docs items={docs.filter((d) => d.id === x.id).map((d) => ({ ...d, who: undefined }))} />
        </Stack>
      ))}
      {p.vehicles.length && !adding ? (
        <Button variant="secondary" fullWidth onClick={() => setAdding(true)}>
          Add another vehicle
        </Button>
      ) : (
        <Stack
          as="form"
          aria-label="Add a vehicle"
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            add.mutate(
              { make: v.make, model: v.model, year: Number(v.year), plate: v.plate, plateState: v.plateState, seats: Number(v.seats), wheelchairAccessible: wav },
              {
                onSuccess: () => {
                  setV(NO_VEHICLE);
                  setAdding(false);
                },
              },
            );
          }}
        >
          <Pair>
            <Input label="Make" required value={v.make} onChange={set('make')} />
            <Input label="Model" required value={v.model} onChange={set('model')} />
            <Input label="Year" required inputMode="numeric" value={v.year} onChange={set('year')} />
            <Input label="Seats" required inputMode="numeric" value={v.seats} onChange={set('seats')} />
            <Input label="Plate" required value={v.plate} onChange={set('plate')} />
            <Input label="State" required maxLength={2} value={v.plateState} onChange={set('plateState')} />
          </Pair>
          <ToggleRow checked={wav} onChange={setWav} label="Wheelchair-accessible (we check before offering accessible rides)" />
          {add.isError ? <Banner tone="warning">{errorText(add.error)}</Banner> : null}
          <Button type="submit" fullWidth loading={add.isPending}>
            Add vehicle
          </Button>
        </Stack>
      )}
    </Stack>
  );
}

function Rates({ p }: { p: Portal }) {
  const set = useSetTariff(p.operator!.id);
  const t = p.tariff;
  const [r, setR] = useState({
    base: t ? (t.baseCents / 100).toFixed(2) : '',
    perMile: t ? (t.perMileCents / 100).toFixed(2) : '',
    perMinute: t ? (t.perMinuteCents / 100).toFixed(2) : '',
    minimum: t ? (t.minimumFareCents / 100).toFixed(2) : '',
  });
  const [attest, setAttest] = useState(false);
  const field = (k: keyof typeof r) => (e: { target: { value: string } }) => setR((x) => ({ ...x, [k]: e.target.value.replace(/[^0-9.]/g, '') }));
  const example = Math.max(dollars(r.minimum), dollars(r.base) + 5 * dollars(r.perMile) + 15 * dollars(r.perMinute));
  const filled = Boolean(r.base && r.perMile);
  return (
    <Stack
      as="form"
      aria-label="Your rates"
      $gap={16}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        set.mutate(
          { baseCents: dollars(r.base), perMileCents: dollars(r.perMile), perMinuteCents: dollars(r.perMinute), minimumFareCents: dollars(r.minimum), attested: true },
          { onSuccess: () => setAttest(false) },
        );
      }}
    >
      <Pair>
        <Input label="Base ($)" inputMode="decimal" value={r.base} onChange={field('base')} />
        <Input label="Per mile ($)" inputMode="decimal" value={r.perMile} onChange={field('perMile')} />
        <Input label="Per minute ($)" inputMode="decimal" value={r.perMinute} onChange={field('perMinute')} />
        <Input label="Minimum fare ($)" inputMode="decimal" value={r.minimum} onChange={field('minimum')} />
      </Pair>
      <Meter>
        <output className="tnum" aria-live="polite">
          {formatCents(example)}
        </output>
        <span>Example: 5 miles in 15 minutes at these rates</span>
      </Meter>
      <ToggleRow checked={attest} onChange={setAttest} label={operatorCopy.tariffAttest} />
      {set.isError ? <Banner tone="warning">{errorText(set.error)}</Banner> : null}
      <Button type="submit" fullWidth disabled={!attest || !filled || set.isPending} loading={set.isPending}>
        Save rates
      </Button>
    </Stack>
  );
}

function Invite({ operatorId }: { operatorId: string }) {
  const invite = useInviteDriver(operatorId);
  const [email, setEmail] = useState('');
  return (
    <Stack
      as="form"
      aria-label="Invite a driver"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        invite.mutate({ email });
      }}
    >
      <Input label="Driver’s email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      {invite.isError ? <Banner tone="warning">{errorText(invite.error)}</Banner> : null}
      {invite.data ? (
        <Banner tone="success" title="Invite created">
          Send this link to the driver (valid 7 days): <Code>{invite.data.inviteUrl}</Code>
        </Banner>
      ) : null}
      <Button type="submit" fullWidth loading={invite.isPending}>
        Create invite link
      </Button>
    </Stack>
  );
}

const HeroBand = styled.header`
  ${bleed}
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  margin-top: -${({ theme }) => theme.space[4]}px;
  padding-top: 24px;
  overflow: hidden;
  background: ${paint.navy};
  color: ${paint.white};
`;
const HeroText = styled.div`
  ${bleed}
  position: relative;
  display: grid;
  gap: 12px;
  padding-block: 26px 32px;
  background: ${paint.navy};
  ${Text} {
    color: ${paint.mist};
  }
`;
const Status = styled.strong`
  color: ${paint.white};
  &[data-status='approved'] {
    color: ${paint.mint};
  }
  &[data-status='rejected'],
  &[data-status='suspended'],
  &[data-status='expired'] {
    color: ${paint.pink};
  }
`;
const DriveLink = styled(Link)`
  display: inline-grid;
  align-items: center;
  justify-self: start;
  min-height: 48px;
  padding: 0 20px;
  border-radius: 14px;
  background: ${paint.white};
  color: ${paint.navy};
  font-weight: 750;
  text-decoration: none;
`;
const Need = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  li {
    ${display}
    padding: 14px 0;
    font-size: 21px;
    line-height: 1.15;
    border-bottom: 1px solid ${({ theme }) => theme.color.line2};
  }
`;
const Steps = styled.div`
  ${bleed}
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  margin-top: -28px;
`;
const Step = styled.section<{ $open: boolean }>`
  ${bleed}
  background: ${({ theme, $open }) => ($open ? theme.color.surfaceRaised : 'transparent')};
  border-bottom: 1px solid ${({ theme }) => theme.color.line2};
`;
const StepButton = styled.button`
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  gap: 14px;
  align-items: center;
  width: 100%;
  min-height: 84px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
  span {
    display: grid;
    gap: 3px;
  }
  strong {
    ${display}
    font-size: 22px;
  }
  small {
    font-size: 14px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
  > svg {
    transition: transform 200ms;
  }
  &[aria-expanded='true'] > svg {
    transform: rotate(180deg);
  }
`;
const Mark = styled.i`
  ${display}
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 14px;
  font-style: normal;
  font-size: 22px;
  box-shadow: inset 0 0 0 2px ${({ theme }) => theme.color.textTertiary};
  &[data-done] {
    background: #ffcf3f;
    color: ${paint.ink};
    box-shadow: none;
  }
`;
const StepBody = styled.div`
  padding: 4px 0 28px;
`;
const Pair = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  align-items: end;
`;
const Doc = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
`;
/** The whole area takes a tap; the real file input covers it. */
const Drop = styled.div`
  position: relative;
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 8px;
  min-height: 104px;
  padding: 14px;
  border: 2px dashed ${({ theme }) => theme.color.textTertiary};
  border-radius: 18px;
  font-size: 16px;
  font-weight: 650;
  text-align: center;
  overflow-wrap: anywhere;
  &[data-chosen] {
    border-style: solid;
    border-color: ${paint.brick};
  }
  input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }
  &:focus-within {
    outline: 3px solid ${({ theme }) => theme.color.accentSecondary};
    outline-offset: 3px;
  }
`;
const Meter = styled.p`
  display: grid;
  gap: 6px;
  padding: 16px;
  border-radius: 18px;
  background: #1c1206;
  color: #e7c79a;
  font-size: 14px;
  output {
    ${display}
    font-size: 52px;
    letter-spacing: 0.02em;
    color: #ffb84a;
    text-shadow: 0 0 18px rgba(255, 150, 30, 0.55);
  }
`;
const Code = styled.code`
  word-break: break-all;
`;
