import { PlanSection } from '@/components/home/PlanSection';
import { CommunityAndFooter } from '@/components/home/CommunityAndFooter';

export default function PlanPage() {
  return (
    <div className="bg-[#0a0c13] text-[#e8ebf4] min-h-[calc(100vh-var(--header-height))]">
      <div className="pt-6">
        <PlanSection />
      </div>
      <CommunityAndFooter />
    </div>
  );
}
