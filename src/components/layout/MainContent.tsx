'use client';

import { usePathname } from 'next/navigation';

export function MainContent({ children }: { children: React.ReactNode }) {
  const isHome = usePathname() === '/';

  return (
    <main
      className={`flex-1 min-w-0 ml-0 overflow-x-hidden bg-[#f4eed9] ${
        isHome ? '' : 'md:ml-[var(--sidebar-width)]'
      }`}
    >
      {children}
    </main>
  );
}
