import '@/app/mobile-concepts.css';
import type { Metadata } from 'next';
import { RollConceptView } from '@/components/mobile-showcase-views';

export const metadata: Metadata = {
  title: 'ROLL — Mobile Product Concept',
  description:
    'Every perspective. One shared memory. An independent mobile product concept for private collaborative photo albums.',
};

export default function RollConceptPage() {
  return <RollConceptView />;
}
