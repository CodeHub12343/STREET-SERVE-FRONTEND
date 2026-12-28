/**
 * Landing-page copy for the redesign. Shared strings (CTAs, FAQ, footer, legal lines) stay in
 * `../content.ts`; this file holds what only the landing page says.
 *
 * Rules that apply to every line here: real numbers only; drawn scenes and worked sums are labelled
 * as such; discounts and rewards belong to the business that offers them, so nothing promises one;
 * rideshare opens city by city and the youth program is proposed, and both say so.
 */
import type { IconName } from '@/components/primitives/Icon';
import type { ScreenKey } from './Screens';

export const story = {
  title: 'Watch a wave-down happen.',
  note: 'Simulated preview. The truck, the customer and the prices are made up.',
  beats: [
    {
      title: 'A truck goes live',
      body: 'One tap and it’s on the map, moving down the street in real time.',
    },
    {
      title: 'You wave',
      body: 'The driver accepts, turns toward your corner, and the arrival time starts counting.',
    },
    {
      title: 'A line forms',
      body: 'Vendors can reward the first people in line. This one gives 15%, 10%, then 5%.',
    },
    {
      title: 'Pay and go',
      body: 'Price, discount and tip on one receipt, split the moment the sale settles.',
    },
  ],
} as const;

export const deck: {
  title: string;
  sub: string;
  hint: string;
  cards: { key: ScreenKey; title: string; body: string; who: string; isNew?: boolean }[];
  also: string[];
  note: string;
} = {
  title: 'Built for the street.',
  sub: 'Eight ways to use it, whichever side of the counter you’re on.',
  hint: 'Drag a card to turn it. Tap to replay.',
  cards: [
    {
      key: 'share',
      title: 'Earn by sharing',
      body: 'Share a local business. When someone new joins through your link and shows up for it, the business pays you.',
      who: 'Adults 18+',
      isNew: true,
    },
    {
      key: 'wave',
      title: 'Wave down',
      body: 'See a truck on the move? Wave from your phone. They come to you or drop a stop.',
      who: 'Customers',
    },
    {
      key: 'consignment',
      title: 'Sell on consignment',
      body: 'Pick up local products, sell them, split the money. Return what doesn’t sell for $0.',
      who: 'Sellers',
    },
    {
      key: 'franchise',
      title: 'Franchise Mode',
      body: 'Running more than one truck? Put them under one brand and invite the people who drive them.',
      who: 'Vendors',
      isNew: true,
    },
    {
      key: 'postcard',
      title: 'Postcards by mail',
      body: 'Pick the streets around you. We print real postcards and mail them.',
      who: 'Vendors',
    },
    {
      key: 'line',
      title: 'Line-up discounts',
      body: 'Vendors can give the first people in line a better price. They set the steps.',
      who: 'Customers and vendors',
    },
    {
      key: 'assistant',
      title: 'Smart seller assistant',
      body: 'Suggestions on what to sell and where. It gets sharper as more people sell.',
      who: 'Sellers',
    },
    {
      key: 'gift',
      title: 'Gift it, or spot a friend',
      body: 'Buy something for a friend to pick up, or cover them now and settle later.',
      who: 'Customers',
    },
  ],
  also: ['Block parties', 'Bookings', 'Flash sales', 'Tips', 'Loyalty', 'Rent-to-own'],
  note: 'Screens show example data.',
};

export const rides = {
  isNew: 'New',
  title: 'One ride pays for the next.',
  body: 'Independent taxi drivers set their own fares. The 7% connection fee on each one goes to the city’s ride fund, which covers rides for people who need them.',
  sheets: {
    ride: 'Your ride',
    fund: 'City ride fund',
    next: 'Next rider',
    nextValue: 'Ride credit',
  },
  slider: 'Fare',
  driver: 'Driver keeps',
  fund: 'Ride fund gets',
  processing: 'Card processing',
  note: 'Worked example, assuming a card fee of 2.9% + 30¢ paid by the driver. Rides open city by city after legal review.',
  ctas: {
    impact: { label: 'See the ride fund', href: '/impact/rides' },
    drive: { label: 'Drive with us', href: '/operator' },
  },
} as const;

/** The rule the backend enforces (`ride_connection`, 700 bps) and the example's processing rate. */
export function rideSplit(fareDollars: number) {
  const fare = Math.round(fareDollars * 100);
  const fund = Math.round(fare * 0.07);
  const processing = Math.round(fare * 0.029) + 30;
  return { fare, fund, processing, driver: fare - fund - processing };
}

export const good = {
  title: 'See good, do good.',
  cards: [
    {
      key: 'pif',
      title: 'Buy one for the next person.',
      body: 'Pay for a coffee or a plate at a participating truck. It waits on their menu until someone who needs it picks it up. If nobody claims it, you’re refunded.',
      link: { label: 'Find a truck on the map', href: '/map' },
    },
    {
      key: 'icecream',
      title: 'The Great Ice Cream Giveaway.',
      body: 'Free ice cream events across Silicon Valley, on the way to an anticipated Guinness World Records attempt in June 2027, subject to Guinness World Records approval.',
      link: { label: 'Register for free ice cream', href: '/ice-cream-giveaway' },
      second: { label: 'Sponsor it', href: '/sponsor/ice-cream-giveaway' },
    },
    {
      key: 'youth',
      title: 'First business, with a parent beside them.',
      body: 'Future Entrepreneurs is a proposed program for young people to fundraise by selling, supervised by a parent or guardian. It isn’t open yet, and it needs legal review first.',
      link: { label: 'Read the proposal', href: '/future-entrepreneurs' },
    },
  ],
} as const;

export const receipt = {
  title: 'You see the split before you say yes.',
  body: 'Card payments run through Stripe. The platform works out each share and shows it to you up front.',
  points: [
    {
      icon: 'badge-check' as IconName,
      title: 'ID checks',
      body: 'Bronze to Gold. More trust unlocks more access.',
    },
    {
      icon: 'scale' as IconName,
      title: 'Disputes',
      body: 'Evidence, deadlines and a person who decides.',
    },
  ],
} as const;

export const sponsors = {
  title: 'Put your brand on the map.',
  body: 'Annual packages with a logo, a profile page, shout-outs, videos and mailed postcards. Tap a step to compare.',
  unavailable:
    'Package details aren’t loading right now. Send us an inquiry and we’ll reply with them.',
  cta: 'See everything included',
} as const;
