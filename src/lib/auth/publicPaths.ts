/**
 * Customer paths a signed-out visitor may open (the customer layout's client-side guard).
 *
 * Before Phase 9 only `/map` was exempt, so a business profile — public in the middleware and now
 * listed in the sitemap — bounced every signed-out visitor and crawler to `/sign-in`. The profile
 * and its reviews are reads; the order, book, wave, gift and Spot Me steps stay behind sign-in.
 */
export function isPublicCustomerPath(pathname: string): boolean {
  return pathname.startsWith('/map') || /^\/business\/[^/]+(\/reviews)?\/?$/.test(pathname);
}
