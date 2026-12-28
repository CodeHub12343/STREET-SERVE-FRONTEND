'use client';

/**
 * Franchise Mode: one page where an owner turns their business into a brand, adds the people who
 * drive its other trucks, decides how each sale is shared, and can undo all of it.
 *
 * An invite is only emailed when an email provider is installed, so every pending invite also shows
 * its link for the owner to pass on.
 */
import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import styled from 'styled-components';
import Link from 'next/link';
import { ChevronRight, Copy, Share2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Banner } from '@/components/feedback/Banner';
import { Button } from '@/components/primitives/Button';
import { Input } from '@/components/primitives/Input';
import { Select } from '@/components/primitives/Select';
import { Skeleton } from '@/components/feedback/Skeleton';
import { useToast } from '@/components/feedback/ToastProvider';
import { useTravel } from '@/features/marketing/landing/kit/page';
import { display } from '@/features/marketing/landing/kit/type';
import { paint, shade } from '@/features/marketing/landing/palette';
import { Big, BigButton, bleed, Mid, NavyBand, Page, Sheet, Small, Stack, Text } from '@/features/transport/components/parts';
import { formatCents } from '@/lib/money';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';
import { AppApiError } from '@/lib/api/errors';
import { useVendorBusiness } from '@/features/vendor/hooks/useVendorBusinessId';
import { useBusiness } from '@/features/business/hooks/useBusiness';

interface MembershipRow {
  membershipId: string;
  brandId: string;
  brandName: string;
  brandSlug: string;
  brandLogoUrl: string | null;
  role: 'owner' | 'manager' | 'operator';
  isOwner: boolean;
}

interface ConvertResponse {
  brandId: string;
  slug: string;
  businessId: string;
}

interface BrandInvite {
  id: string;
  inviteeEmail: string;
  role: 'manager' | 'operator';
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  acceptUrl: string | null;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string | null;
}

interface Overview {
  brand: { id: string; name: string; slug: string };
  businesses: { id: string; name: string; status: string }[];
  operators: { operatorId: string; displayName: string; businessId: string }[];
  pendingInvites: { id: string; inviteeEmail: string; role: string; expiresAt: string }[];
  policy: { mode: 'pooled' | 'per_operator'; ownerShareBps: number; splits: { operatorId: string; shareBps: number }[] };
}

const SALE_CENTS = 2000;

