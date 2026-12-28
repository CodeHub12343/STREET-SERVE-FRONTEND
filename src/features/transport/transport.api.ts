/**
 * Phase 3 — StreetServes Rideshare: types and data hooks (backend `modules/transport`).
 *
 * Money rules every screen keeps:
 *  - The fare is the operator's own tariff. StreetServes takes a 7% connection fee, which goes to the
 *    community ride fund, and nothing else. Card processing is the driver's cost, shown as its own line.
 *  - A driver's voluntary % and a passenger's round-up are separate lines and never change dispatch.
 *  - A ride is dispatched only after the card hold is confirmed; the final charge never exceeds it.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import { endpoints } from '@/lib/api/endpoints';

export type VerificationStatus = 'draft' | 'pending' | 'approved' | 'rejected' | 'suspended' | 'expired';
export type DocType =
  | 'operating_permit'
  | 'commercial_insurance'
  | 'driver_licence'
  | 'taxi_permit'
  | 'vehicle_registration'
  | 'vehicle_inspection';
export type DocSubject = 'operator' | 'member' | 'vehicle';
export type RideStatus =
  | 'requested'
  | 'offered'
  | 'accepted'
  | 'driver_arriving'
  | 'on_trip'
  | 'completed'
  | 'cancelled_by_passenger'
  | 'cancelled_by_driver'
  | 'expired'
  | 'no_show';

export interface Operator {
  id: string;
  kind: 'company' | 'individual';
  legalName: string;
  dba: string | null;
  einLast4: string | null;
  contactPhone: string;
  contactEmail: string;
  city: string;
  status: VerificationStatus;
  statusReason: string | null;
  payoutPolicy: 'company' | 'driver';
  description: string | null;
  permitNumber: string | null;
  permitJurisdiction: string | null;
  currentTariffVersion: number;
  backgroundCheckAttestedAt: string | null;
}

export interface Member {
  id: string;
  userId: string | null;
  role: 'owner' | 'driver';
  status: 'invited' | 'active' | 'removed';
  inviteEmail: string | null;
  displayName: string | null;
  licenceClass: string | null;
  licenceExpiresAt: string | null;
  permitMedallion: string | null;
  yearsLicensed: number | null;
  driverStatus: VerificationStatus;
  driverStatusReason: string | null;
  voluntaryBps: number;
}

export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  plate: string;
  plateState: string;
  seats: number;
  wheelchairAccessible: boolean;
  wheelchairVerified: boolean;
  inspectionExpiresAt: string | null;
  active: boolean;
}

export interface OperatorDocument {
  id: string;
  subjectType: DocSubject;
  subjectId: string;
  docType: DocType;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  expiresAt: string;
  reason: string | null;
  createdAt: string;
}

export interface Tariff {
  version: number;
  baseCents: number;
  perMileCents: number;
  perMinuteCents: number;
  minimumFareCents: number;
  attestedAt: string;
}

export interface OperatorPortal {
  eligibility: { eligible: boolean; reasons: string[] };
  shift: { vehicleId: string; startedAt: string } | null;
  operator: Operator | null;
  membership: (Member & { isOwner: boolean }) | null;
  members: Member[];
  vehicles: Vehicle[];
  documents: OperatorDocument[];
  tariff: Tariff | null;
}

export interface Point {
  lng: number;
  lat: number;
}

export interface EstimateRow {
  operatorId: string;
  operatorName: string;
  kind: 'company' | 'individual';
  estimateCents: number;
  driversOnShiftNearby: number;
}

export interface Estimate {
  route: { distanceM: number; durationS: number; approximate: boolean };
  operators: EstimateRow[];
}

export interface ReceiptLine {
  key: string;
  label: string;
  cents: number;
}

export interface Ride {
  id: string;
  kind: 'request' | 'hail';
  status: RideStatus;
  city: string;
  groupId: string | null;
  pickup: Point & { address: string | null; approximate?: boolean };
  dropoff: (Point & { address: string | null; approximate?: boolean }) | null;
  scheduledFor: string | null;
  wheelchairRequired: boolean;
  seats: number;
  route: { distanceM: number; durationS: number; approximate: boolean } | null;
  estimateCents: number | null;
  holdCents?: number;
  maxFareCents?: number;
  roundupCents?: number;
  paymentStatus?: string;
  payoutStatus?: 'none' | 'paid' | 'held';
  driver?: {
    name: string;
    operatorName: string | null;
    vehicle: { make: string; model: string; plate: string; wheelchairAccessible: boolean } | null;
  } | null;
  tracking?: { available: true; lng: number; lat: number; at: string } | { available: false };
  receipt: { passenger: ReceiptLine[]; passengerTotalCents: number; fundedCents?: number; driver: ReceiptLine[] } | null;
  /** Phase 4: held by the ride fund for this ride (passenger view), and what it finally paid. */
  fundReservedCents?: number;
  fundedCents?: number;
  /** Shown to a driver before accepting: the fund pays part of this fare; they are paid in full either way. */
  fundCovered?: boolean;
  requestedAt: string;
  acceptedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  /** When the current offer round ends. */
  expiresAt?: string | null;
}

