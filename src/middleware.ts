/**
 * Edge auth (AUTHENTICATION_IMPLEMENTATION.md §5.1). Coarse "is there a session?" only — app
 * roles come from our DB, not the token. Public matchers cover marketing, auth, health, PWA
 * assets, and public reads (business profile, map browse, gift redeem).
 *
 * When Clerk isn't configured the middleware is a pass-through so the shell is browsable in dev.
 */
import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server';
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server';

const isAuthConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

const isPublicRoute = createRouteMatcher([
  '/',
  '/pre-register',
  '/for-vendors',
  '/for-sellers',
  '/legal(.*)',
  // Site policies — a visitor must be able to read them BEFORE creating an account.
  '/terms',
  '/privacy',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/welcome',
  '/map(.*)', // map browse + list view (docblock: public reads; landing "Explore the live map" CTA)
  // The Sponsorships & Investors page. Its whole audience is people without an account, so gating
  // the rate card behind sign-in guaranteed nobody read it. Paying is guarded in the component,
  // and `POST /sponsors/purchase` is authenticated server-side regardless.
  '/sponsor(.*)', // includes `/sponsor/ice-cream-giveaway` (program-specific sponsor page)
  '/ice-cream-giveaway(.*)', // public campaign page + registrants' pass links
  '/future-entrepreneurs', // Phase 8A information page + adult interest list (no enrolment)
  '/impact/rides', // Phase 4 public ride-fund dashboard (ledger figures, no identities)
  '/help', // Phase 9 public help centre (FAQ + contact); disputes still need sign-in
  '/near/(.*)', // Phase 9 local landing pages (only where real listings reach the threshold)
  '/business/(.*)', // public profile + menu
  '/gift/(.*)', // redemption (guest)
  '/s/(.*)', // Phase 7 share short links: forwards to the API, which records the click
  '/api/health',
  /**
   * Franchise Phase 3: the invite accept page previews publicly (shows brand name + role)
   * before the user signs in. Acceptance itself calls an authenticated backend endpoint, so
   * the signed-out visitor sees a Sign-in CTA that redirects back to the accept page.
   */
  '/brand/accept/(.*)',
]);

const clerk = clerkMiddleware(async (auth, req) => {
  const { userId } = auth();

  // C-01 splash / auth-check redirect: signed-in users skip the marketing/welcome pages.
  if (userId && (req.nextUrl.pathname === '/' || req.nextUrl.pathname === '/welcome')) {
    return NextResponse.redirect(new URL('/map', req.url));
  }

  if (!isPublicRoute(req)) {
    await auth().protect();
  }
});

export default function middleware(req: NextRequest, event: NextFetchEvent) {
  if (!isAuthConfigured) return NextResponse.next();
  return clerk(req, event);
}

export const config = {
  matcher: [
    // Run on everything except Next internals and static files (unless referenced in search params).
    '/((?!_next|.*\\..*).*)',
    '/(api|trpc)(.*)',
  ],
};
