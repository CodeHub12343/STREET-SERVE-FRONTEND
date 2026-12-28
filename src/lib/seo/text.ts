/** Meta-description length budget (§15: ≤ 155 characters). */
export const DESCRIPTION_MAX = 155;
/** Title budget including the " · StreetServes" template suffix (§15: ≤ 60). */
export const TITLE_MAX = 60;
export const TITLE_SUFFIX = ' · StreetServes';

/**
 * Shortens text to a meta-description: whitespace collapsed, cut at a word boundary, with an
 * ellipsis only when something was actually cut. Vendor-written descriptions run to 2,000
 * characters, and search engines truncate mid-word if we don't.
 */
export function toDescription(text: string, max: number = DESCRIPTION_MAX): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const atWord = cut.lastIndexOf(' ');
  return `${(atWord > max * 0.6 ? cut.slice(0, atWord) : cut).replace(/[\s,.;:–—-]+$/, '')}…`;
}

/** A page title that fits the 60-character budget once the template suffix is added. */
export function toTitle(text: string): string {
  return toDescription(text, TITLE_MAX - TITLE_SUFFIX.length);
}
