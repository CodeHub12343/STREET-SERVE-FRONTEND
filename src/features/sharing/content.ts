/**
 * Copy for the sharing-rewards screens. Kept in one file so the copy test can read all of it.
 *
 * Status vocabulary is fixed by spec §10.3 and mirrors the backend's STATUS_LABELS exactly. An
 * intent-only share is "Shared (unverified)" — never "verified", "confirmed" or "posted".
 */
import type { PromotionStatus, PromotionType, QualifyingAction, RewardStatus, SharePlatform } from './sharing.api';

export const STAGE_LABELS = {
  intent: 'Shared (unverified)',
  click: 'Link clicked',
  qualified: 'Qualified',
  approved: 'Approved',
  rejected: 'Rejected',
} as const;

export const STAGE_HELP = {
  intent: 'You tapped share. We can’t see whether you posted, so this never earns anything by itself.',
  click: 'Someone opened your link.',
  qualified: 'A new person completed the action. The reward is now being checked.',
  approved: 'Passed our checks. The money is yours.',
  rejected: 'Didn’t meet a rule. The reason is shown.',
} as const;

export const REWARD_STATUS_LABEL: Record<RewardStatus, string> = {
  pending_review: 'Qualified · under review',
  approved: 'Approved',
  held: 'Approved · connect payouts to receive',
  paid: 'Approved · paid',
  rejected: 'Rejected',
};

export const PROMOTION_STATUS_LABEL: Record<PromotionStatus, string> = {
  draft: 'Draft',
  pending_review: 'Waiting for review',
  live: 'Live',
  paused: 'Paused',
  ended: 'Ended',
};

export const PROMOTION_TYPE_LABEL: Record<PromotionType, string> = {
  going_live: 'Going live',
  popup: 'Pop-up location',
  special_offer: 'Special offer',
  giveaway: 'Giveaway',
  event: 'Event',
  announcement: 'Announcement',
};

/** What the new person has to do — written from the sharer's point of view. */
export const ACTION_LABEL: Record<QualifyingAction, string> = {
  visit_profile: 'opens the business page while signed in',
  follow: 'follows the business',
  order: 'places and pays for an order',
  wave: 'waves the truck down',
  claim_offer: 'claims the giveaway',
};

/** Mirrors backend `ALLOWED_ACTIONS` (D-SH2): the server refuses any other pairing. */
export const ALLOWED_ACTIONS: Record<PromotionType, QualifyingAction[]> = {
  going_live: ['follow', 'visit_profile', 'wave'],
  popup: ['follow', 'visit_profile', 'wave'],
  special_offer: ['order'],
  giveaway: ['claim_offer', 'follow'],
  event: ['follow', 'visit_profile'],
  announcement: ['follow', 'visit_profile'],
};

export const PLATFORM_LABEL: Record<SharePlatform, string> = {
  copy: 'Copy link',
  sms: 'Text message',
  whatsapp: 'WhatsApp',
  facebook: 'Facebook',
  x: 'X',
  instagram_story: 'Instagram story',
  tiktok: 'TikTok',
  native: 'More…',
};

/** Mirrors backend `SHARING_BOUNDS`. The server enforces them; these only shape the form. */
export const BOUNDS = {
  rewardMinCents: 25,
  rewardMaxCents: 2_000,
  budgetCapMinCents: 500,
  budgetCapMaxCents: 500_000,
  maxRewardsPerSharer: { min: 1, max: 50 },
  reviewThresholdMaxCents: 500,
  maxCampaignDays: 90,
} as const;

export const SIGNAL_LABEL: Record<string, string> = {
  above_threshold: 'At or above the review threshold',
  velocity: 'Many rewards for this sharer in 24 hours',
  open_fraud_flag: 'Sharer has an open fraud flag',
};

export const sharingCopy = {
  feedTitle: 'Earn by sharing',
  feedHeadline: 'Bring someone new. Get paid.',
  feedIntro:
    'Local businesses pay a small reward when someone new joins StreetServes through your link and does what the promotion asks. Sharing alone doesn’t earn anything: we can’t see your posts, so we only pay for what happens after.',
  feedEmpty: 'No promotions are paying rewards right now. Businesses add them when they go live or run an offer.',
  joinTitle: 'Before you get your link',
  adultLabel: 'I am 18 or older.',
  disclosureLabel:
    'I will keep “#ad” or “Paid partner” on anything I post about this promotion, on every platform.',
  disclosureWhy:
    'You’re paid when your link brings someone new, so anything you post about it is a paid promotion, and the FTC’s endorsement rules expect you to say so.',
  howItWorks: [
    'Share your link anywhere you like.',
    'A person who is new to StreetServes opens it and signs up.',
    'They complete the action within 24 hours.',
    'We check it, then pay you through your connected payout account.',
  ],
  vendorTitle: 'Sharing rewards',
  vendorIntro:
    'Pay people a set amount for each NEW customer their link brings you. Rewards come out of your prepaid sharing balance, and only when the new person completes the action you choose.',
  vendorNoBudget: 'Add funds to your sharing balance before publishing. Rewards are paid from it.',
  firstReview: 'Your first promotion is checked by our team before it goes live. Later ones go live straight away.',
  reportReconciled: 'Matches the ledger',
  reportUnreconciled: 'Does not match the ledger. Contact support; this is a fault on our side.',
  intentNote: 'Shares are what participants told us they did. We can’t see their posts.',
} as const;

/** A stable per-browser id (random, not a fingerprint) so the server can refuse same-device farming. */
export function browserDeviceId(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const KEY = 'ss_device_id';
    let id = window.localStorage.getItem(KEY);
    if (!id) {
      id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
      window.localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return undefined;
  }
}
