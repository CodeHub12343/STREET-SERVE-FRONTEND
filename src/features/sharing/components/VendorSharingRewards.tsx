'use client';

/**
 * `/vendor/sharing-rewards` — a business pays people for each NEW customer their link brings
 * (spec §10.5 workflow 1 and 4): create → publish (first one is reviewed) → followers notified →
 * report reconciled to the ledger, with CSV export.
 *
 * Money comes from the existing prepaid sharing balance . Publishing is
 * refused server-side if that balance can't cover one reward.
 */
import { useMemo, useRef, useState, type FormEvent } from 'react';
import styled from 'styled-components';
import { Calendar, Download, Gift, HandCoins, ImagePlus, MapPin, Megaphone, Plus, Radio, Tag, type LucideIcon } from 'lucide-react';
import { Banner } from '@/components/feedback/Banner';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Skeleton } from '@/components/feedback/Skeleton';
import { useToast } from '@/components/feedback/ToastProvider';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { Select } from '@/components/primitives/Select';
import { TextArea } from '@/components/primitives/TextArea';
import { clamp, useScrollRect } from '@/features/marketing/landing/kit/hooks';
import { display } from '@/features/marketing/landing/kit/type';
import { paint } from '@/features/marketing/landing/palette';
import { Big, BigButton, bleed, Choices, Mid, Page, Sheet, Small, Stack, Text } from '@/features/transport/components/parts';
import { useFundPingBudget, usePingBudget } from '@/features/growth/usePingBudget';
import { PaymentSheet } from '@/features/payments';
import { Modal } from '@/components/primitives/Modal';
import { useQueryClient } from '@tanstack/react-query';
import { useVendorBusiness } from '@/features/vendor/hooks/useVendorBusinessId';
import { AppApiError } from '@/lib/api/errors';
import Link from 'next/link';
import { formatCents } from '@/lib/money';
import { uploadImage } from '@/lib/upload';
import {
  ACTION_LABEL,
  ALLOWED_ACTIONS,
  BOUNDS,
  PROMOTION_STATUS_LABEL,
  PROMOTION_TYPE_LABEL,
  REWARD_STATUS_LABEL,
  SIGNAL_LABEL,
  sharingCopy,
} from '../content';
import {
  downloadPromotionCsv,
  useBusinessPromotions,
  useCreatePromotion,
  usePromotionReport,
  useUpdatePromotion,
  type Promotion,
  type PromotionType,
  type QualifyingAction,
} from '../sharing.api';
import { Funnel, Voucher } from './Voucher';

/** "$1.50" / "1.5" / "2" → cents. NaN for anything else. */
export function dollarsToCents(input: string): number {
  const t = input.trim().replace(/^\$/, '');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return Number.NaN;
  const [whole, frac = ''] = t.split('.');
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'));
}

function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function VendorSharingRewards() {
  const vendor = useVendorBusiness();
  const businessId = vendor.businessId;
  const { data, isLoading, isError, refetch } = useBusinessPromotions(businessId);
  const [creating, setCreating] = useState(false);
  const [funding, setFunding] = useState(false);
  const [reportId, setReportId] = useState<string | null>(null);

  if (vendor.isLoading) return <Skeleton $h="320px" $radius={16} />;
  if (!businessId) {
    return (
      <EmptyState
        icon={<HandCoins size={28} />}
        title="Register your business first"
        description="Sharing rewards are paid from a business’s prepaid balance."
        action={<Link href="/vendor/register">Register a business</Link>}
      />
    );
  }
  if (isLoading) return <Skeleton $h="320px" $radius={16} />;
  if (isError || !data) {
    return (
      <Banner tone="danger" action={<Button size="compact" onClick={() => void refetch()}>Retry</Button>}>
        Sharing rewards couldn’t load.
      </Banner>
    );
  }

  const hasPublished = data.campaigns.some((c) => c.publishedAt);

  return (
    <Page>
      <Stack $gap={12}>
        <Big as="h1">{sharingCopy.vendorTitle}</Big>
        <Text>{sharingCopy.vendorIntro}</Text>
      </Stack>

      <BalanceCard cents={data.budget.balanceCents} onAdd={() => setFunding(true)} />
      {funding ? <AddFunds businessId={businessId} onClose={() => setFunding(false)} /> : null}
      {data.budget.balanceCents <= 0 ? <Banner tone="warning">{sharingCopy.vendorNoBudget}</Banner> : null}

      {creating ? (
        <CreateForm businessId={businessId} onDone={() => setCreating(false)} />
      ) : (
        <Stack>
          <BigButton type="button" onClick={() => setCreating(true)}>
            <Plus size={22} aria-hidden /> New promotion
          </BigButton>
          {!hasPublished ? <Small>{sharingCopy.firstReview}</Small> : null}
        </Stack>
      )}

      {data.campaigns.length === 0 ? (
        <EmptyState
          icon={<HandCoins size={28} />}
          title="No promotions yet"
          description="Create one when you go live, open a pop-up or run an offer."
        />
      ) : (
        <Campaigns aria-labelledby="campaigns-h">
          <Mid id="campaigns-h">Your promotions</Mid>
          {data.campaigns.map((c) => (
            <CampaignRow
              key={c.id}
              campaign={c}
              businessId={businessId}
              reporting={reportId === c.id}
              onReport={() => setReportId(reportId === c.id ? null : c.id)}
            />
          ))}
        </Campaigns>
      )}
    </Page>
  );
}

