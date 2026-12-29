import '@/app/mobile-concepts.css';
import type { Metadata } from 'next';
import { MobileAdaptationView } from '@/components/mobile-adaptation-view';

export const metadata: Metadata = {
  title: 'TransitFlow — Mobile Concept',
  description: 'Proposed mobile trip planner adapting TransitFlow with bottom-sheet routing and scheduled-only Blacksburg maps.',
};

export default function Page() {
  return <MobileAdaptationView slug="transitflow" />;
}