export function VendorFranchiseMode() {
  const qc = useQueryClient();
  const router = useRouter();
  const { show } = useToast();
  const { businessId } = useVendorBusiness();
  const { data: biz } = useBusiness(businessId ?? undefined);

  const memberships = useQuery<MembershipRow[]>({
    queryKey: ['me', 'brand-memberships'],
    queryFn: () => api.get<MembershipRow[]>(endpoints.myBrandMemberships),
    staleTime: 30_000,
  });

  const ownedBrand = memberships.data?.find((m) => m.isOwner);
  const brandId = ownedBrand?.brandId ?? null;

  const overview = useQuery<Overview>({
    queryKey: ['brand', brandId, 'overview'],
    queryFn: () => api.get<Overview>(endpoints.brandOverview(brandId!)),
    enabled: Boolean(brandId),
    staleTime: 15_000,
  });

  const invites = useQuery<BrandInvite[]>({
    queryKey: ['brand', brandId, 'invites'],
    queryFn: () => api.get<BrandInvite[]>(endpoints.brandInvites(brandId!)),
    enabled: Boolean(brandId),
    staleTime: 10_000,
  });

  const [brandName, setBrandName] = useState('');

  // Step 2 — invite form
  const [inviteEmail, setInviteEmail] = useState('');
  const [truckName, setTruckName] = useState('');
  const [seatBusinessId, setSeatBusinessId] = useState('');

  // Step 3 — policy choice
  const [policyMode, setPolicyMode] = useState<'pooled' | 'per_operator'>('pooled');
  const [sharePercent, setSharePercent] = useState(50);

  const savedMode = overview.data?.policy.mode;
  const savedOwnerBps = overview.data?.policy.ownerShareBps;
  useEffect(() => {
    if (!savedMode) return;
    setPolicyMode(savedMode);
    if (savedMode === 'per_operator') setSharePercent(Math.round((savedOwnerBps ?? 0) / 100));
  }, [savedMode, savedOwnerBps]);

  const businesses = overview.data?.businesses ?? [];
  const effectiveSeatBiz =
    seatBusinessId && businesses.some((b) => b.id === seatBusinessId)
      ? seatBusinessId
      : businesses[0]?.id ?? '';

  const enable = useMutation<ConvertResponse>({
    mutationFn: () =>
      api.post<ConvertResponse>(endpoints.myBusinessConvertToBrand(businessId ?? ''), {
        brandName: brandName.trim() || biz?.name,
      }),
    onSuccess: () => {
      show('Franchise Mode is on. Now invite your first partner.', 'success');
      void qc.invalidateQueries({ queryKey: ['me', 'brand-memberships'] });
    },
    onError: (err) =>
      show(err instanceof AppApiError ? err.message : 'Could not enable franchise mode.', 'danger'),
  });

  const sendInvite = useMutation({
    mutationFn: () =>
      api.post<{ emailed: boolean }>(endpoints.brandInvites(brandId!), {
        inviteeEmail: inviteEmail.trim(),
        role: 'operator',
        seatOperator: {
          businessId: effectiveSeatBiz,
          displayName: truckName.trim(),
        },
      }),
    onSuccess: ({ emailed }) => {
      show(emailed ? 'Invite emailed.' : 'Invite ready. Send them the link below.', 'success');
      setInviteEmail('');
      setTruckName('');
      void qc.invalidateQueries({ queryKey: ['brand', brandId, 'invites'] });
      void qc.invalidateQueries({ queryKey: ['brand', brandId, 'overview'] });
    },
    onError: (err) =>
      show(err instanceof AppApiError ? err.message : 'Could not send invite.', 'danger'),
  });

  const revoke = useMutation({
    mutationFn: (inviteId: string) => api.post(endpoints.brandInviteRevoke(inviteId), {}),
    onSuccess: () => {
      show('Invite revoked.', 'success');
      void qc.invalidateQueries({ queryKey: ['brand', brandId, 'invites'] });
    },
    onError: (err) =>
      show(err instanceof AppApiError ? err.message : 'Could not revoke invite.', 'danger'),
  });

  const retire = useMutation({
    mutationFn: (operatorId: string) => api.post(endpoints.myBrandOperatorRetire(operatorId), {}),
    onSuccess: () => {
      show('Truck retired.', 'success');
      void qc.invalidateQueries({ queryKey: ['brand', brandId, 'overview'] });
      void qc.invalidateQueries({ queryKey: ['me', 'brand-memberships'] });
    },
    onError: (err) =>
      show(err instanceof AppApiError ? err.message : 'Could not retire that truck.', 'danger'),
  });

  const disableFranchise = useMutation({
    mutationFn: () => api.post(endpoints.myBrandDisable(brandId!), {}),
    onSuccess: () => {
      show('Franchise Mode is off. You’re back to a normal profile.', 'success');
      void qc.invalidateQueries({ queryKey: ['me', 'brand-memberships'] });
      /** Soft-reload the page so the context banner reflects the new state too. */
      router.refresh();
    },
    onError: (err) =>
      show(
        err instanceof AppApiError ? err.message : 'Could not disable Franchise Mode.',
        'danger',
      ),
  });

  const savePolicy = useMutation({
    mutationFn: () => {
      const operators = overview.data?.operators ?? [];
      if (policyMode === 'pooled') {
        return api.put(endpoints.myBrandPayoutPolicy(brandId!), {
          mode: 'pooled',
          splits: [],
        });
      }
      /** The owner's part, then an even split of the rest; the last truck absorbs the rounding. */
      const ownerShareBps = sharePercent * 100;
      const each = Math.floor((10000 - ownerShareBps) / operators.length);
      const splits = operators.map((op, i) => ({
        operatorId: op.operatorId,
        shareBps:
          i === operators.length - 1 ? 10000 - ownerShareBps - each * (operators.length - 1) : each,
      }));
      return api.put(endpoints.myBrandPayoutPolicy(brandId!), {
        mode: 'per_operator',
        ownerShareBps,
        splits,
      });
    },
    onSuccess: () => {
      show('Money split saved.', 'success');
      void qc.invalidateQueries({ queryKey: ['brand', brandId, 'overview'] });
    },
    onError: (err) =>
      show(err instanceof AppApiError ? err.message : 'Could not save policy.', 'danger'),
  });

  const pendingInvites = useMemo(
    () => (invites.data ?? []).filter((i) => i.status === 'pending'),
    [invites.data],
  );

  if (memberships.isLoading) {
    return (
      <Page>
        <Skeleton $h="320px" $radius={24} />
      </Page>
    );
  }

  if (memberships.isError) {
    return (
      <Banner tone="danger" action={<Button size="compact" onClick={() => void memberships.refetch()}>Retry</Button>}>
        Franchise Mode couldn’t load.
      </Banner>
    );
  }

  if (!businessId || !biz) {
    return (
      <Page>
        <Big as="h1">Franchise Mode</Big>
        <Text>
          Franchise Mode puts several trucks under one name. You don’t have a business on this account yet, so
          register one first.
        </Text>
        <NextLink href="/vendor/register">
          Register a business <ChevronRight size={20} aria-hidden />
        </NextLink>
      </Page>
    );
  }

  const operators = overview.data?.operators ?? [];
  const brandLabel = ownedBrand?.brandName ?? (brandName.trim() || biz.name);
  const inSplit = new Set(overview.data?.policy.splits.map((x) => x.operatorId));
  const leftOut = savedMode === 'per_operator' ? operators.filter((o) => !inSplit.has(o.operatorId)) : [];

  return (
    <Page>
      <Hero>
        <Big as="h1">{ownedBrand ? brandLabel : 'One name. More trucks.'}</Big>
        <Text>
          {ownedBrand
            ? operators.length
              ? `${operators.length} truck${operators.length === 1 ? '' : 's'} on the road with you.`
              : 'Your brand is ready. Add the first person who’ll drive for you.'
            : 'Put several trucks under one brand and invite the people who drive them. Each driver sees only their own truck.'}
        </Text>
        <Street
          name={brandLabel}
          trucks={
            ownedBrand
              ? [
                  ...operators.map((o) => ({ key: o.operatorId, label: o.displayName, joined: true })),
                  ...pendingInvites.map((v) => ({ key: v.id, label: 'Invited', joined: false })),
                ]
              : []
          }
        />
      </Hero>

      {!ownedBrand ? (
        <Stack as="section" $gap={16} aria-labelledby="on-h">
          <Mid id="on-h">Turn it on</Mid>
          <Text>Your orders, reviews, followers and payout account stay with {biz.name}.</Text>
          <Input
            label="Brand name (optional)"
            hint={`We’ll use “${biz.name}” if you leave this blank.`}
            placeholder={biz.name}
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
          />
          <BigButton type="button" disabled={enable.isPending} onClick={() => enable.mutate()}>
            {enable.isPending ? 'Turning on…' : 'Turn on Franchise Mode'}
          </BigButton>
        </Stack>
      ) : overview.isError ? (
        <Banner tone="danger" action={<Button size="compact" onClick={() => void overview.refetch()}>Retry</Button>}>
          Your trucks couldn’t load.
        </Banner>
      ) : (
        <>
          {operators.length ? (
            <Stack as="section" $gap={14} aria-labelledby="trucks-h">
              <Mid id="trucks-h">On the road</Mid>
              <Rows>
                {operators.map((o) => (
                  <li key={o.operatorId}>
                    <strong>{o.displayName}</strong>
                    <Button
                      variant="secondary"
                      disabled={retire.isPending}
                      aria-label={`Retire ${o.displayName}`}
                      onClick={() => {
                        if (window.confirm(`Retire ${o.displayName}? Its driver loses access to your brand.`)) {
                          retire.mutate(o.operatorId);
                        }
                      }}
                    >
                      Retire
                    </Button>
                  </li>
                ))}
              </Rows>
            </Stack>
          ) : null}

          <Sheet aria-labelledby="invite-h">
            <Mid id="invite-h">Add a driver</Mid>
            <Text>They open the link, sign in with this email, and get a dashboard for their truck.</Text>
            <Input
              label="Driver’s email"
              type="email"
              autoComplete="off"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
            />
            <Input
              label="Truck name (shown on the map)"
              placeholder="North truck"
              value={truckName}
              onChange={(e) => setTruckName(e.target.value)}
            />
            {businesses.length > 1 ? (
              <Select
                label="Which business are they driving for?"
                value={effectiveSeatBiz}
                onChange={(e) => setSeatBusinessId(e.target.value)}
                options={businesses.map((b) => ({ value: b.id, label: b.name }))}
              />
            ) : null}
            <BigButton
              type="button"
              disabled={
                sendInvite.isPending ||
                !/.+@.+\..+/.test(inviteEmail.trim()) ||
                !truckName.trim() ||
                !effectiveSeatBiz
              }
              onClick={() => sendInvite.mutate()}
            >
              {sendInvite.isPending ? 'Creating…' : 'Create invite'}
            </BigButton>
          </Sheet>

          {pendingInvites.length ? (
            <Stack as="section" $gap={14} aria-labelledby="waiting-h">
              <Mid id="waiting-h">Waiting to join</Mid>
              {pendingInvites.map((inv) => (
                <InvitePass key={inv.id} invite={inv} brand={brandLabel} busy={revoke.isPending} onRevoke={() => revoke.mutate(inv.id)} />
              ))}
            </Stack>
          ) : null}

          <Stack as="section" $gap={16} aria-labelledby="money-h">
            <Mid id="money-h">Who gets what</Mid>
            <Modes role="radiogroup" aria-label="How sales are paid out">
              <button type="button" role="radio" aria-checked={policyMode === 'pooled'} onClick={() => setPolicyMode('pooled')}>
                <strong>All to you</strong>
                <span>You pay your drivers yourself.</span>
              </button>
              <button type="button" role="radio" aria-checked={policyMode === 'per_operator'} onClick={() => setPolicyMode('per_operator')}>
                <strong>Split every sale</strong>
                <span>Each part goes straight to its owner.</span>
              </button>
            </Modes>

            {policyMode === 'per_operator' ? (
              operators.length ? (
                <>
                  <Slice>
                    <div style={{ flexGrow: sharePercent, background: paint.brick, color: paint.white }}>
                      {sharePercent > 0 ? <b className="tnum">{sharePercent}%</b> : null}
                    </div>
                    <div style={{ flexGrow: 100 - sharePercent, background: paint.sun, color: paint.ink }}>
                      <b className="tnum">{100 - sharePercent}%</b>
                    </div>
                  </Slice>
                  <Range>
                    <span>Your share</span>
                    <input
                      type="range"
                      min={0}
                      max={95}
                      step={5}
                      value={sharePercent}
                      aria-valuetext={`${sharePercent}%`}
                      onChange={(e) => setSharePercent(Number(e.target.value))}
                    />
                  </Range>
                  <Text>
                    From {formatCents(SALE_CENTS)} left after fees, you’d get{' '}
                    {formatCents((SALE_CENTS * sharePercent) / 100)} and{' '}
                    {operators.length === 1 ? operators[0]!.displayName : `each of ${operators.length} trucks`} would get{' '}
                    {formatCents(Math.floor((SALE_CENTS * (100 - sharePercent)) / 100 / operators.length))}.
                  </Text>
                  <Small>A part goes to you instead if a driver hasn’t set up payouts yet.</Small>
                </>
              ) : (
                <Text>You can split sales once a driver has joined.</Text>
              )
            ) : null}
            {leftOut.length ? (
              <Banner tone="warning">
                {leftOut.map((o) => o.displayName).join(', ')} joined after you set the split and gets nothing yet.
                Save again to include {leftOut.length === 1 ? 'it' : 'them'}.
              </Banner>
            ) : null}
            <BigButton
              type="button"
              disabled={savePolicy.isPending || !overview.data || (policyMode === 'per_operator' && !operators.length)}
              onClick={() => savePolicy.mutate()}
            >
              {savePolicy.isPending ? 'Saving…' : 'Save the split'}
            </BigButton>
          </Stack>

          <nav aria-label="More for your brand">
            <NextLink href={`/brand/${ownedBrand.brandId}/overview`}>
              Brand overview and earnings <ChevronRight size={20} aria-hidden />
            </NextLink>
            <NextLink href={`/brand/${ownedBrand.brandId}/members`}>
              Members and roles <ChevronRight size={20} aria-hidden />
            </NextLink>
          </nav>

          <Off aria-labelledby="off-h">
            <h2 id="off-h">Turn off Franchise Mode</h2>
            <Text>
              This deletes the brand and takes you back to a single truck. Your business, orders, reviews and
              followers stay.
            </Text>
            {operators.length || pendingInvites.length ? (
              <Text>
                First{' '}
                {[
                  operators.length ? `retire ${operators.length} truck${operators.length === 1 ? '' : 's'}` : '',
                  pendingInvites.length
                    ? `cancel ${pendingInvites.length} invite${pendingInvites.length === 1 ? '' : 's'}`
                    : '',
                ]
                  .filter(Boolean)
                  .join(' and ')}
                .
              </Text>
            ) : null}
            <Button
              variant="secondary"
              disabled={disableFranchise.isPending || !overview.data || operators.length + pendingInvites.length > 0}
              onClick={() => {
                if (window.confirm(`Turn off Franchise Mode for ${ownedBrand.brandName}? This deletes the brand.`)) {
                  disableFranchise.mutate();
                }
              }}
            >
              Turn off
            </Button>
          </Off>
        </>
      )}
    </Page>
  );
}

