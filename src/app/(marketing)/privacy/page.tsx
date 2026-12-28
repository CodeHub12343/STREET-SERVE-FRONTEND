/** `/privacy` — Privacy Policy. Text lives in `features/legal/legalContent.ts` (draft until counsel returns it). */
import type { Metadata } from 'next';
import { LegalDocumentPage } from '@/features/legal/LegalDocumentPage';
import { privacyPolicy } from '@/features/legal/legalContent';

export const metadata: Metadata = {
  title: privacyPolicy.title,
  description: privacyPolicy.summary,
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return <LegalDocumentPage doc={privacyPolicy} />;
}