/** The prepaid balance as the card it works like. It turns a little as the page scrolls. */
function BalanceCard({ cents, onAdd }: { cents: number; onAdd: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollRect(ref, (rect, vh) => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const mid = clamp((rect.top + rect.height / 2) / vh);
    ref.current?.style.setProperty('--x', `${(mid - 0.4) * 36}deg`);
    ref.current?.style.setProperty('--y', `${(0.4 - mid) * 22}deg`);
  });
  return (
    <Card ref={ref}>
      <div>
        <span>Prepaid sharing balance</span>
        <Chip aria-hidden />
      </div>
      <strong className="tnum">{formatCents(cents)}</strong>
      <button type="button" onClick={onAdd}>
        Add funds
      </button>
    </Card>
  );
}

const TOP_UPS = [1000, 2000, 5000].map((value) => ({ value, label: formatCents(value) }));

/**
 * Funding lives here, not behind a link: the older budget page is hidden from businesses that never
 * switched its module on, and they can still run promotions.
 */
function AddFunds({ businessId, onClose }: { businessId: string; onClose: () => void }) {
  const { show } = useToast();
  const qc = useQueryClient();
  const budget = usePingBudget(businessId);
  const fund = useFundPingBudget(businessId);
  const [cents, setCents] = useState(TOP_UPS[1]!.value);
  const [secret, setSecret] = useState<string | null>(null);
  return (
    <Modal open onClose={onClose} title="Add funds">
      {secret ? (
        <PaymentSheet
          clientSecret={secret}
          amountCents={cents}
          onSuccess={() => {
            onClose();
            // The balance rises when the payment clears, not when the card is accepted.
            show('Payment sent. Your balance updates once it clears.', 'success');
            window.setTimeout(() => void qc.invalidateQueries({ queryKey: ['sharing'] }), 2500);
          }}
        />
      ) : (
        <Stack $gap={18}>
          <Choices label="Amount to add" options={TOP_UPS} value={cents} onChange={setCents} />
          <Small>Charged to your card. Rewards are paid from this balance.</Small>
          <BigButton
            type="button"
            disabled={fund.isPending || !budget.data}
            onClick={() =>
              fund.mutate(
                // The tip for plain shares is a separate setting; adding money must not change it.
                { reloadCents: cents, perShareTipCents: budget.data!.perShareTipCents },
                {
                  onSuccess: (res) => setSecret(res.clientSecret),
                  onError: (e) => show(e instanceof AppApiError ? e.message : 'Couldn’t start the payment.', 'danger'),
                },
              )
            }
          >
            Add {formatCents(cents)}
          </BigButton>
        </Stack>
      )}
    </Modal>
  );
}

