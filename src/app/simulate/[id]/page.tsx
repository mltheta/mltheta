import { notFound } from 'next/navigation';
import { SIMULATION_IDS, SIMULATIONS, type SimulationId } from '@/lib/simulations';
import { SimulationSandbox } from '@/components/simulate/SimulationSandbox';
import { CommunityAndFooter } from '@/components/home/CommunityAndFooter';

export function generateStaticParams() {
  return SIMULATION_IDS.map((id) => ({ id }));
}

export default async function SimulationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!(id in SIMULATIONS)) return notFound();

  return (
    <div className="bg-[#0a0c13] text-[#e8ebf4] min-h-[calc(100vh-var(--header-height))]">
      <SimulationSandbox simId={id as SimulationId} />
      <CommunityAndFooter />
    </div>
  );
}
