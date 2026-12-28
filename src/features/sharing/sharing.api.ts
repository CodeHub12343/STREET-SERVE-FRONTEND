/**
 * Phase 7 — social-sharing rewards: types and data hooks (backend `modules/sharing`).
 *
 * The one rule every screen here keeps: a SHARE is something we cannot see. We record that the
 * person tapped a share button ("Shared (unverified)") and that someone opened their link ("Link
 * clicked"). Money is attached only to an outcome the server observes — a new account arrived
 * through the link and did what the campaign asked. No type below can represent "verified share".
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, requestText } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';

export type PromotionType = 'going_live' | 'popup' | 'special_offer' | 'giveaway' | 'event' | 'announcement';
export type QualifyingAction = 'visit_profile' | 'follow' | 'order' | 'wave' | 'claim_offer';
export type PromotionStatus = 'draft' | 'pending_review' | 'live' | 'paused' | 'ended';
export type SharePlatform = 'copy' | 'sms' | 'whatsapp' | 'facebook' | 'x' | 'instagram_story' | 'tiktok' | 'native';
export type RewardStatus = 'pending_review' | 'approved' | 'rejected' | 'paid' | 'held';

export interface Promotion {
  id: string;
  businessId: string;
  type: PromotionType;
  title: string;
  description: string;
  media: { kind: 'image' | 'video'; url: string }[];
  startsAt: string;
  endsAt: string;
  rewardPerConversionCents: number;
  budgetCapCents: number;
  committedCents: number;
  remainingCents: number;
  qualifyingAction: QualifyingAction;
  maxRewardsPerSharer: number;
  reviewThresholdCents: number;
  allowedPlatforms: SharePlatform[];
  status: PromotionStatus;
  rulesVersion: number;
  reviewNote: string | null;
  publishedAt: string | null;
}

export interface FeedPromotion extends Promotion {
  businessName: string;
  joined: boolean;
  shareUrl: string | null;
}

export interface BusinessPromotions {
  budget: { balanceCents: number; status: 'active' | 'paused' };
  campaigns: Promotion[];
}

export interface PromotionInput {
  type: PromotionType;
  title: string;
  description?: string;
  media?: { kind: 'image' | 'video'; key: string; url: string }[];
  startsAt: string;
  endsAt: string;
  rewardPerConversionCents: number;
  budgetCapCents: number;
  qualifyingAction: QualifyingAction;
  maxRewardsPerSharer: number;
  reviewThresholdCents?: number;
  allowedPlatforms?: SharePlatform[];
}

export interface JoinResult {
  code: string;
  url: string;
  shareText: string;
  disclosure: string;
  allowedPlatforms: SharePlatform[];
}

export interface PromotionReport {
  campaign: {
    id: string;
    title: string;
    type: PromotionType;
    status: PromotionStatus;
    qualifyingAction: QualifyingAction;
    rewardPerConversionCents: number;
    startsAt: string;
    endsAt: string;
  };
  sharesIntent: { total: number; byPlatform: Partial<Record<SharePlatform, number>>; label: string };
  participants: number;
  clicks: number;
  arrivals: number;
  qualified: number;
  rejectedByReason: Record<string, number>;
  rewards: Record<'pendingReview' | 'approvedUnpaid' | 'paid' | 'rejected', { count: number; cents: number }>;
  costPerConversionCents: number | null;
  budget: { capCents: number; committedCents: number; remainingCapCents: number; businessBalanceCents: number };
  ledger: { rewardsBookedCents: number; rewardsPaidOutCents: number; reconciled: boolean };
  rows: {
    id: string;
    createdAt: string;
    amountCents: number;
    status: RewardStatus;
    reviewSignals: string[];
    rejectionReason: string | null;
    paidAt: string | null;
  }[];
}

export interface MySharing {
  totals: { earnedCents: number; paidCents: number; heldCents: number; pendingCents: number };
  links: {
    code: string;
    url: string;
    campaignId: string;
    campaignTitle: string;
    campaignStatus: PromotionStatus;
    businessName: string;
    rewardPerConversionCents: number;
    qualifyingAction: QualifyingAction | null;
    sharedUnverified: number;
    linkClicked: number;
    arrivals: number;
    qualified: number;
    rejected: { reason: string | null; message: string | null }[];
  }[];
  rewards: {
    id: string;
    campaignId: string;
    campaignTitle: string;
    amountCents: number;
    status: RewardStatus;
    rejectionReason: string | null;
    createdAt: string;
    paidAt: string | null;
  }[];
}

export interface QueuedReward {
  id: string;
  createdAt: string;
  amountCents: number;
  signals: string[];
  businessName: string | null;
  campaignTitle: string | null;
  qualifyingAction: QualifyingAction | null;
  sharerId: string;
  sharerRewards24h: number;
  recipientAccountAgeDays: number | null;
  minutesFromArrivalToAction: number | null;
}

export interface ReviewPromotion extends Promotion {
  businessName: string | null;
}

const keys = {
  forBusiness: (id: string) => ['sharing', 'business', id] as const,
  report: (id: string) => ['sharing', 'report', id] as const,
  feed: ['sharing', 'feed'] as const,
  mine: ['sharing', 'mine'] as const,
  queue: ['sharing', 'admin', 'queue'] as const,
  review: ['sharing', 'admin', 'review'] as const,
};

// ─── Business ────────────────────────────────────────────────────────────────────────────────
export function useBusinessPromotions(businessId: string | null | undefined) {
  return useQuery({
    queryKey: keys.forBusiness(businessId ?? 'none'),
    enabled: Boolean(businessId),
    queryFn: () => api.get<BusinessPromotions>(endpoints.sharing.forBusiness(businessId!)),
  });
}

export function useCreatePromotion(businessId: string | null | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: PromotionInput) => api.post<Promotion>(endpoints.sharing.create, { businessId, ...input }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.forBusiness(businessId ?? 'none') }),
  });
}

export function useUpdatePromotion(businessId: string | null | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...patch }: Partial<PromotionInput> & { id: string; status?: 'live' | 'paused' | 'ended' }) =>
      api.patch<Promotion>(endpoints.sharing.promotion(id), patch),
    onSuccess: (_d, v) => {
      void qc.invalidateQueries({ queryKey: keys.forBusiness(businessId ?? 'none') });
      void qc.invalidateQueries({ queryKey: keys.report(v.id) });
    },
  });
}

export function usePromotionReport(id: string | null) {
  return useQuery({
    queryKey: keys.report(id ?? 'none'),
    enabled: Boolean(id),
    queryFn: () => api.get<PromotionReport>(endpoints.sharing.report(id!)),
  });
}

export async function downloadPromotionCsv(id: string) {
  const { text, filename } = await requestText(endpoints.sharing.report(id), { query: { format: 'csv' } });
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename ?? `promotion-${id}-rewards.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ─── Sharer ──────────────────────────────────────────────────────────────────────────────────
export function usePromotionFeed() {
  return useQuery({
    queryKey: keys.feed,
    queryFn: () => api.get<FeedPromotion[]>(endpoints.sharing.feed, { query: { limit: 30 } }),
  });
}

export function useJoinPromotion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, deviceFingerprint }: { id: string; deviceFingerprint?: string }) =>
      api.post<JoinResult>(endpoints.sharing.join(id), {
        adultConfirmed: true,
        disclosureAccepted: true,
        ...(deviceFingerprint ? { deviceFingerprint } : {}),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.feed });
      void qc.invalidateQueries({ queryKey: keys.mine });
    },
  });
}

export function useRecordShareIntent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ code, platform }: { code: string; platform: SharePlatform }) =>
      api.post<{ status: 'intent' }>(endpoints.sharing.intent(code), { platform }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.mine }),
  });
}

export function useMySharing() {
  return useQuery({ queryKey: keys.mine, queryFn: () => api.get<MySharing>(endpoints.sharing.mine) });
}

// ─── Admin ───────────────────────────────────────────────────────────────────────────────────
export function useRewardQueue() {
  return useQuery({ queryKey: keys.queue, queryFn: () => api.get<QueuedReward[]>(endpoints.sharing.admin.queue) });
}

export function useDecideReward() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, decision, reason }: { id: string; decision: 'approve' | 'reject'; reason?: string }) =>
      api.post<{ id: string; status: RewardStatus }>(endpoints.sharing.admin.decide(id), {
        decision,
        ...(reason ? { reason } : {}),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.queue }),
  });
}

export function usePromotionsForReview() {
  return useQuery({
    queryKey: keys.review,
    queryFn: () => api.get<ReviewPromotion[]>(endpoints.sharing.admin.campaignsForReview),
  });
}

export function useReviewPromotion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, decision, note }: { id: string; decision: 'approve' | 'reject'; note?: string }) =>
      api.post<{ id: string; status: PromotionStatus }>(endpoints.sharing.admin.reviewCampaign(id), {
        decision,
        ...(note ? { note } : {}),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.review }),
  });
}

/** Attribute a signed-in arrival through a share link. Called once by `ShareRefCapture`. */
export function attributeShareArrival(code: string, deviceFingerprint?: string) {
  return api.post<{ status: 'attributed' | 'qualified' | 'rejected'; firstTouch: boolean }>(
    endpoints.sharing.attribute(code),
    deviceFingerprint ? { deviceFingerprint } : {},
  );
}
