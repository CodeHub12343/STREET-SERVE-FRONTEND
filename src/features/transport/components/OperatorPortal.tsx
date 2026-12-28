'use client';

/**
 * `/operator` — the taxi company / independent driver portal (spec §6.6):
 * register → licence details → vehicles → documents (private upload, reviewed by a person) →
 * rates (attested) → background-check attestation → submit for review → invite drivers.
 * Every status shown comes from the server; nothing is marked approved here.
 */
import { useState, type FormEvent } from 'react';
import styled from 'styled-components';
import { Banner } from '@/components/feedback/Banner';
import { Skeleton } from '@/components/feedback/Skeleton';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { Select } from '@/components/primitives/Select';
import { Switch } from '@/components/primitives/Switch';
import { AppApiError } from '@/lib/api/errors';
import { env } from '@/lib/env';
import { formatCents } from '@/lib/money';
import { DOC_LABEL, VERIFICATION_LABEL, operatorCopy } from '../content';
import {
  useAddVehicle,
  useInviteDriver,
  useOperatorPortal,
  useRegisterOperator,
  useSetTariff,
  useSubmitOperator,
  useUpdateMember,
  useUpdateOperator,
  useUploadDocument,
  type DocSubject,
  type DocType,
  type OperatorPortal as Portal,
} from '../transport.api';

function errorText(err: unknown) {
  return err instanceof AppApiError || err instanceof Error ? err.message : 'Something went wrong. Try again.';
}
const dollars = (s: string) => Math.round(Number(s || '0') * 100);

export function OperatorPortal() {
  const portal = useOperatorPortal();
  if (portal.isLoading) return <Skeleton $h="260px" $radius={16} />;
  if (portal.isError) return <Banner tone="danger">The operator portal couldn’t load.</Banner>;
  const p = portal.data!;
  if (!p.operator) return <Register />;
  return <Manage p={p} />;
}

function Register() {
  const reg = useRegisterOperator();
  const [kind, setKind] = useState<'individual' | 'company'>('individual');
  const [f, setF] = useState({ legalName: '', dba: '', einLast4: '', permitNumber: '', permitJurisdiction: '', contactPhone: '', contactEmail: '', displayName: '' });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));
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
    <Card as="form" onSubmit={submit} aria-labelledby="reg-h">
      <H2 id="reg-h">Register your taxi business</H2>
      <Muted>{operatorCopy.intro}</Muted>
      <Select
        label="I am"
        value={kind}
        onChange={(e) => setKind(e.target.value as 'individual' | 'company')}
        options={[
          { value: 'individual', label: 'An independent taxi driver (I drive my own taxi)' },
          { value: 'company', label: 'A taxi company with drivers' },
        ]}
      />
      <Input label="Legal business name" required value={f.legalName} onChange={set('legalName')} />
      <Input label="Trading name (optional)" value={f.dba} onChange={set('dba')} />
      {kind === 'individual' ? <Input label="Name passengers see" value={f.displayName} onChange={set('displayName')} /> : null}
      <Input label="EIN, last 4 digits (optional)" inputMode="numeric" maxLength={4} value={f.einLast4} onChange={set('einLast4')} hint={operatorCopy.einNote} />
      <Input label="Taxi permit number" value={f.permitNumber} onChange={set('permitNumber')} />
      <Input label="Issued by (city or county)" value={f.permitJurisdiction} onChange={set('permitJurisdiction')} />
      <Input label="Business phone" type="tel" required value={f.contactPhone} onChange={set('contactPhone')} />
      <Input label="Business email" type="email" required value={f.contactEmail} onChange={set('contactEmail')} />
      {reg.isError ? <Banner tone="warning">{errorText(reg.error)}</Banner> : null}
      <Button type="submit" loading={reg.isPending}>Register</Button>
    </Card>
  );
}