/** The convoy: your truck in front, then every truck in the brand. It pulls in as it scrolls into view. */
function Street({ name, trucks }: { name: string; trucks: { key: string; label: string; joined: boolean }[] }) {
  const ref = useTravel<HTMLDivElement>('--in', 0.9);
  const shown = [{ key: 'lead', label: name, joined: true }, ...trucks].slice(0, 4);
  return (
    <Road ref={ref} aria-hidden data-count={shown.length}>
      {shown.map((t, i) => (
        <Parked key={t.key} style={{ '--i': i } as React.CSSProperties}>
          <TruckSide label={t.label} color={i === 0 ? paint.brick : '#e9edf4'} ink={i === 0 ? paint.white : paint.ink} joined={t.joined} />
        </Parked>
      ))}
    </Road>
  );
}

function TruckSide({ label, color, ink, joined }: { label: string; color: string; ink: string; joined: boolean }) {
  const text = label.length > 16 ? `${label.slice(0, 15)}…` : label;
  return (
    <svg viewBox="0 0 300 160" style={{ opacity: joined ? 1 : 0.45 }}>
      <ellipse cx="150" cy="148" rx="140" ry="8" fill="#000" opacity="0.35" />
      <path d="M12 22a8 8 0 0 1 8-8h186a8 8 0 0 1 8 8v106H12z" fill={color} />
      <path d="M12 104h202v24H12z" fill={shade(color, -0.22)} />
      <path d="M214 42h36c6 0 10 3 13 8l18 32c5 2 9 6 9 13v33h-76z" fill={shade(color, -0.1)} />
      <path d="M224 52h24c4 0 6 2 8 5l14 26h-46z" fill="#22314f" />
      <path d="M224 52h16l-10 31h-6z" fill="#4d6390" />
      <rect x="34" y="34" width="112" height="38" rx="3" fill="#2b1c12" />
      <path d="M34 34h112v14H34z" fill="#ffdf9a" opacity="0.85" />
      <path d="M28 30h124l8 14H20z" fill={shade(color, 0.35)} />
      <path d="M30 72h120v6H30z" fill="#c5ccd8" />
      <text x="113" y="98" textAnchor="middle" fontSize="19" fontWeight="800" fill={ink}>
        {text}
      </text>
      <rect x="284" y="104" width="8" height="10" rx="2" fill="#ffe9a8" />
      <rect x="8" y="124" width="284" height="7" rx="2" fill="#1a1d26" />
      {[64, 244].map((x) => (
        <g key={x}>
          <circle cx={x} cy="130" r="20" fill="#14161c" />
          <circle cx={x} cy="130" r="10" fill="#aab3c2" />
          <circle cx={x} cy="130" r="4" fill="#5a6272" />
        </g>
      ))}
    </svg>
  );
}