function CampaignRow({
  campaign: c,
  businessId,
  reporting,
  onReport,
}: {
  campaign: Promotion;
  businessId: string;
  reporting: boolean;
  onReport: () => void;
}) {
  const update = useUpdatePromotion(businessId);
  const { show } = useToast();
  const act = (status: 'live' | 'paused' | 'ended', ok: string) =>
    update.mutate(
      { id: c.id, status },
      {
        onSuccess: (p) => show(p.status === 'pending_review' ? 'Sent for review.' : ok, 'success'),
        onError: (e) => show(e instanceof AppApiError ? e.message : 'That didn’t work. Try again.', 'danger'),
      },
    );
  return (
    <article aria-label={c.title}>
      <Voucher
        type={c.type}
        amountCents={c.rewardPerConversionCents}
        lead={PROMOTION_TYPE_LABEL[c.type]}
        terms={`when someone new ${ACTION_LABEL[c.qualifyingAction]}`}
      >
        <div>
          <Status data-status={c.status}>{PROMOTION_STATUS_LABEL[c.status]}</Status>
          <h3>{c.title}</h3>
        </div>
        <Spent>
          <div aria-hidden>
            <i style={{ width: `${Math.min(100, (c.committedCents / c.budgetCapCents) * 100)}%` }} />
          </div>
          <Small>
            {formatCents(c.committedCents)} of {formatCents(c.budgetCapCents)} used
          </Small>
        </Spent>
        {c.reviewNote && c.status === 'draft' ? <Banner tone="warning">Review note: {c.reviewNote}</Banner> : null}
        <Actions>
          {c.status === 'draft' || c.status === 'paused' ? (
            <Button onClick={() => act('live', 'Promotion is live.')} disabled={update.isPending}>
              {c.status === 'draft' ? 'Publish' : 'Resume'}
            </Button>
          ) : null}
          {c.status === 'live' ? (
            <Button variant="secondary" onClick={() => act('paused', 'Paused.')} disabled={update.isPending}>
              Pause
            </Button>
          ) : null}
          {c.publishedAt ? (
            <Button variant="secondary" aria-expanded={reporting} onClick={onReport}>
              {reporting ? 'Hide report' : 'Report'}
            </Button>
          ) : null}
          {c.status !== 'ended' ? (
            <Button
              variant="tertiary"
              disabled={update.isPending}
              onClick={() => {
                if (window.confirm(`End “${c.title}”? An ended promotion can’t be started again.`)) act('ended', 'Ended.');
              }}
            >
              End
            </Button>
          ) : null}
        </Actions>
        {reporting ? <Report id={c.id} /> : null}
      </Voucher>
    </article>
  );
}

const TYPE_ICON: Record<PromotionType, LucideIcon> = {
  going_live: Radio,
  popup: MapPin,
  special_offer: Tag,
  giveaway: Gift,
  event: Calendar,
  announcement: Megaphone,
};