function Manage({ p }: { p: Portal }) {
  const op = p.operator!;
  const me = p.membership!;
  const submit = useSubmitOperator(op.id);
  const update = useUpdateOperator(op.id);
  const docFor = (subject: DocSubject, id: string, type: DocType) =>
    p.documents.filter((d) => d.subjectType === subject && d.subjectId === id && d.docType === type)[0] ?? null;

  return (
    <Page>
      <Card as="section" aria-labelledby="st-h">
        <Head>
          <H2 id="st-h">{op.dba ?? op.legalName}</H2>
          <Status data-status={op.status}>{VERIFICATION_LABEL[op.status]}</Status>
        </Head>
        {op.statusReason ? <Banner tone="warning">{op.statusReason}</Banner> : null}
        <Muted>{operatorCopy.reviewNote}</Muted>
        {me.isOwner ? (
          <>
            <Switch
              checked={Boolean(op.backgroundCheckAttestedAt)}
              disabled={Boolean(op.backgroundCheckAttestedAt) || update.isPending}
              onChange={(on) => on && update.mutate({ backgroundCheckAttested: true })}
              label={operatorCopy.attest}
            />
            {op.kind === 'company' ? (
              <Select
                label="Who receives ride earnings"
                value={op.payoutPolicy}
                onChange={(e) => update.mutate({ payoutPolicy: e.target.value })}
                options={[
                  { value: 'company', label: 'The company (paid to the owner’s payout account)' },
                  { value: 'driver', label: 'Each driver, to their own payout account' },
                ]}
              />
            ) : null}
            {update.isError ? <Banner tone="warning">{errorText(update.error)}</Banner> : null}
            {op.status === 'draft' || op.status === 'rejected' ? (
              <>
                {submit.isError ? <Banner tone="warning">{errorText(submit.error)}</Banner> : null}
                <Button onClick={() => submit.mutate(undefined)} loading={submit.isPending}>Submit for review</Button>
              </>
            ) : null}
          </>
        ) : null}
      </Card>

      {me.isOwner ? (
        <Docs
          title="Business documents"
          items={(['operating_permit', 'commercial_insurance'] as DocType[]).map((t) => ({ subject: 'operator' as const, id: op.id, type: t, doc: docFor('operator', op.id, t) }))}
        />
      ) : null}

      <DriverDetails p={p} />

      <Docs
        title="Driver documents"
        items={(me.isOwner ? p.members.filter((m) => m.status === 'active') : [me]).flatMap((m) =>
          (['driver_licence', 'taxi_permit'] as DocType[]).map((t) => ({ subject: 'member' as const, id: m.id, type: t, doc: docFor('member', m.id, t), who: m.displayName ?? 'Driver' })),
        )}
      />

      {me.isOwner ? (
        <>
          <Vehicles p={p} />
          <Docs
            title="Vehicle documents"
            items={p.vehicles.flatMap((v) =>
              (['vehicle_registration', 'vehicle_inspection'] as DocType[]).map((t) => ({ subject: 'vehicle' as const, id: v.id, type: t, doc: docFor('vehicle', v.id, t), who: v.plate })),
            )}
          />
          <Rates p={p} />
          {op.kind === 'company' ? <Invite operatorId={op.id} /> : null}
        </>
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
  // A company owner who doesn't drive needs no licence.
  if (me.role === 'owner' && p.operator!.kind === 'company') return null;
  return (
    <Card
      as="form"
      aria-labelledby="dd-h"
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
      <Head>
        <H2 id="dd-h">Your driver details</H2>
        <Status data-status={me.driverStatus}>{VERIFICATION_LABEL[me.driverStatus]}</Status>
      </Head>
      {me.driverStatusReason ? <Banner tone="warning">{me.driverStatusReason}</Banner> : null}
      <Input label="Licence class" value={licenceClass} onChange={(e) => setClass(e.target.value)} />
      <Input label="Licence expires" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
      <Input label="Taxi permit / medallion (if your city issues one)" value={medallion} onChange={(e) => setMedallion(e.target.value)} />
      <Input label="Emergency contact name" value={ecName} onChange={(e) => setEcName(e.target.value)} />
      <Input label="Emergency contact phone" type="tel" value={ecPhone} onChange={(e) => setEcPhone(e.target.value)} />
      {update.isError ? <Banner tone="warning">{errorText(update.error)}</Banner> : null}
      <Button type="submit" variant="secondary" loading={update.isPending}>Save details</Button>
    </Card>
  );
}

function Docs({ title, items }: { title: string; items: { subject: DocSubject; id: string; type: DocType; doc: Portal['documents'][number] | null; who?: string }[] }) {
  if (!items.length) return null;
  return (
    <Card as="section" aria-label={title}>
      <H2>{title}</H2>
      {items.map((it) => (
        <DocRow key={`${it.subject}-${it.id}-${it.type}`} {...it} />
      ))}
    </Card>
  );
}

function DocRow({ subject, id, type, doc, who }: { subject: DocSubject; id: string; type: DocType; doc: Portal['documents'][number] | null; who?: string }) {
  const upload = useUploadDocument();
  const [file, setFile] = useState<File | null>(null);
  const [expires, setExpires] = useState('');
  const needsUpload = !doc || doc.status === 'rejected' || doc.status === 'expired';
  return (
    <Doc>
      <div>
        <strong>{DOC_LABEL[type]}</strong>
        {who ? <Muted>{who}</Muted> : null}
        {doc ? (
          <Muted>
            {doc.status === 'pending' ? 'Under review' : doc.status === 'approved' ? 'Approved' : doc.status === 'expired' ? 'Expired' : 'Rejected'}
            {' · expires '}
            {new Date(doc.expiresAt).toLocaleDateString('en-US', { dateStyle: 'medium' })}
            {doc.reason ? ` · ${doc.reason}` : ''}
          </Muted>
        ) : (
          <Muted>Not uploaded</Muted>
        )}
      </div>
      {needsUpload || doc?.status === 'approved' ? (
        <Upload
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            if (file && expires) upload.mutate({ file, subjectType: subject, subjectId: id, docType: type, expiresAt: expires }, { onSuccess: () => setFile(null) });
          }}
        >
          <input
            type="file"
            aria-label={`${DOC_LABEL[type]} file (PDF, JPG or PNG)`}
            accept="application/pdf,image/jpeg,image/png"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <Input label="Expires" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
          {upload.isError ? <Banner tone="warning">{errorText(upload.error)}</Banner> : null}
          <Button type="submit" size="compact" variant="secondary" disabled={!file || !expires} loading={upload.isPending}>
            {doc?.status === 'approved' ? 'Upload renewal' : 'Upload'}
          </Button>
        </Upload>
      ) : null}
    </Doc>
  );
}

function Vehicles({ p }: { p: Portal }) {
  const add = useAddVehicle(p.operator!.id);
  const [v, setV] = useState({ make: '', model: '', year: '', plate: '', plateState: 'CA', seats: '4' });
  const [wav, setWav] = useState(false);
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [k]: e.target.value }));
  return (
    <Card as="section" aria-labelledby="veh-h">
      <H2 id="veh-h">Vehicles</H2>
      {p.vehicles.map((x) => (
        <Muted key={x.id}>
          {x.year} {x.make} {x.model} · {x.plate} ({x.plateState}) · {x.seats} seats
          {x.wheelchairAccessible ? (x.wheelchairVerified ? ' · wheelchair-accessible (verified)' : ' · wheelchair-accessible (awaiting check)') : ''}
        </Muted>
      ))}
      <Form
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          add.mutate(
            { make: v.make, model: v.model, year: Number(v.year), plate: v.plate, plateState: v.plateState, seats: Number(v.seats), wheelchairAccessible: wav },
            { onSuccess: () => setV({ make: '', model: '', year: '', plate: '', plateState: 'CA', seats: '4' }) },
          );
        }}
      >
        <Input label="Make" required value={v.make} onChange={set('make')} />
        <Input label="Model" required value={v.model} onChange={set('model')} />
        <Input label="Year" required inputMode="numeric" value={v.year} onChange={set('year')} />
        <Input label="Plate" required value={v.plate} onChange={set('plate')} />
        <Input label="State" required maxLength={2} value={v.plateState} onChange={set('plateState')} />
        <Input label="Seats" required inputMode="numeric" value={v.seats} onChange={set('seats')} />
        <Switch checked={wav} onChange={setWav} label="Wheelchair-accessible (we check before offering accessible rides)" />
        {add.isError ? <Banner tone="warning">{errorText(add.error)}</Banner> : null}
        <Button type="submit" variant="secondary" loading={add.isPending}>Add vehicle</Button>
      </Form>
    </Card>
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
  return (
    <Card
      as="form"
      aria-labelledby="rates-h"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        set.mutate({ baseCents: dollars(r.base), perMileCents: dollars(r.perMile), perMinuteCents: dollars(r.perMinute), minimumFareCents: dollars(r.minimum), attested: true }, { onSuccess: () => setAttest(false) });
      }}
    >
      <H2 id="rates-h">Your rates</H2>
      {t ? (
        <Muted>
          Version {t.version}: {formatCents(t.baseCents)} base + {formatCents(t.perMileCents)}/mile + {formatCents(t.perMinuteCents)}/minute, minimum {formatCents(t.minimumFareCents)}.
        </Muted>
      ) : (
        <Muted>No rates set yet. Passengers see estimates from these.</Muted>
      )}
      <Grid>
        <Input label="Base ($)" inputMode="decimal" value={r.base} onChange={field('base')} />
        <Input label="Per mile ($)" inputMode="decimal" value={r.perMile} onChange={field('perMile')} />
        <Input label="Per minute ($)" inputMode="decimal" value={r.perMinute} onChange={field('perMinute')} />
        <Input label="Minimum fare ($)" inputMode="decimal" value={r.minimum} onChange={field('minimum')} />
      </Grid>
      <Switch checked={attest} onChange={setAttest} label={operatorCopy.tariffAttest} />
      {set.isError ? <Banner tone="warning">{errorText(set.error)}</Banner> : null}
      <Button type="submit" variant="secondary" disabled={!attest} loading={set.isPending}>Save rates</Button>
    </Card>
  );
}