function InvitePass({ invite, brand, busy, onRevoke }: { invite: BrandInvite; brand: string; busy: boolean; onRevoke: () => void }) {
  const { show } = useToast();
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare(typeof navigator.share === 'function'), []);
  const url = invite.acceptUrl
    ? new URL(invite.acceptUrl, typeof window === 'undefined' ? 'https://streetserves.com' : window.location.origin).toString()
    : null;
  return (
    <Sheet as="article" aria-label={`Invite for ${invite.inviteeEmail}`}>
      <div>
        <Email>{invite.inviteeEmail}</Email>
        <Small>
          Works until {new Date(invite.expiresAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, only
          with this email.
        </Small>
      </div>
      {url ? <Url data-testid="invite-link">{url}</Url> : null}
      <Actions>
        {url && canShare ? (
          <Button
            onClick={() =>
              void navigator.share({ title: `Join ${brand} on StreetServes`, url }).catch(() => undefined)
            }
          >
            <Share2 size={18} aria-hidden /> Send link
          </Button>
        ) : null}
        {url ? (
          <Button
            variant="secondary"
            onClick={() =>
              void navigator.clipboard.writeText(url).then(
                () => show('Invite link copied.', 'success'),
                () => show('Couldn’t copy. Press and hold the link instead.', 'warning'),
              )
            }
          >
            <Copy size={18} aria-hidden /> Copy link
          </Button>
        ) : null}
        <Button variant="tertiary" disabled={busy} onClick={onRevoke}>
          Cancel invite
        </Button>
      </Actions>
    </Sheet>
  );
}

const Hero = styled(NavyBand)`
  padding-bottom: 0;
  overflow: clip;
`;
/** Trucks stand on one road, the lead truck largest and nearest. */
const Road = styled.div`
  ${bleed}
  position: relative;
  height: 250px;
  margin-top: 8px;
  background: linear-gradient(transparent 62%, #2a3040 62%, #1c212d);
  &::after {
    content: '';
    position: absolute;
    inset: auto 0 22px;
    height: 5px;
    background: repeating-linear-gradient(90deg, ${paint.sun} 0 34px, transparent 34px 62px);
    transform: translateX(calc(var(--in, 1) * -62px));
  }
`;
const Parked = styled.div`
  position: absolute;
  bottom: calc(26px + var(--i) * 30px);
  left: calc(3% + var(--i) * 27%);
  z-index: calc(9 - var(--i));
  width: calc(248px - var(--i) * 38px);
  transform: translateX(calc((1 - var(--in, 1)) * (120px + var(--i) * 90px)));
`;
const Rows = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    min-height: 68px;
  }
  li + li {
    border-top: 1px solid ${({ theme }) => theme.color.line2};
  }
  strong {
    ${display}
    font-size: 24px;
    overflow-wrap: anywhere;
  }
