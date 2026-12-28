/**
 * Copy for the rideshare screens, in one file so the copy-claims test can read all of it.
 *
 * Rules (spec §6, ADR-002, D-R4):
 *  - No "retail commission" comparison anywhere. The fee is stated as what it is: 7%, to the ride fund.
 *  - Drivers and taxi companies are independent businesses. We connect; we don't employ or dispatch
 *    "our" drivers.
 *  - A contribution is "voluntary", never a donation, and never tax-deductible.
 *  - Tracking is shown only from positions the driver's app actually reported.
 */
import type { AttestReason, DocType, RideStatus, VerificationStatus } from './transport.api';

export const rideCopy = {
  title: 'Ride',
  intro:
    'Book a ride with an independently owned taxi company or driver. They set the fare; StreetServes adds nothing to it.',
  feeLine: 'The operator pays a 7% connection fee, and all of it goes to the community ride fund.',
  holdLine: (hold: string) =>
    `Your card is authorised for up to ${hold}. You are charged only the final fare (plus any round-up), never more.`,
  approximate: 'Approximate: based on straight-line distance.',
  noOperators: 'No participating taxi is available for this trip right now.',
  closed: 'StreetServes Rideshare is not open in your city yet. It opens city by city after legal review.',
  locationNeeded: 'Share your location to set the pickup, or enter coordinates by hand.',
  roundupHelp: 'Optional. Rounds your payment up for the community ride fund. It is not a tip and never changes which driver you get.',
  cancelFree: 'Free to cancel until 2 minutes after a driver accepts.',
  cancelFee: (fee: string) => `Cancelling now pays the driver a ${fee} fee for the trip they made.`,
  trackingUnavailable: 'Live tracking unavailable: the driver’s app has not reported a position recently.',
  hailIntro: 'Wave down a nearby participating taxi. Drivers within about half a mile see your request.',
  hailHold: (hold: string) => `A hail has no destination yet, so your card is authorised for up to ${hold}.`,
};

export const driveCopy = {
  title: 'Drive a taxi',
  intro:
    'Take StreetServes ride requests in your own licensed taxi. You keep your fare minus the 7% connection fee (which funds community rides) and card processing.',
  notRegistered: 'Register your taxi business or yourself as an independent driver to get started.',
  voluntaryHelp:
    'Optional. An extra share of each fare for the community ride fund. It never affects which rides you are offered.',
  offerApproximate: 'Pickup shown to about 400 m until you accept.',
  meterHelp: 'Leave blank to charge your posted rate for the planned route.',
};

export const operatorCopy = {
  title: 'Taxi operator',
  intro:
    'Your business stays yours. Register, upload your permit and insurance, set your rates, and add drivers and vehicles.',
  attest:
    'I confirm every driver on this account holds the background check and permits my city requires for taxi service.',
  tariffAttest: 'I confirm these rates are the ones I am licensed to charge.',
  reviewNote: 'A StreetServes reviewer checks every document before you can take rides.',
  einNote: 'We store only the last 4 digits.',
};

/**
 * Phase 4 — Pay It Forward transportation. Copy rules: the fund is shared and can run out, so
 * nothing here promises a free ride; credit is an allowance, not money; figures on the impact page
 * are what has happened, never a projection.
 */
