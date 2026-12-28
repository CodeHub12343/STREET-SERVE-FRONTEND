/**
 * The notification categories a user can mute (Flow 12). Real configuration, used by the
 * preferences screen in production — moved out of `lib/demo.ts`, where it kept the fixture file in
 * the production bundle.
 */
export type NotificationCategoryKey =
  'wave' | 'order' | 'payout' | 'dispute' | 'verification' | 'message' | 'ride' | 'system';

export interface NotificationCategory {
  key: NotificationCategoryKey;
  label: string;
  /** Safety-critical categories are un-mutable (Flow 12). */
  locked: boolean;
}

export const NOTIFICATION_CATEGORIES: NotificationCategory[] = [
  { key: 'wave', label: 'Wave-downs & queue', locked: false },
  { key: 'order', label: 'Orders & bookings', locked: false },
  { key: 'message', label: 'Messages', locked: false },
  /** Phase 3 rideshare: driver accepted, arrived, trip done. Mutable — the ride screen shows it live. */
  { key: 'ride', label: 'Rides', locked: false },
  { key: 'payout', label: 'Payouts', locked: true },
  { key: 'dispute', label: 'Disputes', locked: true },
  { key: 'verification', label: 'Verification', locked: true },
];