function Invite({ operatorId }: { operatorId: string }) {
  const invite = useInviteDriver(operatorId);
  const [email, setEmail] = useState('');
  return (
    <Card
      as="form"
      aria-labelledby="inv-h"
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        invite.mutate({ email });
      }}
    >
      <H2 id="inv-h">Invite a driver</H2>
      <Input label="Driver’s email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      {invite.isError ? <Banner tone="warning">{errorText(invite.error)}</Banner> : null}
      {invite.data ? (
        <Banner tone="success" title="Invite created">
          Send this link to the driver (valid 7 days): <Code>{invite.data.inviteUrl}</Code>
        </Banner>
      ) : null}
      <Button type="submit" variant="secondary" loading={invite.isPending}>Create invite link</Button>
    </Card>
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
const Card = styled.div`
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  min-width: 0;
`;
const Head = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
`;
const Status = styled.span`
  font-size: 13px;
  font-weight: 600;
  padding: 2px 10px;
  border-radius: 999px;
  border: 1px solid ${({ theme }) => theme.color.line};
  &[data-status='approved'] {
    color: ${({ theme }) => theme.color.statusLive};
  }
  &[data-status='rejected'],
  &[data-status='suspended'],
  &[data-status='expired'] {
    color: ${({ theme }) => theme.color.statusDangerText};
  }
`;
const Doc = styled.div`
  display: grid;
  gap: 8px;
  padding: 12px 0;
  border-top: 1px solid ${({ theme }) => theme.color.line};
  min-width: 0;
`;
const Upload = styled.form`
  display: grid;
  gap: 8px;
  input[type='file'] {
    max-width: 100%;
  }
`;
const Form = styled.form`
  display: grid;
  gap: 10px;
`;
const Grid = styled.div`
  display: grid;
  gap: 10px;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
`;
const Code = styled.code`
  word-break: break-all;
`;
const Muted = styled.p`
  margin: 0;
  font-size: 14px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
