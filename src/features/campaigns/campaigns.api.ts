/**
 * The Great Ice Cream Giveaway — types and data hooks (backend `modules/campaigns`).
 *
 * Two ledgers, never summed:
 *   • `complimentary` — free ice creams handed out at giveaway events.
 *   • `qualifying_sale` — paid orders during an APPROVED record-attempt window.
 * The stats payload keeps them under separate keys, and `qualifyingSales` is null until an
 * approved attempt window has opened. No helper in this file adds them together; the campaign
 * tests check that none does.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, requestText } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';

/** The one campaign this build knows about (seeded by the backend migration). */
export const ICE_CREAM_CAMPAIGN_SLUG = 'ice-cream-2027';

/** What a pass QR carries; the backend accepts it, the bare code, or the code typed with dashes. */
export const PASS_QR_PREFIX = 'ssgp1.';

export type CampaignStatus = 'draft' | 'active' | 'paused' | 'closed';
export type RecordAttemptStatus = 'anticipated' | 'application_submitted' | 'approved' | 'withdrawn';
export type CampaignEventKind = 'test_day' | 'giveaway' | 'sponsored_giveaway' | 'record_attempt';
export type CampaignEventStatus = 'scheduled' | 'live' | 'completed' | 'cancelled';
export type EnrollmentStatus = 'applied' | 'approved' | 'rejected' | 'withdrawn';
export type RegistrationInterest = 'free_ice_cream' | 'record_challenge';
export type RecordChallengeRole = 'customer' | 'truck' | 'volunteer' | 'witness';
export type SaleVerificationStatus = 'pending' | 'verified' | 'rejected';

export interface CampaignMilestone {
  key: string;
  title: string;
  completedAt: string | null;
  targetLabel: string | null;
}

export interface RecordAttempt {
  status: RecordAttemptStatus;
  categoryText: string | null;
  gwrReference: string | null;
  windowStart: string | null;
  windowEnd: string | null;
}

export interface PublicCampaign {
  slug: string;
  name: string;
  status: CampaignStatus;
  region: string;
  startsAt: string | null;
  endsAt: string | null;
  recordAttempt: RecordAttempt;
  milestones: CampaignMilestone[];
  disclaimer: string;
  captchaRequired: boolean;
  /** Whether a copy of the pass can really be emailed or texted. Absent on an older backend. */
  canSendPass?: boolean;
}

export interface CampaignStats {
  complimentary: { kind: 'complimentary'; label: string; total: number };
  participatingTrucks: number;
  registeredCustomers: number;
  campaignSponsors: number;
  communitiesServed: { count: number; names: string[] };
  events: { upcoming: number; completed: number };
  qualifyingSales: {
    kind: 'qualifying_sale';
    label: string;
    pendingVerification: number;
    verified: number;
  } | null;
  asOf: string;
}

export interface CampaignEvent {
  id: string;
  title: string;
  kind: CampaignEventKind;
  areaLabel: string;
  location: { lng: number; lat: number } | null;
  startsAt: string;
  endsAt: string;
  status: CampaignEventStatus;
  capacity: number | null;
  remaining: number | null;
  eligibility: string | null;
  trucks: Array<{ id: string; name: string }>;
  sponsors: Array<{ id: string; name: string; logoUrl: string | null }>;
}

export interface AdminCampaignEvent extends CampaignEvent {
  complimentaryGiven: number;
}

export interface MyCampaignEvent extends CampaignEvent {
  myTruckIds: string[];
}

export interface Enrollment {
  id: string;
  businessId: string;
  businessName: string | null;
  status: EnrollmentStatus;
  permitsConfirmed: boolean;
  insuranceConfirmed: boolean;
  serviceAreas: string[];
  availableDates: string[];
  note: string | null;
  decisionNote: string | null;
  createdAt: string | null;
}

export interface MyCampaign {
  campaign: { slug: string; name: string; status: CampaignStatus };
  businesses: Array<{ id: string; name: string }>;
  enrollments: Enrollment[];
  events: MyCampaignEvent[];
}

export interface Redemption {
  id: string;
  eventId: string;
  truckId: string;
  kind: 'complimentary';
  withPass: boolean;
  quantity: number;
  method: 'qr' | 'manual' | 'walk_up';
  recordedAt: string;
  voided: boolean;
}

export interface RegistrationInput {
  name: string;
  email?: string;
  phone?: string;
  zip: string;
  consentEmail: boolean;
  consentSms: boolean;
  interests: RegistrationInterest[];
  recordRoles: RecordChallengeRole[];
  source?: string;
  captchaToken?: string;
  website?: string;
}

export type RegistrationResult =
  | { status: 'registered'; passCode: string; passQr: string; passUrl: string }
  | { status: 'already_registered' };

export interface PublicPass {
  campaignName: string;
  firstName: string;
  passCode: string;
  passQr: string;
  disclaimer: string;
}

