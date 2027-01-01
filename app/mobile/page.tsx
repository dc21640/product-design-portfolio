import '@/app/mobile-concepts.css';
import type { Metadata } from 'next';
import { MobileLineupView } from '@/components/mobile-lineup-view';

export const metadata: Metadata = {
  title: 'Mobile Product Concepts',
  description:
    'ROLL — an original private photo-sharing mobile concept — plus native mobile adaptations for Clarity AI, TransitFlow, Muse, and Exposure.',
};

export default function MobileConceptsPage() {
  return <MobileLineupView />;
}
