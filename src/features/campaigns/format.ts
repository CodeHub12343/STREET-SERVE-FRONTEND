/**
 * Campaign display helpers. Event times are shown in Pacific time with the zone named, because the
 * campaign runs in Silicon Valley and a visitor reading from elsewhere must not see a shifted time.
 */
import type { CampaignEventKind, CampaignEventStatus } from './campaigns.api';

const TZ = 'America/Los_Angeles';

export function formatEventWindow(startsAt: string, endsAt: string): string {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const day = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: TZ,
  }).format(start);
  const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ });
  return `${day}, ${time.format(start)} – ${time.format(end)} PT`;
}

export const EVENT_KIND_LABEL: Record<CampaignEventKind, string> = {
  test_day: 'Test Day',
  giveaway: 'Giveaway',
  sponsored_giveaway: 'Sponsored giveaway',
  record_attempt: 'Record attempt',
};

export const EVENT_STATUS_LABEL: Record<CampaignEventStatus, string> = {
  scheduled: 'Scheduled',
  live: 'Happening now',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

/** "1,234" — every dashboard figure is a whole count. */
export function count(n: number): string {
  return n.toLocaleString('en-US');
}
