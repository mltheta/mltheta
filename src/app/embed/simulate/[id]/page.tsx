import { notFound } from 'next/navigation';
import { SIMULATION_IDS, SIMULATIONS, type SimulationId } from '@/lib/simulations';
import { SimulationSandbox } from '@/components/simulate/SimulationSandbox';

export function generateStaticParams() {
  return SIMULATION_IDS.map((id) => ({ id }));
}

export default async function EmbedSimulationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!(id in SIMULATIONS)) return notFound();

  return <SimulationSandbox simId={id as SimulationId} embed />;
}
