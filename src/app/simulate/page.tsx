import type { Metadata } from 'next';
import { SimulateCatalog } from '@/components/simulate/SimulateCatalog';

export const metadata: Metadata = {
  title: '3D Simulation Lab — MLTheta',
  description:
    'Experiment with interactive 3D simulations for gradient descent, orbits, sorting algorithms, and wave interference.',
};

export default function SimulatePage() {
  return (
    <div className="bg-[#f4eed9] text-stone-900 dark:bg-[#0a0c13] dark:text-[#e8ebf4] min-h-[calc(100vh-var(--header-height))]">
      <SimulateCatalog />
    </div>
  );
}