export interface RequestResult {
  groupId: string | null;
  rides: { rideId: string; clientSecret: string | null; holdCents: number; estimateCents: number | null; fundReservedCents?: number }[];
}

export interface EarningsTotals {
  completedRides: number;
  fareCents: number;
  connectionFeeCents: number;
  voluntaryCents: number;
  processingCents: number;
  netCents: number;
  cancellationFeeCents: number;
  heldCents: number;
  toRideFundCents: number;
}

export interface Availability {
  open: boolean;
  total: number;
  cells: { lng: number; lat: number; count: number }[];
}

export interface AdminQueue {
  wheelchairVehicles: (Vehicle & { operatorId: string })[];
  operators: Operator[];
  drivers: (Member & { operatorId: string })[];
  documents: {
    id: string;
    operatorId: string;
    subjectType: DocSubject;
    subjectId: string;
    docType: DocType;
    contentType: string;
    expiresAt: string;
    createdAt: string;
  }[];
}

const keys = {
  portal: ['transport', 'portal'] as const,
  earnings: ['transport', 'earnings'] as const,
  offers: ['transport', 'offers'] as const,
  ride: (id: string) => ['transport', 'ride', id] as const,
  mine: (as: 'passenger' | 'driver') => ['transport', 'mine', as] as const,
  availability: (city: string, lng: number, lat: number) => ['transport', 'availability', city, lng, lat] as const,
  admin: ['transport', 'admin'] as const,
};

// ─── Operator portal ────────────────────────────────────────────────────────────────────────
export function useOperatorPortal() {
  return useQuery({ queryKey: keys.portal, queryFn: () => api.get<OperatorPortal>(endpoints.transport.mine) });
}

function usePortalMutation<TIn, TOut>(fn: (input: TIn) => Promise<TOut>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.portal }),
  });
}

export interface RegisterInput {
  kind: 'company' | 'individual';
  legalName: string;
  dba?: string;
  einLast4?: string;
  permitNumber?: string;
  permitJurisdiction?: string;
  contactPhone: string;
  contactEmail: string;
  city: string;
  displayName?: string;
}

export function useRegisterOperator() {
  return usePortalMutation((input: RegisterInput) => api.post<OperatorPortal>(endpoints.transport.operators, input));
}

export function useUpdateOperator(id: string | undefined) {
  return usePortalMutation((patch: Record<string, unknown>) => api.patch<Operator>(endpoints.transport.operator(id!), patch));
}

export function useSubmitOperator(id: string | undefined) {
  return usePortalMutation(() => api.post<Operator>(endpoints.transport.submit(id!)));
}

