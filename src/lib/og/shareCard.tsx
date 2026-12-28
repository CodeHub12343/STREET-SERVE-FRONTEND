/**
 * Share-card renderer (MASTER spec §4.5, image pipeline).
 *
 * Link previews used the 1024×1024 square logo, which every social network crops badly. These are
 * proper 1200×630 cards, drawn from code at build time. They show no photos of people, vehicles or
 * events on purpose: there are no licensed Test Day photos yet, and a stock photo of someone else's
 * truck would be exactly the kind of false impression Phase 1 removed. When real, released photos
 * exist they can be passed as `photoSrc`.
 *
 * Used by the `opengraph-image.tsx` route files; kept here so every card shares one layout.
 */
import { ImageResponse } from 'next/og';

export const SHARE_CARD_SIZE = { width: 1200, height: 630 } as const;
export const SHARE_CARD_TYPE = 'image/png';

export interface ShareCardInput {
  eyebrow: string;
  title: string;
  subtitle: string;
  /** Small print, e.g. "Anticipated — subject to approval". Keeps a caveat attached to the claim. */
  footnote?: string;
  accent?: 'orange' | 'pink';
}

// Brand colours, inlined because ImageResponse cannot read the styled-components theme.
const NAVY = '#111827';
const NAVY_2 = '#1E2A44';
const ACCENT = { orange: '#FF6A2B', pink: '#EC4899' } as const;

export function renderShareCard({
  eyebrow,
  title,
  subtitle,
  footnote,
  accent = 'orange',
}: ShareCardInput) {
  const a = ACCENT[accent];
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px 72px',
        background: `linear-gradient(135deg, ${NAVY_2} 0%, ${NAVY} 70%)`,
        color: '#F8FAFC',
        fontFamily: 'sans-serif',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            background: a,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 34,
            fontWeight: 800,
            color: '#fff',
          }}
        >
          S
        </div>
        <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: -0.5 }}>StreetServes</div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div
          style={{
            fontSize: 24,
            fontWeight: 700,
            color: a,
            textTransform: 'uppercase',
            letterSpacing: 3,
          }}
        >
          {eyebrow}
        </div>
        <div
          style={{
            fontSize: 68,
            fontWeight: 800,
            lineHeight: 1.05,
            letterSpacing: -1.5,
            maxWidth: 1000,
          }}
        >
          {title}
        </div>
        <div style={{ fontSize: 30, color: '#CBD5E1', lineHeight: 1.35, maxWidth: 980 }}>
          {subtitle}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          fontSize: 22,
          color: '#94A3B8',
        }}
      >
        <div>{footnote ?? ''}</div>
        <div style={{ color: '#E2E8F0', fontWeight: 700 }}>streetserves.com</div>
      </div>
    </div>,
    SHARE_CARD_SIZE,
  );
}