export interface AdminCampaign extends Omit<PublicCampaign, 'captchaRequired' | 'canSendPass'> {
  id: string;
}

export interface RegistrationSummary {
  total: number;
  recordChallenge: number;
  reminderConsent: { email: number; sms: number };
  topZips: Array<{ zip: string; count: number }>;
}

export interface QualifyingSale {
  id: string;
  eventId: string;
  orderId: string;
  truckId: string;
  quantity: number;
  kind: 'qualifying_sale';
  paidAt: string;
  recordedAt: string;
  verificationStatus: SaleVerificationStatus;
}

export type ExportKind = 'redemptions' | 'qualifying_sales' | 'registrations';

const keys = {
  campaign: (slug: string) => ['campaign', slug] as const,
  stats: (slug: string) => ['campaign', slug, 'stats'] as const,
  events: (slug: string) => ['campaign', slug, 'events'] as const,
  pass: (slug: string, code: string) => ['campaign', slug, 'pass', code] as const,
  mine: (slug: string) => ['campaign', slug, 'mine'] as const,
  tally: (eventId: string, truckId: string) => ['campaign-event', eventId, 'tally', truckId] as const,
  admin: (slug: string) => ['admin', 'campaign', slug] as const,
};

// ─── Public ──────────────────────────────────────────────────────────────────────────────────────

export function useCampaign(slug = ICE_CREAM_CAMPAIGN_SLUG) {
  return useQuery({
    queryKey: keys.campaign(slug),
    queryFn: () => api.get<PublicCampaign>(endpoints.campaigns.campaign(slug)),
    staleTime: 5 * 60_000,
  });
}

/** The live dashboard. Polls every 30 s; the backend caches for 15 s, so this is cheap. */
export function useCampaignStats(slug = ICE_CREAM_CAMPAIGN_SLUG) {
  return useQuery({
    queryKey: keys.stats(slug),
    queryFn: () => api.get<CampaignStats>(endpoints.campaigns.stats(slug)),
    refetchInterval: 30_000,
    staleTime: 15_000,
  });
}

export function useCampaignEvents(slug = ICE_CREAM_CAMPAIGN_SLUG, enabled = true) {
  return useQuery({
    queryKey: keys.events(slug),
    queryFn: () =>
      api.get<{ upcoming: CampaignEvent[]; completed: CampaignEvent[] }>(endpoints.campaigns.events(slug)),
    staleTime: 60_000,
    enabled,
  });
}

export function usePass(code: string, slug = ICE_CREAM_CAMPAIGN_SLUG) {
  return useQuery({
    queryKey: keys.pass(slug, code),
    queryFn: () => api.get<PublicPass>(endpoints.campaigns.pass(slug, code)),
    retry: false,
    staleTime: Infinity,
  });
}

export function useRegister(slug = ICE_CREAM_CAMPAIGN_SLUG) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: RegistrationInput) =>
      api.post<RegistrationResult>(endpoints.campaigns.register(slug), input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.stats(slug) }),
  });
}

// ─── Trucks ──────────────────────────────────────────────────────────────────────────────────────

export function useMyCampaign(slug = ICE_CREAM_CAMPAIGN_SLUG) {
  return useQuery({
    queryKey: keys.mine(slug),
    queryFn: () => api.get<MyCampaign>(endpoints.campaigns.mine(slug)),
    staleTime: 30_000,
  });
}

export function useEnroll(slug = ICE_CREAM_CAMPAIGN_SLUG) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      businessId: string;
      permitsConfirmed: true;
      insuranceConfirmed: true;
      serviceAreas: string[];
      availableDates: string[];
      note?: string;
    }) => api.post<Enrollment>(endpoints.campaigns.enroll(slug), input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.mine(slug) }),
  });
}

export function useWithdraw(slug = ICE_CREAM_CAMPAIGN_SLUG) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (enrollmentId: string) => api.post<Enrollment>(endpoints.campaigns.withdraw(enrollmentId)),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.mine(slug) }),
  });
}

export function useTruckTally(eventId: string, truckId: string) {
  return useQuery({
    queryKey: keys.tally(eventId, truckId),
    queryFn: () =>
      api.get<{ recent: Redemption[]; truckTotal: number }>(endpoints.campaigns.myRedemptions(eventId), {
        query: { truckId },
      }),
    refetchInterval: 20_000,
  });
}

