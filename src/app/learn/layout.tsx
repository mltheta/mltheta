import React from 'react';

export default function LearnLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[calc(100vh-var(--header-height))] bg-[#f4eed9] dark:bg-[#0a0c13] reading-theme text-[#26231f] dark:text-[#e8ebf4] transition-colors">
      {children}
    </div>
  );
}
