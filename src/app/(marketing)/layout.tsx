/**
 * Marketing shell (SSR, public) — the SEO surface (NEXTJS_ARCHITECTURE.md §2.1). The
 * MarketingShell owns chrome (skip link, banner, sticky nav, footer) and the landmark structure
 * (LANDING_PAGE_ACCESSIBILITY.md §2).
 */
import type { ReactNode } from 'react';
import { MarketingShell } from '@/features/marketing/components/MarketingShell';
import { MotionRoot } from '@/features/marketing/motion/MotionRoot';
import { ThemeRouteDefault } from '@/lib/theme/ThemeRouteDefault';

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    // Public pages open light unless the visitor has chosen otherwise (master spec §4.1).
    <ThemeRouteDefault mode="light">
      <MotionRoot>
        <MarketingShell>{children}</MarketingShell>
      </MotionRoot>
    </ThemeRouteDefault>
  );
}
