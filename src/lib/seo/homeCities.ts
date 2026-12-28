/**
 * Phase 9 — the closed list of home cities a business may name (mirror of the backend's
 * `HOME_CITIES`, which is the authority: the API refuses any slug not on its list). Kept as a
 * mirror rather than fetched because the settings form needs it offline-first, and a test pins the
 * two lists together.
 */
export const HOME_CITIES = [
  { slug: 'san-jose', name: 'San José' },
  { slug: 'santa-clara', name: 'Santa Clara' },
  { slug: 'sunnyvale', name: 'Sunnyvale' },
  { slug: 'mountain-view', name: 'Mountain View' },
  { slug: 'palo-alto', name: 'Palo Alto' },
  { slug: 'cupertino', name: 'Cupertino' },
  { slug: 'milpitas', name: 'Milpitas' },
  { slug: 'campbell', name: 'Campbell' },
  { slug: 'los-gatos', name: 'Los Gatos' },
  { slug: 'saratoga', name: 'Saratoga' },
  { slug: 'los-altos', name: 'Los Altos' },
  { slug: 'menlo-park', name: 'Menlo Park' },
  { slug: 'morgan-hill', name: 'Morgan Hill' },
  { slug: 'gilroy', name: 'Gilroy' },
] as const;

export type HomeCitySlug = (typeof HOME_CITIES)[number]['slug'];

export function homeCityName(slug: string | null | undefined): string | null {
  return HOME_CITIES.find((c) => c.slug === slug)?.name ?? null;
}
