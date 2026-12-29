import '@/app/mobile-concepts.css';
import type { Metadata } from 'next';
import { MobileAdaptationView } from '@/components/mobile-adaptation-view';

export const metadata: Metadata = {
  title: 'Muse — Mobile Concept',
  description: 'Proposed mobile creative studio adapting Muse into warm gallery discovery and touch-first moodboarding.',
};

export default function Page() {
  return <MobileAdaptationView slug="muse" />;
}