export function useInviteDriver(id: string | undefined) {
  return usePortalMutation((input: { email: string; displayName?: string }) =>
    api.post<{ memberId: string; inviteUrl: string; expiresAt: string }>(endpoints.transport.invite(id!), input),
  );
}

export function useAcceptInvite() {
  return usePortalMutation((token: string) => api.post<Member>(endpoints.transport.acceptInvite(token)));
}

export function useUpdateMember() {
  return usePortalMutation(({ id, ...patch }: { id: string } & Record<string, unknown>) =>
    api.patch<Member>(endpoints.transport.member(id), patch),
  );
}

export function useAddVehicle(id: string | undefined) {
  return usePortalMutation((input: Record<string, unknown>) => api.post<Vehicle>(endpoints.transport.vehicles(id!), input));
}

export function useSetTariff(id: string | undefined) {
  return usePortalMutation((input: Omit<Tariff, 'version' | 'attestedAt'> & { attested: true }) =>
    api.put<{ version: number }>(endpoints.transport.tariff(id!), input),
  );
}

const DOC_TYPES_ALLOWED = ['application/pdf', 'image/jpeg', 'image/png'];
const MAX_DOC_BYTES = 10 * 1024 * 1024;

/**
 * Private document upload: the server issues a short-lived PUT URL to the PRIVATE bucket and records
 * the document as pending; the file goes straight there. Nobody but a reviewer can ever read it back.
 */
export function useUploadDocument() {
  return usePortalMutation(
    async (input: { file: File; subjectType: DocSubject; subjectId: string; docType: DocType; expiresAt: string }) => {
      if (!DOC_TYPES_ALLOWED.includes(input.file.type)) throw new Error('Upload a PDF, JPG or PNG.');
      if (input.file.size > MAX_DOC_BYTES) throw new Error('Documents must be under 10 MB.');
      const target = await api.post<{ documentId: string; uploadUrl: string }>(endpoints.transport.documents, {
        subjectType: input.subjectType,
        subjectId: input.subjectId,
        docType: input.docType,
        contentType: input.file.type,
        expiresAt: new Date(`${input.expiresAt}T23:59:59`).toISOString(),
      });
      const put = await fetch(target.uploadUrl, { method: 'PUT', body: input.file, headers: { 'Content-Type': input.file.type } });
      if (!put.ok) throw new Error('The upload did not finish. Try again.');
      return target;
    },
  );
}

export function useEarnings(enabled = true) {
  return useQuery({ queryKey: keys.earnings, enabled, queryFn: () => api.get<{ driver: EarningsTotals | null; operator: EarningsTotals | null }>(endpoints.transport.earnings) });
}

// ─── Shift + driver ride actions ────────────────────────────────────────────────────────────
export function useShift() {
  const qc = useQueryClient();
  const done = () => void qc.invalidateQueries({ queryKey: ['transport'] });
  return {
    start: useMutation({ mutationFn: (input: { vehicleId: string; deviceId?: string } & Point) => api.post(endpoints.transport.shiftStart, input), onSuccess: done }),
    end: useMutation({ mutationFn: () => api.post(endpoints.transport.shiftEnd), onSuccess: done }),
    position: useMutation({ mutationFn: (p: Point) => api.post(endpoints.transport.shiftPosition, p) }),
  };
}

export function useRideOffers(enabled: boolean) {
  return useQuery({ queryKey: keys.offers, enabled, refetchInterval: enabled ? 5_000 : false, queryFn: () => api.get<Ride[]>(endpoints.rides.offers) });
}

export function useMyRides(as: 'passenger' | 'driver', refetchMs: number | false = false) {
  return useQuery({ queryKey: keys.mine(as), refetchInterval: refetchMs, queryFn: () => api.get<Ride[]>(`${endpoints.rides.mine}${as === 'driver' ? '?as=driver' : ''}`) });
}

export function useRide(id: string | null) {
  return useQuery({ queryKey: keys.ride(id ?? 'none'), enabled: Boolean(id), refetchInterval: 4_000, queryFn: () => api.get<Ride>(endpoints.rides.ride(id!)) });
}

