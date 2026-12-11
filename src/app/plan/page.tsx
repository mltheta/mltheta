import type { Metadata } from 'next';
import { StudyPlannerWorkspace } from '@/components/plan/StudyPlannerWorkspace';
import { CommunityAndFooter } from '@/components/home/CommunityAndFooter';

export const metadata: Metadata = {
  title: 'Study Planner — MLTheta',
  description:
    'Search across 100+ machine learning and math topics, automatically schedule prerequisites, track completion, and export a calendar (.ics) study plan.',
};

export default function PlanPage() {
  return (
    <div className="bg-[#f4eed9] text-stone-900 dark:bg-[#0a0c13] dark:text-[#e8ebf4] min-h-[calc(100vh-var(--header-height))]">
      <StudyPlannerWorkspace />
      <CommunityAndFooter />
    </div>
  );
}
