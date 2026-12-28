'use client';

/**
 * `/vendor/sharing-rewards` — a business pays people for each NEW customer their link brings
 * (spec §10.5 workflow 1 and 4): create → publish (first one is reviewed) → followers notified →
 * report reconciled to the ledger, with CSV export.
 *
 * Money comes from the existing prepaid sharing balance (`/vendor/ping-budget`). Publishing is
 * refused server-side if that balance can't cover one reward.
 */
import Link from 'next/link';
import { useMemo, useState, type FormEvent } from 'react';
import styled from 'styled-components';
import { Download, HandCoins } from 'lucide-react';
import { Banner } from '@/components/feedback/Banner';
import { EmptyState } from '@/components/feedback/EmptyState';
import { Skeleton } from '@/components/feedback/Skeleton';
import { useToast } from '@/components/feedback/ToastProvider';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { Select } from '@/components/primitives/Select';
import { TextArea } from '@/components/primitives/TextArea';
import { useVendorBusiness } from '@/features/vendor/hooks/useVendorBusinessId';
import { AppApiError } from '@/lib/api/errors';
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
      <header>
        <h1>{sharingCopy.vendorTitle}</h1>
        <Muted>{sharingCopy.vendorIntro}</Muted>
      </header>

      <Balance>
        <div>
          <span>Prepaid sharing balance</span>
          <strong>{formatCents(data.budget.balanceCents)}</strong>
        </div>
        <Link href="/vendor/ping-budget">Add funds</Link>
      </Balance>
      {data.budget.balanceCents <= 0 ? <Banner tone="warning">{sharingCopy.vendorNoBudget}</Banner> : null}
      {!hasPublished ? <Banner tone="info">{sharingCopy.firstReview}</Banner> : null}

      {creating ? (
        <CreateForm businessId={businessId} onDone={() => setCreating(false)} />
      ) : (
        <Button onClick={() => setCreating(true)}>New promotion</Button>
      )}

      {data.campaigns.length === 0 ? (
        <EmptyState
          icon={<HandCoins size={28} />}
          title="No promotions yet"
          description="Create one when you go live, open a pop-up or run an offer."
        />
      ) : (
        <List>
          {data.campaigns.map((c) => (
            <CampaignRow key={c.id} campaign={c} businessId={businessId} onReport={() => setReportId(c.id)} />
          ))}
        </List>
      )}

      {reportId ? <Report id={reportId} onClose={() => setReportId(null)} /> : null}
    </Page>
  );
}

function CampaignRow({ campaign: c, businessId, onReport }: { campaign: Promotion; businessId: string; onReport: () => void }) {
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
    <Item>
      <Top>
        <div>
          <Kicker>
            {PROMOTION_TYPE_LABEL[c.type]} · <Status data-status={c.status}>{PROMOTION_STATUS_LABEL[c.status]}</Status>
          </Kicker>
          <h3>{c.title}</h3>
        </div>
        <strong>{formatCents(c.rewardPerConversionCents)}</strong>
      </Top>
      <Muted>
        Pays when someone new {ACTION_LABEL[c.qualifyingAction]}. {formatCents(c.committedCents)} of{' '}
        {formatCents(c.budgetCapCents)} used.
      </Muted>
      {c.reviewNote && c.status === 'draft' ? <Banner tone="warning">Review note: {c.reviewNote}</Banner> : null}
      <Actions>
        {c.status === 'draft' || c.status === 'paused' ? (
          <Button size="compact" onClick={() => act('live', 'Promotion is live.')} disabled={update.isPending}>
            {c.status === 'draft' ? 'Publish' : 'Resume'}
          </Button>
        ) : null}
        {c.status === 'live' ? (
          <Button size="compact" variant="secondary" onClick={() => act('paused', 'Paused.')} disabled={update.isPending}>
            Pause
          </Button>
        ) : null}
        {c.status !== 'ended' ? (
          <Button size="compact" variant="tertiary" onClick={() => act('ended', 'Ended.')} disabled={update.isPending}>
            End
          </Button>
        ) : null}
        {c.publishedAt ? (
          <Button size="compact" variant="secondary" onClick={onReport}>
            Report
          </Button>
        ) : null}
      </Actions>
    </Item>
  );
}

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
        maxRewardsPerSharer: Number(perSharer),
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

  return (
    <Form onSubmit={submit} aria-label="New promotion">
      <Select
        label="What are you promoting?"
        value={type}
        onChange={(e) => onType(e.target.value as PromotionType)}
        options={Object.entries(PROMOTION_TYPE_LABEL).map(([value, label]) => ({ value, label }))}
      />
      <Input label="Title" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
      <TextArea label="Details (optional)" value={description} maxLength={600} onChange={(e) => setDescription(e.target.value)} />
      <FileLabel>
        Image (optional)
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => void onFile(e.target.files?.[0])} />
        {uploading ? <small>Uploading…</small> : image ? <small>Image attached.</small> : null}
      </FileLabel>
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
      <Muted>
        Rewards of {formatCents(BOUNDS.reviewThresholdMaxCents)} or more are checked by our team before they’re paid.
        Smaller ones are paid automatically after our fraud checks.
      </Muted>
      {error ? <ErrorText role="alert">{error}</ErrorText> : null}
      <Actions>
        <Button type="submit" disabled={create.isPending || uploading}>
          {create.isPending ? 'Saving…' : 'Save draft'}
        </Button>
        <Button type="button" variant="tertiary" onClick={onDone}>
          Cancel
        </Button>
      </Actions>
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

