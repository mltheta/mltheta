import type { Metadata } from 'next';
import { SimulateSection } from '@/components/home/SimulateSection';
import { CommunityAndFooter } from '@/components/home/CommunityAndFooter';

export const metadata: Metadata = {
  title: '3D Simulations — MLTheta',
  description:
    'Experiment with interactive 3D simulations for gradient descent, orbits, sorting algorithms, and wave interference.',
};

export default function SimulatePage() {
  return (
    <div className="bg-[#0a0c13] text-[#e8ebf4] min-h-[calc(100vh-var(--header-height))]">
      <div className="pt-6">
        <SimulateSection />
      </div>
      <CommunityAndFooter />
    </div>
  );
}
