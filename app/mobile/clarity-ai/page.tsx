import '@/app/mobile-concepts.css';
import type { Metadata } from 'next';
import { ConceptMobileLaunch } from '@/components/concept-mobile-launch';

export const metadata: Metadata = {
  title: 'Clarity AI — Mobile Concept',
  description: 'Proposed mobile research workspace adapting Clarity AI for comfortable reading and source-linked citation inspection.',
};

export default function Page() {
  return <ConceptMobileLaunch slug="clarity-ai" />;
}
