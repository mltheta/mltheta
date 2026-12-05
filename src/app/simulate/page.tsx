import { SimulateCatalog } from '@/components/simulate/SimulateCatalog';
import { CommunityAndFooter } from '@/components/home/CommunityAndFooter';

export default function SimulatePage() {
  return (
    <div className="bg-[#0a0c13] text-[#e8ebf4] min-h-[calc(100vh-var(--header-height))]">
      <SimulateCatalog />
      <CommunityAndFooter />
    </div>
  );
}
