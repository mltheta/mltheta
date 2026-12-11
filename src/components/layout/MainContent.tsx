'use client';

import { usePathname } from 'next/navigation';
import { useMobileNav } from '@/components/layout/MobileNavContext';

export function isFullBleedRoute(pathname: string) {
  return (
    pathname === '/' ||
    pathname.startsWith('/plan') ||
    pathname.startsWith('/simulate') ||
    pathname.startsWith('/embed')
  );
}

export function MainContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const fullBleed = isFullBleedRoute(pathname);
  const { isDesktopCollapsed } = useMobileNav();

  const shiftForSidebar = !fullBleed && !isDesktopCollapsed;

  return (
    <main
      className={`flex-1 min-w-0 ml-0 overflow-x-hidden transition-[margin] duration-300 ease-out ${
        shiftForSidebar ? 'md:ml-[var(--sidebar-width)]' : ''
      } bg-[#f4eed9] text-stone-900 dark:bg-[#0a0c13] dark:text-[#e8ebf4]`}
    >
      {children}
    </main>
  );
}
