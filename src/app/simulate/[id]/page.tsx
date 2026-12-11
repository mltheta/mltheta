import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SIMULATION_IDS, SIMULATIONS, type SimulationId } from '@/lib/simulations';
import { SimulationSandbox } from '@/components/simulate/SimulationSandbox';

export function generateStaticParams() {
  return SIMULATION_IDS.map((id) => ({ id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!(id in SIMULATIONS)) return {};
  const sim = SIMULATIONS[id as SimulationId];
  return {
    title: `${sim.name} — 3D Simulation — MLTheta`,
    description: sim.description,
  };
}

export default async function SimulationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!(id in SIMULATIONS)) return notFound();

  return (
    <div className="bg-[#f4eed9] text-stone-900 dark:bg-[#0a0c13] dark:text-[#e8ebf4] min-h-[calc(100vh-var(--header-height))]">
      <SimulationSandbox key={id} simId={id as SimulationId} />
    </div>
  );
}
