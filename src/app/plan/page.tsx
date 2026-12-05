import type { Metadata } from 'next';
import { PlanSection } from '@/components/home/PlanSection';
import { CommunityAndFooter } from '@/components/home/CommunityAndFooter';

export const metadata: Metadata = {
  title: 'Study Planner — MLTheta',
  description:
    'Pick machine learning and math topics, automatically schedule prerequisites, and export a calendar (.ics) study plan.',
};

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
