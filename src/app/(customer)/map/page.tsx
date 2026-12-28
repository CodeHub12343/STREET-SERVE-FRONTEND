import { Suspense } from 'react';
import type { Metadata } from 'next';
import { MapHome } from '@/features/livemap';
import { MapTutorial } from '@/features/identity/components/MapTutorial';
import { marketingConfig } from '@/features/marketing/marketing.config';

export const metadata: Metadata = {
  title: 'Live map',
  description: `Find food trucks, ice cream trucks, carts and mobile pros near you on the StreetServes live map — piloting in ${marketingConfig.coverage}.`,
  alternates: { canonical: '/map' },
};

export default function MapPage() {
  return (
    <>
      <MapHome />
      {/* C-09 first-run tutorial overlay (shows when opened with ?tour=1). */}
      <Suspense fallback={null}>
        <MapTutorial />
      </Suspense>
    </>
  );
}
