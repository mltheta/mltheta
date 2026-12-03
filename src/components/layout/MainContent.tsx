'use client';

import { usePathname } from 'next/navigation';

export function isFullBleedRoute(pathname: string) {
  return pathname === '/' || pathname === '/plan' || pathname === '/simulate';
}

export function MainContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const fullBleed = isFullBleedRoute(pathname);

  return (
    <main
      className={`flex-1 min-w-0 ml-0 overflow-x-hidden ${
        fullBleed ? 'bg-[#0a0c13] text-[#e8ebf4]' : 'md:ml-[var(--sidebar-width)] bg-[#f4eed9]'
      }`}
    >
      {children}
    </main>
  );
}
