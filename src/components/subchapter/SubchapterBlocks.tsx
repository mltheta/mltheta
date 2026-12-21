'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { ResponsiveTable } from '@/components/common/ResponsiveTable';

// ─── Section wrapper ──────────────────────────────────────────────────────────

interface SectionProps {
  id?: string;
  label?: string;
  className?: string;
  children: React.ReactNode;
}

function slugifySectionLabel(label: string): string {
  return label
    .toLowerCase()
    .replace(/['"`‘’“”]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function Section({ id, label, className, children }: SectionProps) {
  const computedId = id || (label ? `section-${slugifySectionLabel(label)}` : undefined);
  return (
    <section id={computedId} className={cn('mb-10 scroll-mt-20', className)}>
      {label && (
        <p className="text-xs font-bold uppercase tracking-widest text-brand-500 dark:text-[#7aa2ff] mb-3">
          {label}
        </p>
      )}
      {children}
    </section>
  );
}

// ─── Callout / Info box ────────────────────────────────────────────────────────

type CalloutKind = 'info' | 'tip' | 'warning' | 'formula';

const calloutStyles: Record<CalloutKind, string> = {
  info:    'bg-blue-50   dark:bg-blue-950/35   border-blue-300  dark:border-blue-800/60   text-blue-900   dark:text-blue-200',
  tip:     'bg-green-50  dark:bg-emerald-950/35 border-green-300 dark:border-emerald-800/60 text-green-900 dark:text-emerald-200',
  warning: 'bg-amber-50  dark:bg-amber-950/35  border-amber-300 dark:border-amber-800/60  text-amber-900  dark:text-amber-200',
  formula: 'bg-slate-50  dark:bg-[#131826]     border-slate-300 dark:border-[#242c42]     text-slate-900  dark:text-[#e8ebf4] font-mono',
};
const calloutIcons: Record<CalloutKind, string> = {
  info:    'ℹ️',
  tip:     '💡',
  warning: '⚠️',
  formula: '📐',
};

export function Callout({ kind = 'info', children }: { kind?: CalloutKind; children: React.ReactNode }) {
  return (
    <div className={cn('flex gap-3 rounded-xl border px-4 py-3 my-4 text-sm', calloutStyles[kind])}>
      <span className="text-base flex-shrink-0 mt-0.5">{calloutIcons[kind]}</span>
      <div>{children}</div>
    </div>
  );
}

// ─── Analogy block ─────────────────────────────────────────────────────────────

export function Analogy({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative pl-5 my-5">
      <div className="absolute left-0 top-0 bottom-0 w-1 rounded-full bg-brand-400 dark:bg-[#7aa2ff]" />
      <div className="text-stone-700 dark:text-[#b3bdd6] italic text-sm leading-relaxed [&>p]:mb-0 [&>p]:inline">
        {children}
      </div>
    </div>
  );
}

// ─── Formula display ───────────────────────────────────────────────────────────

export function Formula({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <div className="my-6 rounded-xl bg-[#fcfaf2]/90 dark:bg-[#10131d] border border-[#ded5bd] dark:border-[#1f2433] overflow-x-auto shadow-2xs">
      {label && (
        <div className="px-4 pt-3 pb-1 text-xs font-semibold text-stone-500 dark:text-[#8b93a8] uppercase tracking-wider border-b border-[#ded5bd] dark:border-[#1f2433]">
          {label}
        </div>
      )}
      <div className="px-3 sm:px-6 py-3.5 sm:py-4 text-center text-base sm:text-lg leading-relaxed dark:text-[#e8ebf4]">{children}</div>
    </div>
  );
}

// ─── Symbol table (formula explanation) ───────────────────────────────────────

export function SymbolTable({ rows }: { rows: { symbol: string; meaning: string }[] }) {
  return (
    <ResponsiveTable>
      <table className="w-full text-sm min-w-[380px]">
        <thead>
          <tr className="border-b border-[#ded5bd] dark:border-[#1f2433] bg-[#f8f4e6] dark:bg-[#141926]">
            <th className="text-left px-3.5 py-2.5 font-semibold text-stone-800 dark:text-[#e8ebf4] w-24 whitespace-nowrap">Symbol</th>
            <th className="text-left px-3.5 py-2.5 font-semibold text-stone-800 dark:text-[#e8ebf4]">Meaning</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ symbol, meaning }) => (
            <tr key={symbol} className="border-b border-[#eae2cc] dark:border-[#1a1f2e] last:border-b-0">
              <td className="px-3.5 py-2 font-mono text-brand-700 dark:text-[#7aa2ff] font-medium whitespace-nowrap">{symbol}</td>
              <td className="px-3.5 py-2 text-stone-700 dark:text-[#c9d1e6]">{meaning}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ResponsiveTable>
  );
}

// ─── Divider ───────────────────────────────────────────────────────────────────

export function Divider() {
  return <hr className="section-divider" />;
}
