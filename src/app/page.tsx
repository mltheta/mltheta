import { HeroSection } from '@/components/home/HeroSection';
import { TryItSection } from '@/components/home/TryItSection';
import { PlanSection } from '@/components/home/PlanSection';
import { SimulateSection } from '@/components/home/SimulateSection';
import { LearnSection } from '@/components/home/LearnSection';
import { CommunityAndFooter } from '@/components/home/CommunityAndFooter';

export default function HomePage() {
  return (
    <div className="bg-[#0a0c13] text-[#e8ebf4]">
      <HeroSection />
      <TryItSection />
      <PlanSection />
      <SimulateSection />
      <LearnSection />
      <CommunityAndFooter />
    </div>
  );
}
