import '@/app/mobile-concepts.css';
import type { Metadata } from 'next';
import { MobileAdaptationView } from '@/components/mobile-adaptation-view';

export const metadata: Metadata = {
  title: 'Clarity AI — Mobile Concept',
  description: 'Proposed mobile research workspace adapting Clarity AI for comfortable reading and source-linked citation inspection.',
};

export default function Page() {
  return <MobileAdaptationView slug="clarity-ai" />;
}
