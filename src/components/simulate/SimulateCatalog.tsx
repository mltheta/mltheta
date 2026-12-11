'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Pause, Play, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { SIM_DEFS, SimCanvas, type SimDef } from '@/components/home/SimulateSection';
import { getConceptById } from '@/lib/concepts';
import {
  SIMULATIONS,
  SIM_SUBJECT_COLORS,
  type SimSubject,
  type SimulationId,
} from '@/lib/simulations';

const SUBJECT_FILTERS: ('All' | SimSubject)[] = ['All', 'AI', 'CS', 'Physics'];

function SimLabCard({ def }: { def: SimDef }) {
  const sim = SIMULATIONS[def.cid as SimulationId];
  const concept = getConceptById(def.cid);
  const subjectColor = sim ? SIM_SUBJECT_COLORS[sim.subject] : '#7aa2ff';

  const resetRef = useRef<(() => void) | null>(null);
  const [running, setRunning] = useState(true);
  const [finished, setFinished] = useState(false);

  const handleToggle = () => {
    if (finished) {
      resetRef.current?.();
      setFinished(false);
      setRunning(true);
      return;
    }
    setRunning((prev) => !prev);
  };

  const handleReset = () => {
    resetRef.current?.();
    setFinished(false);
    setRunning(true);
  };

  return (
    <article className="bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl overflow-hidden shadow-2xs hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-all flex flex-col">
      {/* Live 3D Stage */}
      <div className="relative bg-[#0b0e17] border-b border-[#dbd1b5]/60 dark:border-[#1f2433]">
        <SimCanvas
          def={def}
          running={running}
          resetRef={resetRef}
          onFinish={() => {
            setRunning(false);
            setFinished(true);
          }}
          className="w-full h-[220px] sm:h-[245px] block bg-[#0b0e17] touch-none"
        />

        {/* Subject Pill */}
        {sim && (
          <span
            className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#0a0c13]/85 border backdrop-blur-xs"
            style={{ borderColor: `${subjectColor}66`, color: subjectColor }}
          >
            <i className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: subjectColor }} />
            <span>{sim.subject}</span>
          </span>
        )}

        {/* Live Status Pill */}
        <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#0a0c13]/85 border border-[#1f2433] text-[#c9d1e6] backdrop-blur-xs">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              finished
                ? 'bg-emerald-400'
                : running
                ? 'bg-sky-400 animate-pulse'
                : 'bg-amber-400'
            }`}
          />
          <span>{finished ? 'Completed' : running ? 'Live 3D' : 'Paused'}</span>
        </span>
      </div>

      {/* Card Body */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-stone-900 dark:text-[#e8ebf4] leading-snug">
                {def.name}
              </h2>
              <p className="text-xs font-medium text-brand-700 dark:text-[#7aa2ff] mt-0.5">
                {def.sub}
              </p>
            </div>
            {concept && (
              <Link
                href={concept.learnHref}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border border-[#dbd1b5] dark:border-[#1f2433] bg-[#faf6eb] dark:bg-[#0b0e17] text-stone-700 dark:text-[#c9d1e6] hover:border-brand-400 dark:hover:border-[#7aa2ff] shrink-0 transition-colors"
              >
                <BookOpen className="w-3 h-3" />
                <span>Lesson</span>
              </Link>
            )}
          </div>

          {sim && (
            <p className="text-xs sm:text-sm text-stone-600 dark:text-[#8b93a8] leading-relaxed">
              {sim.description}
            </p>
          )}

          {sim && (
            <div className="pt-1 flex flex-wrap items-center gap-2 text-[11px] text-stone-600 dark:text-[#8b93a8]">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#faf6eb] dark:bg-[#0b0e17] border border-[#e5ddc4] dark:border-[#1f2433]">
                <SlidersHorizontal className="w-3 h-3 text-brand-600 dark:text-[#7aa2ff]" />
                <span>
                  {sim.paramLabel}: <b className="text-stone-800 dark:text-[#e8ebf4]">{sim.paramMin}–{sim.paramMax}</b>
                </span>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#faf6eb] dark:bg-[#0b0e17] border border-[#e5ddc4] dark:border-[#1f2433]">
                {sim.presets.length} presets
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#e5ddc4] dark:border-[#1f2433]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggle}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#dbd1b5] dark:border-[#1f2433] bg-[#faf6eb] dark:bg-[#0b0e17] text-stone-800 dark:text-[#e8ebf4] hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-colors cursor-pointer"
            >
              {finished ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Replay</span>
                </>
              ) : running ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Run</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Reset simulation"
              aria-label={`Reset ${def.name}`}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-medium border border-[#dbd1b5] dark:border-[#1f2433] bg-[#faf6eb] dark:bg-[#0b0e17] text-stone-600 dark:text-[#8b93a8] hover:text-stone-900 dark:hover:text-[#e8ebf4] hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <Link
            href={`/simulate/${def.cid}`}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold bg-brand-600 text-white hover:bg-brand-700 dark:bg-[#7aa2ff] dark:text-[#0a0c13] transition-colors shadow-2xs"
          >
            <span>Open Sandbox</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function SimulateCatalog() {
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState<'All' | SimSubject>('All');

  const countsBySubject = useMemo(() => {
    const map: Record<string, number> = { All: SIM_DEFS.length };
    for (const def of SIM_DEFS) {
      const sim = SIMULATIONS[def.cid as SimulationId];
      if (sim) {
        map[sim.subject] = (map[sim.subject] || 0) + 1;
      }
    }
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SIM_DEFS.filter((def) => {
      const sim = SIMULATIONS[def.cid as SimulationId];
      if (subject !== 'All' && sim?.subject !== subject) return false;
      if (!q) return true;
      return (
        def.name.toLowerCase().includes(q) ||
        def.sub.toLowerCase().includes(q) ||
        (sim?.description.toLowerCase().includes(q) ?? false) ||
        (sim?.subject.toLowerCase().includes(q) ?? false)
      );
    });
  }, [query, subject]);

  return (
    <section className="py-8 sm:py-12">
      <div className="w-full max-w-[1180px] mx-auto px-4 sm:px-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#e5ddc4] dark:border-[#1f2433]">
          <div>
            <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-[#8b93a8] mb-1">
              <Link
                href="/"
                className="hover:text-brand-700 dark:hover:text-[#7aa2ff] transition-colors"
              >
                Home
              </Link>
              <span>/</span>
              <span className="font-semibold text-stone-800 dark:text-[#e8ebf4]">
                Simulations
              </span>
            </div>
            <h1 className="text-[clamp(28px,4vw,40px)] font-extrabold tracking-tight text-stone-900 dark:text-[#e8ebf4]">
              3D Simulation Lab
            </h1>
            <p className="text-sm text-stone-600 dark:text-[#8b93a8] mt-1 max-w-[640px]">
              Interactive WebGL experiments. Tweak parameters in real time, break edge cases, and
              launch full-screen sandboxes.
            </p>
          </div>

          <Link
            href="/learn"
            className="self-start sm:self-auto px-4 py-2 rounded-full text-xs font-semibold border border-[#dbd1b5] dark:border-[#1f2433] bg-[#fcfaf3] dark:bg-[#10131d] text-stone-800 dark:text-[#e8ebf4] hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-colors shrink-0"
          >
            Browse curriculum →
          </Link>
        </div>

        {/* Search & Subject Filters */}
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-3.5 shadow-2xs">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 dark:text-[#8b93a8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search simulations (e.g. gradient, orbits, sorting)..."
              aria-label="Search simulations"
              className="w-full bg-white dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4] text-sm pl-9 pr-8 py-2 rounded-xl border border-[#dbd1b5] dark:border-[#1f2433] focus:outline-none focus:border-brand-400 dark:focus:border-[#7aa2ff] placeholder:text-stone-400 dark:placeholder:text-[#5c6480]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 dark:text-[#8b93a8] hover:text-stone-700 dark:hover:text-[#e8ebf4]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {SUBJECT_FILTERS.map((f) => {
              const active = subject === f;
              const color = f === 'All' ? '#7aa2ff' : SIM_SUBJECT_COLORS[f];
              const count = countsBySubject[f] ?? 0;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setSubject(f)}
                  style={
                    active
                      ? {
                          borderColor: color,
                          backgroundColor: color,
                          color: '#0a0c13',
                        }
                      : undefined
                  }
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'shadow-2xs'
                      : 'border-[#dbd1b5] dark:border-[#1f2433] bg-[#faf6eb] dark:bg-[#0b0e17] text-stone-700 dark:text-[#c9d1e6] hover:border-brand-400 dark:hover:border-[#7aa2ff]'
                  }`}
                >
                  {f !== 'All' && !active && (
                    <i className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                  )}
                  <span>{f}</span>
                  <span className="opacity-75 tabular-nums">({count})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Simulation Cards Grid */}
        {filtered.length === 0 ? (
          <div className="bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-10 text-center shadow-2xs">
            <p className="text-sm text-stone-900 dark:text-[#e8ebf4] font-semibold">
              No simulations matched your filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSubject('All');
              }}
              className="mt-3 px-4 py-1.5 rounded-full text-xs font-semibold bg-brand-600 text-white dark:bg-[#7aa2ff] dark:text-[#0a0c13] cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filtered.map((def) => (
              <SimLabCard key={def.cid} def={def} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
