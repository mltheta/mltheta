'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ArrowUpRight } from 'lucide-react';
import type { Part } from '@/lib/toc';

interface HomeCurriculumProps {
  parts: Part[];
}

export function HomeCurriculum({ parts }: HomeCurriculumProps) {
  const [expandedParts, setExpandedParts] = useState<Record<string, boolean>>({});
  const [liveOnly, setLiveOnly] = useState(false);

  const stats = useMemo(() => {
    let totalTopics = 0;
    let liveTopics = 0;
    for (const part of parts) {
      for (const chapter of part.chapters) {
        totalTopics += chapter.subchapters.length;
        liveTopics += chapter.subchapters.filter((s) => s.done).length;
      }
    }
    return { totalTopics, liveTopics };
  }, [parts]);

  const togglePart = (slug: string) => {
    setExpandedParts((prev) => ({ ...prev, [slug]: !prev[slug] }));
  };

  const allExpanded = parts.every((p) => expandedParts[p.slug]);

  const toggleAll = () => {
    if (allExpanded) {
      setExpandedParts({});
    } else {
      const next: Record<string, boolean> = {};
      for (const p of parts) next[p.slug] = true;
      setExpandedParts(next);
    }
  };

  return (
    <section id="contents">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
            Curriculum
          </h2>
          <p className="text-sm text-stone-600 mt-0.5">
            {stats.liveTopics} live interactive lessons across {parts.length} parts ({stats.totalTopics} total topics)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLiveOnly((prev) => !prev)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              liveOnly
                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                : 'bg-[#fcfaf2] text-stone-700 border-[#ded5bd] hover:bg-[#f8f4e6]'
            }`}
          >
            {liveOnly ? 'Showing: Live only' : 'Filter: Live only'}
          </button>
          <button
            type="button"
            onClick={toggleAll}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#fcfaf2] text-stone-700 border border-[#ded5bd] hover:bg-[#f8f4e6] transition-colors"
          >
            {allExpanded ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {parts.map((part) => {
          const partTotal = part.chapters.reduce(
            (sum, ch) => sum + ch.subchapters.length,
            0
          );
          const partLive = part.chapters.reduce(
            (sum, ch) => sum + ch.subchapters.filter((s) => s.done).length,
            0
          );

          if (liveOnly && partLive === 0) {
            return null;
          }

          const isOpen = Boolean(expandedParts[part.slug]);

          return (
            <div
              key={part.slug}
              className="bg-[#fcfaf2] rounded-2xl border border-[#ded5bd] shadow-2xs overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 bg-[#f8f4e6]/70">
                <button
                  type="button"
                  onClick={() => togglePart(part.slug)}
                  aria-expanded={isOpen}
                  className="flex items-center gap-3 text-left flex-1 min-w-0 group"
                >
                  <span className="text-xl flex-shrink-0">{part.icon}</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                        Part {part.number}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          partLive > 0
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-stone-100 text-stone-500 border border-stone-200'
                        }`}
                      >
                        {partLive}/{partTotal} live
                      </span>
                    </div>
                    <h3 className="font-bold text-stone-900 text-sm sm:text-base truncate group-hover:text-brand-700 transition-colors">
                      {part.title}
                    </h3>
                  </div>
                </button>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <Link
                    href={`/learn/${part.slug}`}
                    className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-stone-600 hover:text-brand-700 hover:bg-[#efe9d4] transition-colors"
                  >
                    <span>Open</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => togglePart(part.slug)}
                    aria-label={isOpen ? `Collapse ${part.title}` : `Expand ${part.title}`}
                    className="p-1.5 rounded-lg text-stone-500 hover:text-stone-800 hover:bg-[#efe9d4] transition-colors"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="divide-y divide-[#eae2cc] border-t border-[#ded5bd]">
                  {part.chapters.map((chapter) => {
                    const visibleSubs = liveOnly
                      ? chapter.subchapters.filter((s) => s.done)
                      : chapter.subchapters;

                    if (visibleSubs.length === 0) {
                      return null;
                    }

                    return (
                      <div key={chapter.slug} className="px-4 sm:px-5 py-3.5">
                        <Link
                          href={`/learn/${part.slug}/${chapter.slug}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2.5 hover:text-brand-600 transition-colors"
                        >
                          <span>{chapter.title}</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </Link>
                        <div className="flex flex-wrap gap-2">
                          {visibleSubs.map((sub) => (
                            <Link
                              key={sub.slug}
                              href={`/learn/${part.slug}/${chapter.slug}/${sub.slug}`}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                                sub.done
                                  ? 'bg-white text-stone-800 border-[#ded5bd] hover:border-brand-400 hover:text-brand-700'
                                  : 'bg-[#f8f4e6]/50 text-stone-500 border-[#e7dfc8] hover:text-stone-700'
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                                  sub.done ? 'bg-emerald-500' : 'bg-stone-300'
                                }`}
                              />
                              <span>{sub.title}</span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
