'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { Sidebar } from '@/components/layout/Sidebar';
import { MainContent } from '@/components/layout/MainContent';

/**
 * Wraps the application with SiteHeader and Sidebar on standard routes,
 * while rendering a chrome-free viewport on /embed/* routes for iframe embedding.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isEmbed = pathname.startsWith('/embed');

  if (isEmbed) {
    return <main className="flex-1 min-w-0 overflow-x-hidden">{children}</main>;
  }

  return (
    <>
      <SiteHeader />
      <div className="flex flex-1 pt-[var(--header-height)]">
        <Sidebar />
        <MainContent>{children}</MainContent>
      </div>
    </>
  );
}