export function useDriverRideAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action, fareCents, reason }: { id: string; action: 'accept' | 'arrived' | 'start' | 'complete' | 'no-show' | 'driver-cancel'; fareCents?: number; reason?: string }) => {
      const path = {
        accept: endpoints.rides.accept(id),
        arrived: endpoints.rides.arrived(id),
        start: endpoints.rides.start(id),
        complete: endpoints.rides.complete(id),
        'no-show': endpoints.rides.noShow(id),
        'driver-cancel': endpoints.rides.driverCancel(id),
      }[action];
      const body = action === 'complete' ? (fareCents ? { fareCents } : {}) : action === 'driver-cancel' ? (reason ? { reason } : {}) : undefined;
      return api.post<Ride>(path, body);
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['transport'] }),
  });
}

export function useRidePosition() {
  return useMutation({ mutationFn: ({ id, ...p }: { id: string } & Point) => api.post(endpoints.rides.position(id), p) });
}

// ─── Passenger ──────────────────────────────────────────────────────────────────────────────
export interface EstimateInput {
  city: string;
  pickup: Point;
  dropoff: Point;
  wheelchairRequired?: boolean;
  seats?: number;
}

export function useEstimate() {
  return useMutation({ mutationFn: (input: EstimateInput) => api.post<Estimate>(endpoints.rides.estimate, input) });
}

export function useRequestRide() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      input: EstimateInput & {
        pickupAddress?: string;
        dropoffAddress?: string;
        operatorId?: string;
        scheduledFor?: string;
        roundupCents?: number;
        vehicles?: number;
        useCredit?: boolean;
        deviceId?: string;
      },
    ) => api.post<RequestResult>(endpoints.rides.request, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.mine('passenger') });
      void qc.invalidateQueries({ queryKey: ['rideFund'] });
    },
  });
}

export function useHail() {
  return useMutation({
    mutationFn: (input: { city: string; lng: number; lat: number; wheelchairRequired?: boolean; roundupCents?: number }) =>
      api.post<RequestResult>(endpoints.rides.hail, input),
  });
}

export function useCancelRide() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      api.post<Ride & { cancellationFeeCents: number }>(endpoints.rides.cancel(id), reason ? { reason } : {}),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['transport'] }),
  });
}

/** Taxi map layer. Counts in ~1 km cells; a lone driver is never shown. */
export function useTaxiAvailability(city: string, at: Point | null, enabled: boolean) {
  const lng = at ? Number(at.lng.toFixed(2)) : 0;
  const lat = at ? Number(at.lat.toFixed(2)) : 0;
  return useQuery({
    queryKey: keys.availability(city, lng, lat),
    enabled: enabled && Boolean(at),
    refetchInterval: enabled ? 30_000 : false,
    queryFn: () => api.get<Availability>(`${endpoints.transport.availability}?city=${encodeURIComponent(city)}&lng=${lng}&lat=${lat}`),
  });
}

export function usePublicOperator(id: string) {
  return useQuery({
    queryKey: ['transport', 'public', id],
    queryFn: () =>
      api.get<{
        id: string;
        name: string;
        kind: string;
        city: string;
        description: string | null;
        wheelchairAccessibleVehicles: number;
        tariff: Omit<Tariff, 'version' | 'attestedAt'> | null;
      }>(endpoints.transport.publicProfile(id)),
  });
}

// ─── Admin ──────────────────────────────────────────────────────────────────────────────────
export function useTransportQueue() {
  return useQuery({ queryKey: keys.admin, queryFn: () => api.get<AdminQueue>(endpoints.transport.admin.queue) });
}

export interface RideCity {
  slug: string;
  name: string;
  state: string;
  /** StreetServes itself has launched there. Rides can only open in a launched city. */
  live: boolean;
  ridesOpen: boolean;
}