function CreateForm({ businessId, onDone }: { businessId: string; onDone: () => void }) {
  const create = useCreatePromotion(businessId);
  const { show } = useToast();
  const now = useMemo(() => new Date(), []);
  const [type, setType] = useState<PromotionType>('going_live');
  const [action, setAction] = useState<QualifyingAction>('follow');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startsAt, setStartsAt] = useState(toLocalInput(now));
  const [endsAt, setEndsAt] = useState(toLocalInput(new Date(now.getTime() + 7 * 86_400_000)));
  const [reward, setReward] = useState('1.00');
  const [cap, setCap] = useState('50.00');
  const [perSharer, setPerSharer] = useState('5');
  const [image, setImage] = useState<{ key: string; url: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const actions = ALLOWED_ACTIONS[type];
  const rewardCents = dollarsToCents(reward);
  const capCents = dollarsToCents(cap);

  function onType(t: PromotionType) {
    setType(t);
    if (!ALLOWED_ACTIONS[t].includes(action)) setAction(ALLOWED_ACTIONS[t][0]!);
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const { fileKey, url } = await uploadImage(file, 'promotion');
      setImage({ key: fileKey, url });
    } catch (e) {
      show(e instanceof Error ? e.message : 'Upload failed.', 'danger');
    } finally {
      setUploading(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 3) return setError('Give it a title.');
    if (!Number.isFinite(rewardCents) || rewardCents < BOUNDS.rewardMinCents || rewardCents > BOUNDS.rewardMaxCents) {
      return setError(`The reward must be between ${formatCents(BOUNDS.rewardMinCents)} and ${formatCents(BOUNDS.rewardMaxCents)}.`);
    }
    if (!Number.isFinite(capCents) || capCents < Math.max(rewardCents, BOUNDS.budgetCapMinCents) || capCents > BOUNDS.budgetCapMaxCents) {
      return setError(`The budget must be at least ${formatCents(Math.max(rewardCents, BOUNDS.budgetCapMinCents))}.`);
    }
    const each = Number(perSharer);
    if (!Number.isInteger(each) || each < BOUNDS.maxRewardsPerSharer.min || each > BOUNDS.maxRewardsPerSharer.max) {
      return setError(`Rewards per person must be a whole number from ${BOUNDS.maxRewardsPerSharer.min} to ${BOUNDS.maxRewardsPerSharer.max}.`);
    }
    const start = new Date(startsAt);
    const end = new Date(endsAt);
    if (!(end > start)) return setError('The end must be after the start.');
    if (end.getTime() - start.getTime() > BOUNDS.maxCampaignDays * 86_400_000) {
      return setError(`A promotion can run for at most ${BOUNDS.maxCampaignDays} days.`);
    }
    create.mutate(
      {
        type,
        title: title.trim(),
        description: description.trim() || undefined,
        media: image ? [{ kind: 'image', key: image.key, url: image.url }] : undefined,
        startsAt: start.toISOString(),
        endsAt: end.toISOString(),
        rewardPerConversionCents: rewardCents,
        budgetCapCents: capCents,
        qualifyingAction: action,
        maxRewardsPerSharer: each,
      },
      {
        onSuccess: () => {
          show('Saved as a draft. Publish it when you’re ready.', 'success');
          onDone();
        },
        onError: (err) => setError(err instanceof AppApiError ? err.message : 'Couldn’t save. Try again.'),
      },
    );
  }

  const customers = rewardCents > 0 && capCents > 0 ? Math.floor(capCents / rewardCents) : 0;

  return (
    <Form onSubmit={submit} aria-label="New promotion">
      <Mid>New promotion</Mid>
      <Types role="radiogroup" aria-label="What are you promoting?">
        {(Object.keys(PROMOTION_TYPE_LABEL) as PromotionType[]).map((t) => {
          const Icon = TYPE_ICON[t];
          return (
            <button key={t} type="button" role="radio" aria-checked={type === t} onClick={() => onType(t)}>
              <Icon size={24} aria-hidden />
              {PROMOTION_TYPE_LABEL[t]}
            </button>
          );
        })}
      </Types>

      <Input label="Title" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
      <TextArea label="Details (optional)" value={description} maxLength={600} onChange={(e) => setDescription(e.target.value)} />
      <Photo>
        {image ? <img src={image.url} alt="" /> : <ImagePlus size={26} aria-hidden />}
        <span>{uploading ? 'Uploading…' : image ? 'Image attached. Tap to change it.' : 'Add an image (optional)'}</span>
        <input
          type="file"
          aria-label="Image (optional)"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
      </Photo>
      <Two>
        <Input label="Starts" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        <Input label="Ends" type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
      </Two>
      <Select
        label="Pay when someone new…"
        value={action}
        onChange={(e) => setAction(e.target.value as QualifyingAction)}
        options={actions.map((a) => ({ value: a, label: ACTION_LABEL[a] }))}
      />
      <Two>
        <Input label="Reward per new customer ($)" inputMode="decimal" value={reward} onChange={(e) => setReward(e.target.value)} />
        <Input label="Most this promotion can pay ($)" inputMode="decimal" value={cap} onChange={(e) => setCap(e.target.value)} />
      </Two>
      <Input
        label="Rewards per person, at most"
        type="number"
        min={BOUNDS.maxRewardsPerSharer.min}
        max={BOUNDS.maxRewardsPerSharer.max}
        value={perSharer}
        onChange={(e) => setPerSharer(e.target.value)}
      />

      <Stack>
        <Small>What sharers will see</Small>
        <Voucher
          type={type}
          amountCents={Number.isFinite(rewardCents) ? rewardCents : 0}
          lead={PROMOTION_TYPE_LABEL[type]}
          terms={`when someone new ${ACTION_LABEL[action]}`}
        >
          <h3>{title.trim() || 'Your title goes here'}</h3>
          {customers > 0 ? (
            <Text>
              This budget pays for up to {customers.toLocaleString('en-US')} new customer{customers === 1 ? '' : 's'}.
            </Text>
          ) : null}
        </Voucher>
      </Stack>

      <Small>
        Rewards of {formatCents(BOUNDS.reviewThresholdMaxCents)} or more are checked by our team before they’re paid.
        Smaller ones are paid automatically after our fraud checks.
      </Small>
      {error ? <ErrorText role="alert">{error}</ErrorText> : null}
      <BigButton type="submit" disabled={create.isPending || uploading}>
        {create.isPending ? 'Saving…' : 'Save draft'}
      </BigButton>
      <Button type="button" variant="tertiary" onClick={onDone}>
        Cancel
      </Button>
    </Form>
  );
}