/** A per-tap id. A retry of the same tap sends the same id, so it is counted once. */
export function newTapId(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return `tap_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

export function useRedeem(eventId: string, truckId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { tapId: string; passCode?: string; quantity?: number }) =>
      api.post<{ redemption: Redemption; replayed: boolean }>(endpoints.campaigns.redeem(eventId), {
        truckId,
        ...input,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.tally(eventId, truckId) });
      // The event's "left" figure is shared with every other truck on it.
      void qc.invalidateQueries({ queryKey: keys.mine(ICE_CREAM_CAMPAIGN_SLUG) });
    },
  });
}

export function useVoidRedemption(eventId: string, truckId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (redemptionId: string) => api.post<Redemption>(endpoints.campaigns.voidRedemption(redemptionId)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.tally(eventId, truckId) });
      // The event's "left" figure is shared with every other truck on it.
      void qc.invalidateQueries({ queryKey: keys.mine(ICE_CREAM_CAMPAIGN_SLUG) });
    },
  });
}

// ─── Admin ───────────────────────────────────────────────────────────────────────────────────────

export function useAdminCampaign(slug = ICE_CREAM_CAMPAIGN_SLUG) {
  return useQuery({
    queryKey: [...keys.admin(slug), 'settings'],
    queryFn: () => api.get<AdminCampaign>(endpoints.campaigns.admin.campaign(slug)),
  });
}

export function useUpdateCampaign(slug = ICE_CREAM_CAMPAIGN_SLUG) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: {
      status?: CampaignStatus;
      recordAttempt?: Partial<RecordAttempt>;
      milestones?: CampaignMilestone[];
    }) => api.patch<AdminCampaign>(endpoints.campaigns.admin.campaign(slug), patch),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.admin(slug) });
      void qc.invalidateQueries({ queryKey: keys.campaign(slug) });
    },
  });
}

export function useAdminEnrollments(slug = ICE_CREAM_CAMPAIGN_SLUG) {
  return useQuery({
    queryKey: [...keys.admin(slug), 'enrollments'],
    queryFn: () => api.get<Enrollment[]>(endpoints.campaigns.admin.enrollments(slug)),
  });
}

export function useDecideEnrollment(slug = ICE_CREAM_CAMPAIGN_SLUG) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, approve, note }: { id: string; approve: boolean; note?: string }) =>
      api.post<Enrollment>(endpoints.campaigns.admin.decide(id), { approve, ...(note ? { note } : {}) }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.admin(slug) }),
  });
}

export function useAdminEvents(slug = ICE_CREAM_CAMPAIGN_SLUG) {
  return useQuery({
    queryKey: [...keys.admin(slug), 'events'],
    queryFn: () => api.get<AdminCampaignEvent[]>(endpoints.campaigns.admin.events(slug)),
    refetchInterval: 30_000,
  });
}

export interface EventInput {
  title: string;
  kind: CampaignEventKind;
  areaLabel: string;
  location?: { lng: number; lat: number } | null;
  startsAt: string;
  endsAt: string;
  truckIds: string[];
  sponsorIds?: string[];
  capacity?: number | null;
  eligibility?: string | null;
}

export function useCreateEvent(slug = ICE_CREAM_CAMPAIGN_SLUG) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: EventInput) => api.post<CampaignEvent>(endpoints.campaigns.admin.events(slug), input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.admin(slug) }),
  });
}

export function useUpdateEvent(slug = ICE_CREAM_CAMPAIGN_SLUG) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Partial<Omit<EventInput, 'kind'>> }) =>
      api.patch<CampaignEvent>(endpoints.campaigns.admin.event(id), patch),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.admin(slug) }),
  });
}

export function useSetEventStatus(slug = ICE_CREAM_CAMPAIGN_SLUG) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: CampaignEventStatus }) =>
      api.post<CampaignEvent>(endpoints.campaigns.admin.eventStatus(id), { status }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.admin(slug) }),
  });
}

export function useRegistrationSummary(slug = ICE_CREAM_CAMPAIGN_SLUG) {
  return useQuery({
    queryKey: [...keys.admin(slug), 'registrations'],
    queryFn: () => api.get<RegistrationSummary>(endpoints.campaigns.admin.registrationSummary(slug)),
  });
}

export function useQualifyingSales(slug = ICE_CREAM_CAMPAIGN_SLUG, enabled = true) {
  return useQuery({
    queryKey: [...keys.admin(slug), 'qualifying'],
    queryFn: () => api.get<QualifyingSale[]>(endpoints.campaigns.admin.qualifyingSales(slug)),
    enabled,
  });
}

export function useVerifySale(slug = ICE_CREAM_CAMPAIGN_SLUG) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: SaleVerificationStatus; note?: string }) =>
      api.post(endpoints.campaigns.admin.verifySale(id), { status, ...(note ? { note } : {}) }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.admin(slug) }),
  });
}

/** Downloads one export as a file. Each kind is its own file; there is no combined export. */
export async function downloadCampaignCsv(kind: ExportKind, eventId?: string, slug = ICE_CREAM_CAMPAIGN_SLUG) {
  const { text, filename } = await requestText(endpoints.campaigns.admin.exportCsv(slug), {
    query: { kind, ...(eventId ? { eventId } : {}) },
  });
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename ?? `${slug}-${kind}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
