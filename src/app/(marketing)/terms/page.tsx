/** `/terms` — Terms of Service. Text lives in `features/legal/legalContent.ts` (draft until counsel returns it). */
import type { Metadata } from 'next';
import { LegalDocumentPage } from '@/features/legal/LegalDocumentPage';
import { termsOfService } from '@/features/legal/legalContent';

export const metadata: Metadata = {
  title: termsOfService.title,
  description: termsOfService.summary,
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return <LegalDocumentPage doc={termsOfService} />;
}