export function useRideCities() {
  return useQuery({ queryKey: [...keys.admin, 'cities'], queryFn: () => api.get<RideCity[]>(endpoints.transport.admin.cities) });
}

export function useSetCityRides() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ slug, open }: { slug: string; open: boolean }) =>
      api.put<{ slug: string; ridesOpen: boolean }>(endpoints.transport.admin.city(slug), open ? { open, legalReviewConfirmed: true } : { open }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: keys.admin });
      void qc.invalidateQueries({ queryKey: ['rideFund'] });
    },
  });
}

export function useTransportDecision() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ kind, id, decision, reason }: { kind: 'document' | 'operator' | 'member'; id: string; decision: 'approve' | 'reject'; reason?: string }) => {
      const path =
        kind === 'document'
          ? endpoints.transport.admin.decideDocument(id)
          : kind === 'operator'
            ? endpoints.transport.admin.decideOperator(id)
            : endpoints.transport.admin.decideMember(id);
      return api.post(path, reason ? { decision, reason } : { decision });
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.admin }),
  });
}

export function useDocumentLink() {
  return useMutation({ mutationFn: (id: string) => api.get<{ url: string; expiresInSec: number }>(endpoints.transport.admin.documentUrl(id)) });
}

export function useSuspendOperator() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => api.post(endpoints.transport.admin.suspend(id), { reason }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.admin }),
  });
}

export function useVerifyWheelchair() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, verified }: { id: string; verified: boolean }) => api.post(endpoints.transport.admin.wheelchairVerify(id), { verified }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: keys.admin }),
  });
}

// ═══ Phase 4 — Pay It Forward transportation ═══════════════════════════════════════════════
export type AttestReason = 'senior' | 'disability' | 'medical_appointment' | 'work_or_job_interview' | 'low_income' | 'other_need';

export interface RideCredits {
  city: string;
  coverage: {
    creditCents: number;
    fundAvailableCents: number;
    monthLeftCents: number;
    usedToday: boolean;
    newAccountHold: boolean;
    /** What the fund would pay toward one ride right now. */
    maxCoverCents: number;
  };
  canAttestThisMonth: boolean;
  selfAttestMonthlyCents: number;
  rules: { perRideCapCents: number; monthlyCapCents: number; creditExpiryDays: number; newAccountDays: number };
  grants: {
    id: string;
    source: 'self_attested' | 'partner';
    reason: AttestReason | null;
    partnerName: string | null;
    amountCents: number;
    remainingCents: number;
    expiresAt: string;
    expired: boolean;
    createdAt: string | null;
  }[];
  fundedRides: { rideId: string; appliedCents: number; at: string | null }[];
}

export interface RideImpact {
  city: string;
  /** Whether StreetServes Rideshare runs in this city right now (read live, not cached). */
  open: boolean;
  asOf: string;
  completedRides: number;
  participatingCompanies: number;
  participatingIndependentDrivers: number;
  participatingDrivers: number;
  connectionFeesCents: number;
  voluntaryCents: number;
  individualContributionsCents: number;
  businessSponsorshipCents: number;
  fundPaidForRidesCents: number;
  freeRides: number;
  discountedRides: number;
  balanceCents: number;
  reservedCents: number;
  availableCents: number;
  recentFundedRides: { date: string; coveredCents: number; fareCents: number | null; creditSource: 'self_attested' | 'partner' | null }[];
}

export interface DriverImpact {
  member: boolean;
  city?: string | null;
  yourFeesToFundCents?: number;
  yourVoluntaryToFundCents?: number;
  fundedRidesYouDrove?: number;
  fundPaidYouCents?: number;
  cityFundPaidForRidesCents?: number;
  cityFreeRides?: number;
  cityDiscountedRides?: number;
}

export interface PartnerPortal {
  partner: {
    id: string;
    name: string;
    city: string;
    monthlyIssueCapCents: number;
    issuedThisMonthCents: number;
    perRecipientMonthlyCents: number;
  } | null;
  issued?: { id: string; amountCents: number; remainingCents: number; note: string | null; createdAt: string | null }[];
}