`;
const Email = styled.h3`
  font-size: 18px;
  overflow-wrap: anywhere;
`;
const Url = styled.p`
  padding: 12px 14px;
  border-radius: 14px;
  background: ${({ theme }) => theme.color.line};
  font-size: 14px;
  line-height: 1.4;
  overflow-wrap: anywhere;
  user-select: all;
`;
const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
`;
const Modes = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  button {
    display: grid;
    gap: 6px;
    align-content: start;
    min-height: 112px;
    padding: 16px;
    border: 0;
    border-radius: 20px;
    background: ${({ theme }) => theme.color.line};
    color: ${({ theme }) => theme.color.textPrimary};
    font: inherit;
    text-align: left;
    cursor: pointer;
    transition: transform 160ms ${({ theme }) => theme.motion.easeOut};
  }
  strong {
    ${display}
    font-size: 21px;
    line-height: 1.1;
  }
  span {
    font-size: 14px;
    line-height: 1.35;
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
/** One sale, cut where the slider is. */
const Slice = styled.div`
  display: flex;
  gap: 4px;
  height: 104px;
  border-radius: 20px;
  overflow: hidden;
  div {
    display: grid;
    place-items: center;
    min-width: 0;
    flex-basis: 0;
    overflow: hidden;
    transition: flex-grow 200ms ${({ theme }) => theme.motion.easeOut};
  }
  b {
    ${display}
    font-size: 32px;
  }
`;
const Range = styled.label`
  display: grid;
  gap: 4px;
  font-size: 16px;
  font-weight: 650;
  input {
    width: 100%;
    height: 48px;
    accent-color: ${paint.brick};
    cursor: pointer;
  }
`;
const NextLink = styled(Link)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 64px;
  font-size: 18px;
  font-weight: 700;
  color: ${({ theme }) => theme.color.textPrimary};
  & + & {
    border-top: 1px solid ${({ theme }) => theme.color.line2};
  }
`;
const Off = styled.section`
  display: grid;
  justify-items: start;
  gap: 12px;
  padding: 24px 0;
  border-top: 1px solid ${({ theme }) => theme.color.line2};
  h2 {
    font-size: 18px;
  }
`;
