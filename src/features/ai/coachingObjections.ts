/**
 * The sales-coaching library (S-12, FR-9.3): a customer objection and a scripted response.
 *
 * Real, rule-based content served in production — it used to live in `lib/demo.ts` next to the
 * sample businesses, which kept the whole fixture file in the production bundle for one list.
 */
export const COACHING_OBJECTIONS = [
  { key: 'price', label: 'It’s too expensive', response: 'Acknowledge, then anchor to value: “I hear you — these are hand-poured and last 40+ hours. That’s about 12¢ an hour of cozy.” Offer the bundle for better per-unit value.' },
  { key: 'thinking', label: 'I’ll think about it', response: 'Lower the risk: “Totally — want me to hold one for 10 minutes while you look around? No pressure.” Scarcity + a soft close.' },
  { key: 'cash', label: 'I don’t have cash', response: 'Remove the barrier: “No worries — I take card, Apple Pay, and Google Pay right here.” Show the reader.' },
  { key: 'comparing', label: 'The one down the street is cheaper', response: 'Differentiate, don’t discount: “They’re great! Mine are [unique thing]. Want to smell the difference?” Engage the senses.' },
];