export const fundCopy = {
  creditsTitle: 'Ride credit',
  creditsIntro:
    'The community ride fund is filled by every ride’s 7% connection fee and by people and businesses who sponsor rides. Ride credit lets you draw on it.',
  attestIntro: (amount: string) =>
    `If one of these applies to you, you can claim ${amount} of ride credit this month. No documents needed; we ask you to be honest so the fund lasts for everyone.`,
  attestDone: 'You have claimed this month’s ride credit.',
  useCredit: 'Use my ride credit',
  useCreditHelp: (amount: string) => `The ride fund covers up to ${amount} of this ride. Your card holds the rest, if any.`,
  coverNone: {
    noCredit: 'You have no ride credit right now.',
    fundEmpty: 'The community ride fund is empty right now, so credit can’t be used until it is refilled.',
    monthLimit: 'You have used this month’s ride-credit limit.',
    usedToday: 'Ride credit can be used for one ride a day. You can use it again tomorrow.',
    newAccount: (days: number) => `New accounts can use ride credit after ${days} days, or after one paid ride.`,
  },
  fundedLine: (amount: string) => `Ride fund: up to ${amount}`,
  fullyCovered: 'The ride fund covers this whole ride. No card is needed.',
  limits: (perRide: string, perMonth: string, days: number) =>
    `Up to ${perRide} a ride and ${perMonth} a month, one ride a day. Credit expires after ${days} days.`,
  driverPaid: 'The driver is paid the full fare either way.',
  sponsorTitle: 'Sponsor a ride',
  sponsorIntro:
    'Your gift goes into this city’s community ride fund and pays for rides for people who need them. It is a voluntary contribution, not a charitable gift for tax purposes.',
  sponsorBusinessName: 'Business name (shown on the impact page)',
  sponsorThanks: 'Thank you. Your gift is added to the fund as soon as the payment is confirmed.',
  partnerTitle: 'Issue ride credit',
  partnerIntro: 'As an approved partner, you can give ride credit to someone with a StreetServes account.',
  impactTitle: 'Community ride fund',
  impactIntro:
    'Every figure below comes straight from the StreetServes ledger. Nothing here is a projection or an estimate.',
  impactClosed: 'StreetServes Rideshare is not open in this city yet. It opens city by city after legal review.',
  impactEmpty: 'No rides have been paid for by the fund yet.',
  driverImpactTitle: 'Your community impact',
};

export const ATTEST_REASON_LABEL: Record<AttestReason, string> = {
  senior: 'I am 65 or older',
  disability: 'I have a disability',
  medical_appointment: 'I am going to a medical appointment',
  work_or_job_interview: 'I am going to work or a job interview',
  low_income: 'I am on a low income',
  other_need: 'Another need',
};

export const FLAG_REASON_LABEL: Record<'no_gps_trace' | 'ended_far_from_dropoff' | 'driver_funded_share', string> = {
  no_gps_trace: 'No GPS trace during a funded ride',
  ended_far_from_dropoff: 'Ended far from the drop-off',
  driver_funded_share: 'Unusually high share of funded rides',
};

export const RIDE_STATUS_LABEL: Record<RideStatus, string> = {
  requested: 'Confirming your card',
  offered: 'Finding a driver',
  accepted: 'Driver on the way',
  driver_arriving: 'Driver at pickup',
  on_trip: 'On trip',
  completed: 'Completed',
  cancelled_by_passenger: 'Cancelled',
  cancelled_by_driver: 'Cancelled by driver',
  expired: 'No driver available',
  no_show: 'Marked no-show',
};

export const VERIFICATION_LABEL: Record<VerificationStatus, string> = {
  draft: 'Not submitted',
  pending: 'Under review',
  approved: 'Approved',
  rejected: 'Needs changes',
  suspended: 'Suspended',
  expired: 'Document expired',
};

export const DOC_LABEL: Record<DocType, string> = {
  operating_permit: 'Taxi operating permit',
  commercial_insurance: 'Commercial insurance certificate',
  driver_licence: 'Driver licence',
  taxi_permit: 'Taxi driver permit',
  vehicle_registration: 'Vehicle registration',
  vehicle_inspection: 'Vehicle inspection',
};

/** Why a driver can't go on shift, in words they can act on. */
export const ELIGIBILITY_REASON: Record<string, string> = {
  not_registered: 'Register first.',
  operator_draft: 'Submit your operator application.',
  operator_pending: 'Your operator application is under review.',
  operator_rejected: 'Your operator application needs changes.',
  operator_suspended: 'Your operator is suspended.',
  operator_expired: 'An operator document expired. Upload the renewal.',
  driver_draft: 'Add your licence details and upload your licence.',
  driver_pending: 'Your licence is under review.',
  driver_rejected: 'Your driver details need changes.',
  driver_expired: 'Your licence expired. Upload the renewal.',
  licence_expired: 'Your licence expiry date has passed.',
  operator_documents: 'Your permit or insurance is missing or expired.',
  driver_documents: 'Your licence document is missing or expired.',
  no_tariff: 'Set your rates.',
  city_closed: 'Rideshare is not open in your city yet.',
};
