/**
 * `/future-entrepreneurs` — Phase 8A. Information about the PROPOSED youth program, an illustrative
 * calculator, and adult interest lists. No enrolment of any kind until legal sign-off (spec §11.1).
 */
import type { Metadata } from 'next';
import { FutureEntrepreneursPage } from '@/features/youth/components/FutureEntrepreneursPage';

export const metadata: Metadata = {
  title: 'Future Entrepreneurs (proposed program)',
  alternates: { canonical: '/future-entrepreneurs' },
  description:
    'A proposed way for young people to raise money selling approved merchandise, with a parent or guardian in charge. Not yet open: join the interest list.',
};

export default function FutureEntrepreneursRoute() {
  return <FutureEntrepreneursPage />;
}