function Report({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, isLoading } = usePromotionReport(id);
  const { show } = useToast();
  if (isLoading || !data) return <Skeleton $h="240px" $radius={16} />;
  const r = data.rewards;
  return (
    <Panel aria-label="Promotion report">
      <Top>
        <h3>Report: {data.campaign.title}</h3>
        <Button size="compact" variant="tertiary" onClick={onClose}>
          Close
        </Button>
      </Top>
      <Stats>
        <Stat label="Shares (unverified)" value={data.sharesIntent.total} />
        <Stat label="Link clicks" value={data.clicks} />
        <Stat label="New people arrived" value={data.arrivals} />
        <Stat label="Qualified" value={data.qualified} />
        <Stat label="Paid out" value={formatCents(r.paid.cents)} />
        <Stat label="Approved, awaiting sharer payout" value={formatCents(r.approvedUnpaid.cents)} />
        <Stat label="Under review" value={formatCents(r.pendingReview.cents)} />
        <Stat label="Cost per new customer" value={data.costPerConversionCents === null ? '—' : formatCents(data.costPerConversionCents)} />
        <Stat label="Budget left" value={formatCents(data.budget.remainingCapCents)} />
      </Stats>
      <Muted>{sharingCopy.intentNote}</Muted>
      {Object.keys(data.rejectedByReason).length ? (
        <>
          <h4>Not rewarded</h4>
          <Reasons>
            {Object.entries(data.rejectedByReason).map(([k, n]) => (
              <li key={k}>
                {REASON_LABEL[k] ?? k}: {n}
              </li>
            ))}
          </Reasons>
        </>
      ) : null}
      <Banner tone={data.ledger.reconciled ? 'success' : 'danger'}>
        {data.ledger.reconciled ? sharingCopy.reportReconciled : sharingCopy.reportUnreconciled} (
        {formatCents(data.ledger.rewardsBookedCents)} booked, {formatCents(data.ledger.rewardsPaidOutCents)} paid out)
      </Banner>
      {data.rows.length ? (
        <Reasons>
          {data.rows.map((row) => (
            <li key={row.id}>
              {new Date(row.createdAt).toLocaleDateString('en-US')} · {formatCents(row.amountCents)} ·{' '}
              {REWARD_STATUS_LABEL[row.status]}
              {row.reviewSignals.length ? ` · ${row.reviewSignals.map((s) => SIGNAL_LABEL[s] ?? s).join(', ')}` : ''}
            </li>
          ))}
        </Reasons>
      ) : null}
      <Button
        size="compact"
        variant="secondary"
        onClick={() => void downloadPromotionCsv(id).catch(() => show('Couldn’t download the CSV.', 'danger'))}
      >
        <Download size={16} aria-hidden /> Download CSV
      </Button>
    </Panel>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

const Page = styled.div`
  display: grid;
  gap: 16px;
  max-width: 880px;
  h1 {
    font-size: 26px;
  }
  h3 {
    font-size: 17px;
  }
  h4 {
    font-size: 15px;
  }
`;
const Muted = styled.p`
  color: ${({ theme }) => theme.color.textSecondary};
  font-size: 14px;
  line-height: 1.45;
`;
const Balance = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
  div {
    display: grid;
    gap: 2px;
  }
  span {
    font-size: 12px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
  strong {
    font-size: 22px;
  }
  a {
    font-weight: 600;
    text-decoration: underline;
  }
`;
const List = styled.ul`
  list-style: none;
  display: grid;
  gap: 12px;
`;
const Item = styled.li`
  display: grid;
  gap: 10px;
  padding: 16px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
`;
const Panel = styled.section`
  display: grid;
  gap: 10px;
  padding: 16px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card}px;
  background: ${({ theme }) => theme.color.surfaceRaised};
`;
const Top = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
`;
const Kicker = styled.p`
  font-size: 12px;
  color: ${({ theme }) => theme.color.textSecondary};
`;
const Status = styled.span`
  font-weight: 600;
  &[data-status='live'] {
    color: ${({ theme }) => theme.color.statusLive};
  }
  &[data-status='pending_review'] {
    color: ${({ theme }) => theme.color.statusWarning};
  }
`;
const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;
const Form = styled.form`
  display: grid;
  gap: 12px;
  padding: 16px;
  border: 1px solid ${({ theme }) => theme.color.line};
  border-radius: ${({ theme }) => theme.radius.card}px;
`;
const Two = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
`;
const FileLabel = styled.label`
  display: grid;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
  small {
    font-weight: 400;
    color: ${({ theme }) => theme.color.textSecondary};
  }
`;
const ErrorText = styled.p`
  font-size: 13px;
  color: ${({ theme }) => theme.color.statusDangerText};
`;
const Stats = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 8px;
  div {
    display: grid;
    gap: 2px;
    padding: 10px;
    border-radius: 10px;
    border: 1px solid ${({ theme }) => theme.color.line};
  }
  span {
    font-size: 12px;
    color: ${({ theme }) => theme.color.textSecondary};
  }
  strong {
    font-size: 17px;
  }
`;
const Reasons = styled.ul`
  font-size: 13px;
  padding-left: 18px;
  color: ${({ theme }) => theme.color.textSecondary};
  display: grid;
  gap: 2px;
`;
