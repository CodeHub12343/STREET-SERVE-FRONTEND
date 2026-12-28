/**
 * Help centre FAQ (C-38). Phase 9 copy refresh: every answer was checked against the backend rule
 * it describes, and the source is named beside it so the next change to that rule can find this
 * text. The previous version said Silver payouts were "next-day" (they are held 2 days) and that
 * every line has a discount (it is each vendor's choice).
 *
 * The visible accordion and the FAQPage structured data both render from this list, so a search
 * result can never quote an answer the page does not show.
 */
export interface FaqItem {
  q: string;
  a: string;
}

export const HELP_FAQ: FaqItem[] = [
  {
    // backend orders/discounts.ts — queuePositionDiscount; vendor-configured, optional (Phase 1).
    q: 'How does the line-up discount work?',
    a: 'Some businesses reward people who join their line early. If a business offers it, the discount for your place in line is shown before you join and applies at checkout with no code. Not every business offers one.',
  },
  {
    // backend queue.service.ts — waveFeeDisclosure: fees are shown first and charged when you pay.
    q: 'Does it cost anything to wave down a business?',
    a: 'Sending a wave is free. If the business charges to come to you, or there is a request fee, you see each amount before you send, and it is only charged when you pay for your order.',
  },
  {
    // backend orders.service.ts — cancel(): pre-fulfilment cancellations refund in full (R13).
    q: 'What if a business cancels my order?',
    a: 'If an order is cancelled before it is ready, you get everything back, including the service fee. The reason appears in your order tracker.',
  },
  {
    // backend constants.ts — PAYOUT_DELAY_DAYS_BY_TIER: tier0 7, bronze 3, silver 2, gold 0.
    q: 'When do sellers get paid?',
    a: 'It depends on how far you have verified your identity. Unverified accounts are held 7 days, Bronze 3 days, Silver 2 days and Gold is paid out without a hold. Your balance screen shows anything held and why.',
  },
  {
    q: 'How do I report a problem with an order?',
    a: 'Sign in and choose Open a dispute below. Tell us what happened and add any photos; the case stays attached to your order until it is resolved.',
  },
];
