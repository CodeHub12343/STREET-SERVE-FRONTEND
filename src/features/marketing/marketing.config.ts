/**
 * Landing-page configuration (LANDING_PAGE_STRATEGY.md §8, LANDING_PAGE_COMPONENT_SPECIFICATION.md §5).
 * One module drives launch-state variants and section flags — no CMS pre-launch.
 * Honesty rule: flags hide sections rather than filling them with fabricated content.
 */

export type LaunchState = 'prelaunch' | 'live';

export const launchState: LaunchState =
  process.env.NEXT_PUBLIC_LAUNCH_STATE === 'live' ? 'live' : 'prelaunch';

/**
 * Set NEXT_PUBLIC_LAUNCH_STATE=live to flip the whole marketing surface from "pre-register" to
 * "sign up and use it". Every launch-dependent string and CTA destination reads this, so going
 * live is a one-variable change — nothing else on the page has to be edited on launch day.
 */
export const isLive = launchState === 'live';

export const marketingConfig = {
  launchState,
  isLive,
  /**
   * The pilot market (client decision C5, 22 Dec 2026): Silicon Valley, where the Great Ice Cream
   * Giveaway runs. It was Modesto, CA, which contradicted the campaign on the same page.
   */
  launchCity: 'Silicon Valley, CA',
  /**
   * The coverage claim shown to the public. It used to be the launch city spelled out in six
   * separate strings, so widening the footprint meant editing six lines and missing one — the
   * footer and the hero could disagree about where StreetServes actually operates. One value now.
   */
  /**
   * Was "all states Nationwide" — false: StreetServes operates in one pilot area. Widen this only
   * when vendors are actually live in the new area. A copy-rule test (src/test/copyClaims.test.ts)
   * forbids "Nationwide" anywhere in marketing copy so the claim cannot quietly come back.
   */
  coverage: 'Silicon Valley, CA',
  /**
   * Where every public contact route lands: the footer's Contact link, the partner/investor
   * enquiry CTAs, and the sponsorship page. Single value so a change of inbox is one edit, not a
   * hunt through the copy for `mailto:` strings.
   */
  contactEmail: 'jbowser727@gmail.com',
  /** The unified Sponsorships & Investors page — one destination for both audiences. */
  sponsorHref: '/sponsor',
  /** Real testimonials don't exist pre-launch — section stays off until they do (D4). */
  showTestimonials: false,
  /**
   * Waitlist tile: wired to GET /preregistrations/count (LP-4). The tile still only renders
   * when the endpoint answers with a count > 0 — never a fake or broken number. Once live there
   * is no waitlist to be on, so the tile retires rather than counting something meaningless.
   */
  showWaitlistCount: !isLive,
  /**
   * The dismiss key differs per state on purpose: someone who dismissed the pre-launch banner
   * has not seen the launch announcement, and reusing the key would hide the one that matters.
   */
  announcement: isLive
    ? {
        message: 'StreetServes is live in Silicon Valley, CA — open the map and see who’s out right now.',
        dismissKey: 'ss-banner-live-silicon-valley',
      }
    : {
        message: 'Launching first in Silicon Valley, CA — pre-register to be first in line.',
        dismissKey: 'ss-banner-launch-silicon-valley',
      },
  /** LP-5 replaces this with the on-page pre-registration wizard (?register=1). */
  primaryCtaHref: '#cta',
  finalCtaHref: '/welcome',
  demoHref: '/map',
  signInHref: '/sign-in',
  /** Where the primary CTA goes once live; pre-launch it opens the wizard instead of navigating. */
  signUpHref: '/sign-up',
  logoSrc: '/1000020693.png',
} as const;
