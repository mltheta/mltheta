'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toc } from '@/lib/toc';
import { matchesTopicSearch } from '@/lib/searchIndex';
import { useCompletedSlugs } from '@/lib/progress';

export function CurriculumView() {
  const [query, setQuery] = useState('');
  const completed = useCompletedSlugs();

  const totalTopics = toc.reduce(
    (acc, part) => acc + part.chapters.reduce((cAcc, chap) => cAcc + chap.subchapters.length, 0),
    0
  );
  const doneCount = completed.size;
  const progressPct = totalTopics > 0 ? Math.round((doneCount / totalTopics) * 100) : 0;

  const q = query.trim().toLowerCase();

  return (
    <div>
      {/* Search & Stats Bar */}
      <div className="bg-white dark:bg-[#10131d] rounded-2xl border border-slate-200 dark:border-[#1f2433] p-5 mb-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-1">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search topics (e.g. gradient descent, vectors, CNN, entropy, PCA)..."
              className="w-full text-sm pl-9 pr-8 py-2.5 rounded-xl border border-slate-200 dark:border-[#1f2433] bg-slate-50/50 dark:bg-[#0b0e17] text-slate-900 dark:text-[#e8ebf4]
                         focus:bg-white dark:focus:bg-[#0d111b] focus:outline-none focus:ring-2 focus:ring-brand-400 dark:focus:ring-[#7aa2ff] focus:border-brand-400 dark:focus:border-[#7aa2ff]
                         placeholder:text-slate-400 dark:placeholder:text-[#5c6480] transition-all"
            />
            <span className="absolute left-3 top-2.5 text-slate-400 dark:text-[#8b93a8]">🔍</span>
            {query && (
              <button
                onClick={() => setQuery('')}
                className="absolute right-3 top-2.5 text-slate-400 dark:text-[#8b93a8] hover:text-slate-600 dark:hover:text-[#e8ebf4] text-sm"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-4 flex-shrink-0 px-2 sm:px-4 py-1.5 rounded-xl bg-slate-50 dark:bg-[#141926] border border-slate-100 dark:border-[#1f2433]">
            <div>
              <p className="text-[10px] font-semibold text-slate-400 dark:text-[#8b93a8] uppercase tracking-wider">
                Overall Progress
              </p>
              <p className="text-xs font-bold text-slate-800 dark:text-[#e8ebf4]">
                <span className="text-brand-600 dark:text-[#7aa2ff] font-mono text-sm">{doneCount}</span> / {totalTopics} completed ({progressPct}%)
              </p>
            </div>
            <div className="w-16 h-2 bg-slate-200 dark:bg-[#1f2433] rounded-full overflow-hidden">
              <div
                className="h-full bg-brand-500 dark:bg-[#7aa2ff] rounded-full transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Parts List */}
      <div className="space-y-6">
        {toc.map((part) => {
          const matchedChapters = part.chapters.map((chap) => {
            const matchedSubs = chap.subchapters
              .map((sub) => ({
                sub,
                match: matchesTopicSearch(part.title, chap.title, sub.title, sub.slug, q),
              }))
              .filter((item) => item.match.matched);
            return { ...chap, matchedSubs };
          }).filter((chap) => chap.matchedSubs.length > 0);

          if (q && matchedChapters.length === 0) return null;

          const totalSubchapters = part.chapters.reduce((acc, c) => acc + c.subchapters.length, 0);
          const firstSub = part.chapters[0]?.subchapters[0];

          return (
            <div
              key={part.slug}
              className="bg-white dark:bg-[#10131d] rounded-2xl border border-slate-200 dark:border-[#1f2433] shadow-sm overflow-hidden hover:border-brand-300 dark:hover:border-[#344060] transition-all"
            >
              <div className="flex items-start justify-between gap-4 p-6 bg-slate-50/50 dark:bg-[#141926] border-b border-slate-100 dark:border-[#1f2433]">
                <div className="flex items-center gap-3">
                  <span className="text-3xl p-2 rounded-xl bg-white dark:bg-[#0d1018] border border-slate-200/80 dark:border-[#1f2433] shadow-2xs">
                    {part.icon}
                  </span>
                  <div>
                    <span className="text-xs font-bold text-brand-600 dark:text-[#7aa2ff] uppercase tracking-wider">
                      Part {part.number}
                    </span>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-[#e8ebf4]">
                      <Link href={`/learn/${part.slug}`} className="hover:text-brand-600 dark:hover:text-[#7aa2ff] transition-colors">
                        {part.title}
                      </Link>
                    </h2>
                  </div>
                </div>

                <Link
                  href={`/learn/${part.slug}`}
                  className="px-4 py-2 text-xs font-semibold text-brand-600 dark:text-[#7aa2ff] bg-white dark:bg-[#161b29] border border-brand-200 dark:border-[#283044] hover:bg-brand-50 dark:hover:bg-[#1d2436] rounded-xl transition-colors whitespace-nowrap shadow-2xs"
                >
                  View Part →
                </Link>
              </div>

              {/* Chapters list */}
              <div className="divide-y divide-slate-100 dark:divide-[#1f2433]">
                {matchedChapters.map((chapter) => (
                  <div key={chapter.slug} className="p-5">
                    <div className="flex items-center justify-between mb-2.5">
                      <Link
                        href={`/learn/${part.slug}/${chapter.slug}`}
                        className="text-xs font-bold text-slate-500 dark:text-[#8b93a8] uppercase tracking-wider hover:text-brand-600 dark:hover:text-[#7aa2ff] transition-colors"
                      >
                        {chapter.title} →
                      </Link>
                      <span className="text-[11px] text-slate-400 dark:text-[#5c6480]">
                        {chapter.matchedSubs.length} topics
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {chapter.matchedSubs.map(({ sub, match }) => {
                        const isDone = completed.has(sub.slug);
                        const inner = q ? match.innerMatch : null;
                        const href = inner?.anchor
                          ? `/learn/${part.slug}/${chapter.slug}/${sub.slug}#${inner.anchor}`
                          : `/learn/${part.slug}/${chapter.slug}/${sub.slug}`;

                        return (
                          <Link
                            key={sub.slug}
                            href={href}
                            className={`flex items-center justify-between p-2.5 rounded-xl border transition-all text-xs group ${
                              isDone
                                ? 'bg-green-50/50 dark:bg-emerald-950/35 border-green-200 dark:border-emerald-800/60 text-green-900 dark:text-emerald-200'
                                : 'bg-slate-50/50 dark:bg-[#141926] border-slate-100 dark:border-[#1f2433] hover:border-brand-200 dark:hover:border-[#344060] hover:bg-white dark:hover:bg-[#192030] text-slate-700 dark:text-[#c9d1e6]'
                            }`}
                          >
                            <div className="flex items-start gap-2 min-w-0">
                              <span className={`w-4 h-4 mt-0.5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${
                                isDone ? 'bg-green-600 text-white' : 'bg-slate-200 dark:bg-[#242b3d] text-slate-600 dark:text-[#8b93a8]'
                              }`}>
                                {isDone ? '✓' : '•'}
                              </span>
                              <div className="min-w-0">
                                <span className="block font-medium truncate group-hover:text-brand-600 dark:group-hover:text-[#7aa2ff] transition-colors">
                                  {sub.title}
                                </span>
                                {inner && (
                                  <span className="block text-[10px] text-brand-600 dark:text-[#7aa2ff] truncate mt-0.5">
                                    {inner.type === 'section' ? `Section: ${inner.label}` : inner.type === 'keyword' ? `Covers: ${inner.label}` : inner.label}
                                  </span>
                                )}
                              </div>
                            </div>

                            <span className="text-[10px] text-slate-400 dark:text-[#5c6480] flex-shrink-0 ml-2">
                              {sub.estimatedMinutes ? `${sub.estimatedMinutes}m` : ''}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
