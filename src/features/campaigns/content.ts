/**
 * Copy for the public Great Ice Cream Giveaway page (`/ice-cream-giveaway`).
 *
 * Copy rules (checked by `src/test/copyClaims.test.tsx`, which scans this folder):
 *   • The record attempt is ANTICIPATED and subject to Guinness World Records approval. Nothing
 *     here may say or imply that it is approved, endorsed or official.
 *   • No invented numbers. Every count on the page comes from the live dashboard.
 *   • "Partnered with several trucks" is not said: the participating-truck count is shown instead,
 *     and it starts at zero until trucks are approved in the admin screen.
 */
import type { RecordAttempt } from './campaigns.api';

export const campaignContent = {
  eyebrow: 'Silicon Valley · Community campaign',
  h1: 'The Great Ice Cream Giveaway',
  subtitle: 'The Road to a Guinness World Records attempt — anticipated for June 2027',
  positioning:
    'We’re not just giving away ice cream. We’re bringing communities together, supporting local businesses, and preparing to make history.',
  intro:
    'StreetServes is running free ice cream giveaways with independently owned ice cream trucks throughout Silicon Valley, starting with the first StreetServes Test Day. Every giveaway helps us test the platform in real neighbourhoods and build toward an anticipated world-record attempt in June 2027.',
  ctas: {
    register: 'Register for Free Ice Cream',
    sponsor: 'Become a Campaign Sponsor',
    truck: 'Register Your Ice Cream Truck',
    challenge: 'Join the World Record Challenge',
  },
  dashboardTitle: 'The campaign so far',
  dashboardSupport:
    'Live figures from the platform. Free ice creams are counted on their own and are never added to record-attempt sales.',
  eventsTitle: 'Giveaway dates',
  roadTitle: 'The Road to June 2027',
  roadSupport:
    'What has to happen before the anticipated attempt. A step is marked done only when it is.',
  moreTitle: 'More than a world record',
  more:
    'Through StreetServes, customers can discover participating ice cream trucks, see where they are, request stops, browse menus, place orders, and join promotional giveaways — the traditional ice cream truck, brought into the digital age, helping independent owners reach more customers.',
  howTitle: 'How the free ice cream works',
  how: [
    'Register below. You get a pass — a QR code and a short code.',
    'Come to a giveaway event while it is on. Dates and areas are listed on this page.',
    'Show your pass at a participating truck. One free ice cream per pass per event, while each event’s supply lasts.',
    'No pass? Trucks can also serve walk-ups until the event’s supply runs out.',
  ],
  sponsorTitle: 'Become a sponsor. Become part of the story.',
  sponsorBody:
    'Our 90-day sponsorship packages put your brand on sponsored giveaways, social media shout-outs, promotional videos, printed postcards and event branding.',
  truckTitle: 'Run an ice cream truck?',
  truckBody:
    'Independently owned trucks with a current health permit and insurance can apply to join giveaway events. You record each free ice cream from your phone; StreetServes handles registrations and the public dashboard.',
  closing: 'First, we give back. Then, we build momentum. Together, we aim to make history.',
} as const;

/**
 * One line on where the record attempt actually stands, from the admin-recorded status. "Approved"
 * can only be set in the admin screen together with the Guinness World Records reference, the
 * category and the window, so this line can only state what was recorded.
 */
export function recordAttemptLine(ra: RecordAttempt): string {
  switch (ra.status) {
    case 'application_submitted':
      return 'Status: an application has been submitted to Guinness World Records and is awaiting their decision. The attempt remains anticipated until they respond.';
    case 'approved':
      return `Status: Guinness World Records reference ${ra.gwrReference ?? '—'} — ${ra.categoryText ?? ''}. Qualifying sales are counted only inside the attempt window, and free ice creams never count toward it.`;
    case 'withdrawn':
      return 'Status: the record attempt application has been withdrawn. The free ice cream giveaways continue.';
    case 'anticipated':
    default:
      return 'Status: anticipated. The record category, the final date and the qualifying-sales rules are subject to Guinness World Records approval, which has not yet been given.';
  }
}
