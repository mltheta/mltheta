'use client';

import { usePathname } from 'next/navigation';
import { useMobileNav } from '@/components/layout/MobileNavContext';

export function MainContent({ children }: { children: React.ReactNode }) {
  const isHome = usePathname() === '/';
  const { isDesktopCollapsed } = useMobileNav();

  const shiftForSidebar = !isHome && !isDesktopCollapsed;

  return (
    <main
      className={`flex-1 min-w-0 ml-0 overflow-x-hidden bg-[#f4eed9] transition-[margin] duration-300 ease-out ${
        shiftForSidebar ? 'md:ml-[var(--sidebar-width)]' : ''
      }`}
    >
      {children}
    </main>
  );
}