export interface RideFundAdmin {
  city: string;
  fund: { balanceCents: number; reservedCents: number; ledgerBalanceCents: number; inSync: boolean };
  flags: { id: string; rideId: string; driverUserId: string; operatorId: string; reason: 'no_gps_trace' | 'ended_far_from_dropoff' | 'driver_funded_share'; detail: string | null; createdAt: string | null }[];
  partners: { id: string; userId: string; name: string; city: string; monthlyIssueCapCents: number; active: boolean }[];
  contributions: { id: string; kind: 'individual' | 'business'; displayName: string | null; amountCents: number; status: 'pending' | 'succeeded' | 'failed'; createdAt: string | null }[];
}

const fundKeys = {
  credits: (city: string) => ['rideFund', 'credits', city] as const,
  impact: (city: string) => ['rideFund', 'impact', city] as const,
  driver: ['rideFund', 'driver'] as const,
  partner: ['rideFund', 'partner'] as const,
  admin: (city: string) => ['rideFund', 'admin', city] as const,
};

export function useRideCredits(city: string, enabled = true) {
  return useQuery({
    queryKey: fundKeys.credits(city),
    enabled,
    queryFn: () => api.get<RideCredits>(`${endpoints.rideFund.credits}?city=${encodeURIComponent(city)}`),
  });
}

export function useAttestCredit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { city: string; reason: AttestReason }) => api.post<RideCredits>(endpoints.rideFund.attest, input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['rideFund'] }),
  });
}

export function useRideImpact(city: string) {
  return useQuery({
    queryKey: fundKeys.impact(city),
    queryFn: () => api.get<RideImpact>(`${endpoints.rideFund.impact}?city=${encodeURIComponent(city)}`),
  });
}

export function useDriverImpact(enabled = true) {
  return useQuery({ queryKey: fundKeys.driver, enabled, queryFn: () => api.get<DriverImpact>(endpoints.rideFund.driverImpact) });
}

export function useSponsorRides() {
  return useMutation({
    mutationFn: (input: { city: string; amountCents: number; kind: 'individual' | 'business'; displayName?: string }) =>
      api.post<{ contributionId: string; clientSecret: string | null; amountCents: number }>(endpoints.rideFund.contributions, input),
  });
}

export function usePartnerPortal() {
  return useQuery({ queryKey: fundKeys.partner, queryFn: () => api.get<PartnerPortal>(endpoints.rideFund.partner) });
}

export function useIssueCredit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { recipientEmail: string; amountCents: number; note?: string }) =>
      api.post<{ grantId: string; amountCents: number }>(endpoints.rideFund.issue, input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: fundKeys.partner }),
  });
}

export function useRideFundAdmin(city: string) {
  return useQuery({
    queryKey: fundKeys.admin(city),
    queryFn: () => api.get<RideFundAdmin>(`${endpoints.rideFund.admin.overview}?city=${encodeURIComponent(city)}`),
  });
}

export function useRideFundAdminActions() {
  const qc = useQueryClient();
  const done = () => void qc.invalidateQueries({ queryKey: ['rideFund'] });
  return {
    addPartner: useMutation({
      mutationFn: (input: { email: string; name: string; city: string; monthlyIssueCapCents?: number }) =>
        api.post<{ id: string }>(endpoints.rideFund.admin.partners, input),
      onSuccess: done,
    }),
    setActive: useMutation({
      mutationFn: ({ id, active }: { id: string; active: boolean }) => api.post(endpoints.rideFund.admin.partnerActive(id), { active }),
      onSuccess: done,
    }),
    resolve: useMutation({
      mutationFn: ({ id, resolution }: { id: string; resolution: string }) => api.post(endpoints.rideFund.admin.resolveFlag(id), { resolution }),
      onSuccess: done,
    }),
  };
}