const REASON_LABEL: Record<string, string> = {
  self_referral: 'Sharer’s own account',
  device_match: 'Same device as the sharer',
  business_owner: 'Your own account',
  recipient_already_active: 'Already had an account',
  window_expired: 'Didn’t act within 24 hours',
  already_rewarded: 'Already brought in by someone',
  sharer_limit: 'Sharer reached the per-person limit',
  daily_cap: 'Sharer reached the daily limit',
  campaign_budget: 'Promotion budget used up',
  business_budget: 'Prepaid balance ran out',
  campaign_not_live: 'Promotion wasn’t running',
  rejected_by_review: 'Rejected after review',
};

function Report({ id }: { id: string }) {
  const { data, isLoading, refetch } = usePromotionReport(id);
  const { show } = useToast();
  if (isLoading) return <Skeleton $h="240px" $radius={16} />;
  if (!data) {
    return (
      <Banner tone="danger" action={<Button size="compact" onClick={() => void refetch()}>Retry</Button>}>
        The report couldn’t load.
      </Banner>
    );
  }
  const r = data.rewards;
  const money: [string, string][] = [
    ['Paid out', formatCents(r.paid.cents)],
    ['Approved, awaiting sharer payout', formatCents(r.approvedUnpaid.cents)],
    ['Under review', formatCents(r.pendingReview.cents)],
    ['Cost per new customer', data.costPerConversionCents === null ? 'None yet' : formatCents(data.costPerConversionCents)],
    ['Budget left', formatCents(data.budget.remainingCapCents)],
  ];
  return (
    <Panel aria-label="Promotion report">
      <Funnel
        rows={[
          { label: 'Shares (unverified)', value: data.sharesIntent.total, help: sharingCopy.intentNote },
          { label: 'Link clicks', value: data.clicks },
          { label: 'New people arrived', value: data.arrivals },
          { label: 'Qualified', value: data.qualified },
        ]}
      />
      <Money>
        {money.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="tnum">{value}</dd>
          </div>
        ))}
      </Money>
      {Object.keys(data.rejectedByReason).length ? (
        <Stack $gap={6}>
          <h4>Not rewarded</h4>
          <Reasons>
            {Object.entries(data.rejectedByReason).map(([k, n]) => (
              <li key={k}>
                {REASON_LABEL[k] ?? k}: {n}
              </li>
            ))}
          </Reasons>
        </Stack>
      ) : null}
      <Banner tone={data.ledger.reconciled ? 'success' : 'danger'}>
        {data.ledger.reconciled ? sharingCopy.reportReconciled : sharingCopy.reportUnreconciled} (
        {formatCents(data.ledger.rewardsBookedCents)} booked, {formatCents(data.ledger.rewardsPaidOutCents)} paid out)
      </Banner>
      {data.rows.length ? (
        <Reasons>
          {data.rows.map((row) => (
            <li key={row.id}>
              {new Date(row.createdAt).toLocaleDateString('en-US')}, {formatCents(row.amountCents)}:{' '}
              {REWARD_STATUS_LABEL[row.status]}
              {row.reviewSignals.length ? ` (${row.reviewSignals.map((x) => SIGNAL_LABEL[x] ?? x).join(', ')})` : ''}
            </li>
          ))}
        </Reasons>
      ) : null}
      <Button
        variant="secondary"
        onClick={() => void downloadPromotionCsv(id).catch(() => show('Couldn’t download the CSV.', 'danger'))}
      >
        <Download size={16} aria-hidden /> Download CSV
      </Button>
    </Panel>
  );
}

