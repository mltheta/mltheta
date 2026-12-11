'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { SIM_DEFS, SimCard } from '@/components/home/SimulateSection';
import {
  SIMULATIONS,
  SIM_SUBJECT_COLORS,
  type SimSubject,
  type SimulationId,
} from '@/lib/simulations';

const SUBJECT_FILTERS: ('All' | SimSubject)[] = ['All', 'Math', 'AI', 'CS', 'Physics'];

export function SimulateCatalog() {
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState<'All' | SimSubject>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SIM_DEFS.filter((def) => {
      const sim = SIMULATIONS[def.cid as SimulationId];
      if (subject !== 'All' && sim?.subject !== subject) return false;
      if (!q) return true;
      return (
        def.name.toLowerCase().includes(q) ||
        def.sub.toLowerCase().includes(q) ||
        (sim?.subject.toLowerCase().includes(q) ?? false)
      );
    });
  }, [query, subject]);

  return (
    <section className="py-14 sm:py-18">
      <div className="w-full max-w-[1180px] mx-auto px-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <Link
              href="/"
              className="text-xs font-medium text-[#8b93a8] hover:text-[#7aa2ff] transition-colors"
            >
              ← Back to home
            </Link>
            <h1 className="text-[clamp(28px,4.5vw,42px)] font-extrabold tracking-tight text-[#e8ebf4] mt-1">
              All Simulations
            </h1>
            <p className="text-sm text-[#8b93a8] mt-1 max-w-[600px]">
              Interactive 3D experiments across Math, AI, Computer Science, and Physics.
            </p>
          </div>

          <Link
            href="/learn"
            className="self-start sm:self-auto px-4 py-2 rounded-full text-xs font-semibold border border-[#1f2433] text-[#e8ebf4] hover:border-[#7aa2ff] transition-colors"
          >
            Browse all lessons →
          </Link>
        </div>

        {/* Search & Subject Filters */}
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between mb-7 bg-[#10131d] border border-[#1f2433] rounded-2xl p-3.5">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#8b93a8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search simulations (e.g. gradient, orbits, sorting)..."
              className="w-full bg-[#0b0e17] text-[#e8ebf4] text-sm pl-9 pr-8 py-2 rounded-xl border border-[#1f2433] focus:outline-none focus:border-[#7aa2ff] placeholder:text-[#5c6480]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8b93a8] hover:text-[#e8ebf4]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {SUBJECT_FILTERS.map((f) => {
              const active = subject === f;
              const color = f === 'All' ? '#7aa2ff' : SIM_SUBJECT_COLORS[f];
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setSubject(f)}
                  style={{
                    borderColor: active ? color : '#1f2433',
                    backgroundColor: active ? color : 'transparent',
                    color: active ? '#0a0c13' : '#e8ebf4',
                  }}
                  className="px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer"
                >
                  {f}
                </button>
              );
            })}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-[#10131d] border border-[#1f2433] rounded-2xl p-10 text-center">
            <p className="text-sm text-[#e8ebf4] font-semibold">
              No simulations matched your filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSubject('All');
              }}
              className="mt-3 px-4 py-1.5 rounded-full text-xs font-semibold bg-[#7aa2ff] text-[#0a0c13] cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filtered.map((def) => (
              <SimCard key={def.cid} def={def} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
