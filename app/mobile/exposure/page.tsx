import '@/app/mobile-concepts.css';
import type { Metadata } from 'next';
import { MobileAdaptationView } from '@/components/mobile-adaptation-view';

export const metadata: Metadata = {
  title: 'Exposure — Mobile Concept',
  description: 'Proposed mobile photography culling, proofing, and export concept adapting Exposure for touch review.',
};

export default function Page() {
  return <MobileAdaptationView slug="exposure" />;
}