const Card = styled.div`
  display: grid;
  align-content: space-between;
  gap: 18px;
  width: 100%;
  max-width: 400px;
  min-height: 210px;
  margin-inline: auto;
  padding: 22px;
  border-radius: 24px;
  color: ${paint.white};
  background: linear-gradient(125deg, #24407c, ${paint.navy} 62%);
  box-shadow: 0 22px 34px -12px rgba(15, 27, 51, 0.55);
  transform: perspective(900px) rotateX(var(--x, 0deg)) rotateY(var(--y, 0deg));
  > div {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 15px;
  }
  strong {
    ${display}
    font-size: clamp(48px, 15vw, 64px);
  }
  button {
    justify-self: start;
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0 18px;
    border-radius: 14px;
    border: 0;
    background: ${paint.white};
    color: ${paint.ink};
    font: inherit;
    font-size: 16px;
    font-weight: 700;
    cursor: pointer;
  }
`;
const Chip = styled.span`
  width: 44px;
  height: 32px;
  border-radius: 7px;
  background:
    linear-gradient(90deg, transparent 32%, rgba(0, 0, 0, 0.3) 33% 35%, transparent 36% 64%, rgba(0, 0, 0, 0.3) 65% 67%, transparent 68%),
    linear-gradient(transparent 47%, rgba(0, 0, 0, 0.3) 48% 52%, transparent 53%),
    linear-gradient(135deg, #f6dc8f, #c89a32);
`;
const Campaigns = styled.section`
  ${bleed}
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 22px;
  padding-bottom: 24px;
  overflow-x: clip;
`;
const Status = styled.span`
  font-size: 15px;
  font-weight: 700;
  color: ${({ theme }) => theme.color.textSecondary};
  &[data-status='live'] {
    color: ${({ theme }) => theme.color.statusLive};
  }
  &[data-status='pending_review'] {
    color: ${({ theme }) => theme.color.statusWarning};
  }
`;
const Spent = styled.div`
  display: grid;
  gap: 6px;
  div {
    height: 14px;
    border-radius: 7px;
    background: ${({ theme }) => theme.color.line};
    overflow: hidden;
  }
  i {
    display: block;
    height: 100%;
    background: ${paint.brick};
  }
`;
const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
`;
const Form = styled(Sheet).attrs({ as: 'form' })<{ onSubmit?: (e: FormEvent) => void }>``;
const Types = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  ${({ theme }) => theme.media.sm} {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  button {
    display: grid;
    gap: 10px;
    align-content: space-between;
    justify-items: start;
    min-height: 92px;
    padding: 14px;
    border: 0;
    border-radius: 18px;
    background: ${({ theme }) => theme.color.line};
    color: ${({ theme }) => theme.color.textPrimary};
    font: inherit;
    font-size: 16px;
    font-weight: 650;
    text-align: left;
    cursor: pointer;
    transition: transform 160ms ${({ theme }) => theme.motion.easeOut};
  }
  button[aria-checked='true'] {
    background: ${paint.brick};
    color: ${paint.white};
    transform: translateY(-3px);
    box-shadow: 0 5px 0 #7f2806;
  }
  button:focus-visible {
    outline: 3px solid ${({ theme }) => theme.color.textPrimary};
    outline-offset: 2px;
  }
`;
const Two = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr));
  gap: 16px;
`;
const Photo = styled.label`
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 76px;
  padding: 12px 16px;
  border: 2px dashed ${({ theme }) => theme.color.line2};
  border-radius: 18px;
  font-size: 16px;
  cursor: pointer;
  img {
    width: 72px;
    height: 52px;
    object-fit: cover;
    border-radius: 10px;
  }
  svg {
    flex: none;
  }
  input {
    position: absolute;
    inset: 0;
    width: 100%;
    opacity: 0;
    cursor: pointer;
  }
  &:focus-within {
    outline: 3px solid ${({ theme }) => theme.color.textPrimary};
    outline-offset: 2px;
  }
`;
const ErrorText = styled.p`
  font-size: 15px;
  color: ${({ theme }) => theme.color.statusDangerText};
`;
const Panel = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 18px;
  padding-top: 18px;
  border-top: 1px solid ${({ theme }) => theme.color.line2};
  h4 {
    font-size: 16px;
  }
`;
const Money = styled.dl`
  display: grid;
  gap: 10px;
  div {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
  }
  dt {
    font-size: 15px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
  dd {
    font-size: 17px;
    font-weight: 700;
  }
`;
const Reasons = styled.ul`
  display: grid;
  gap: 4px;
  padding-left: 18px;
  font-size: 14px;
  line-height: 1.45;
  color: ${({ theme }) => theme.color.textSecondary};
`;
