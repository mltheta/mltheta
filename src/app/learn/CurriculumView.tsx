'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Box,
  CheckCircle2,
  Clock,
  Layers,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { toc } from '@/lib/toc';
import { buildTopicSearchHref, matchesTopicSearch } from '@/lib/searchIndex';
import { useCompletedSlugs } from '@/lib/progress';
import { getCanonicalPlanId } from '@/lib/planner';
import { useAppState } from '@/components/layout/AppStateContext';

const THREE_D_SLUGS = new Set([
  'gradient-descent',
  'eigenvalues-eigenvectors',
  'vectors-and-matrices',
  'dot-product-matrix-multiply',
  'loss-functions',
  'linear-regression',
  'logistic-regression',
  'knn',
  'gradient-boosting',
  'kmeans',
]);

const PART_ACCENTS: Record<number, string> = {
  0: '#3b82f6',
  1: '#6366f1',
  2: '#14b8a6',
  3: '#f97316',
  4: '#ec4899',
  5: '#8b5cf6',
  6: '#10b981',
};

export function CurriculumView() {
  const [query, setQuery] = useState('');
  const [selectedPart, setSelectedPart] = useState<string>('all');
  const [liveOnly, setLiveOnly] = useState(true);
  const completed = useCompletedSlugs();
  const { selectedPlanIds, togglePlanConcept } = useAppState();
  const canonicalSelectedSet = useMemo(
    () => new Set(selectedPlanIds.map(getCanonicalPlanId)),
    [selectedPlanIds]
  );

  const { totalTopics, liveTopics } = useMemo(() => {
    let total = 0;
    let live = 0;
    for (const part of toc) {
      for (const chap of part.chapters) {
        total += chap.subchapters.length;
        live += chap.subchapters.filter((s) => s.done).length;
      }
    }
    return { totalTopics: total, liveTopics: live };
  }, []);

  const doneCount = completed.size;
  const progressPct = totalTopics > 0 ? Math.round((doneCount / totalTopics) * 100) : 0;
  const q = query.trim().toLowerCase();

  // Build flat, filterable list of lessons grouped by chapter within the selected Part(s)
  const visibleGroups = useMemo(() => {
    const groups: {
      partNumber: number;
      partSlug: string;
      partTitle: string;
      chapterSlug: string;
      chapterTitle: string;
      lessons: {
        slug: string;
        title: string;
        estimatedMinutes?: number;
        done?: boolean;
        innerLabel?: string;
        href: string;
      }[];
    }[] = [];

    for (const part of toc) {
      if (selectedPart !== 'all' && part.slug !== selectedPart) continue;
      for (const chap of part.chapters) {
        const lessons = chap.subchapters
          .filter((sub) => !liveOnly || Boolean(sub.done))
          .map((sub) => ({
            sub,
            match: matchesTopicSearch(part.title, chap.title, sub.title, sub.slug, q),
          }))
          .filter((item) => item.match.matched)
          .map(({ sub, match }) => {
            const inner = q ? match.innerMatch : null;
            const base = `/learn/${part.slug}/${chap.slug}/${sub.slug}`;
            return {
              slug: sub.slug,
              title: sub.title,
              estimatedMinutes: sub.estimatedMinutes,
              done: sub.done,
              innerLabel: inner
                ? inner.type === 'section'
                  ? `Section: ${inner.label}`
                  : inner.type === 'keyword'
                  ? `Covers: ${inner.label}`
                  : inner.label
                : undefined,
              href: buildTopicSearchHref(base, inner, q),
            };
          });

        if (lessons.length > 0) {
          groups.push({
            partNumber: part.number,
            partSlug: part.slug,
            partTitle: part.title,
            chapterSlug: chap.slug,
            chapterTitle: chap.title,
            lessons,
          });
        }
      }
    }
    return groups;
  }, [selectedPart, liveOnly, q]);

  const totalVisible = visibleGroups.reduce((s, g) => s + g.lessons.length, 0);

  return (
    <div className="space-y-6">
      {/* Top Dashboard Strip: Search + Live/All Toggle + Mastery */}
      <div className="bg-[#fcfaf2] dark:bg-[#10131d] rounded-2xl border border-[#ded5bd] dark:border-[#1f2433] p-4 shadow-2xs space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search lessons (e.g. gradient descent, eigenvalues, KNN, PCA)..."
              className="w-full text-sm pl-9 pr-8 py-2 rounded-xl border border-[#ded5bd] dark:border-[#1f2433] bg-white dark:bg-[#0b0e17]
                         focus:outline-none focus:ring-2 focus:ring-brand-400 dark:focus:ring-[#7aa2ff] focus:border-brand-400 dark:focus:border-[#7aa2ff]
                         placeholder:text-stone-400 dark:placeholder:text-[#5c6480] text-stone-900 dark:text-[#e8ebf4]"
            />
            <Search className="w-4 h-4 text-stone-400 dark:text-[#8b93a8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 dark:text-[#8b93a8] hover:text-stone-700 dark:hover:text-[#e8ebf4]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setLiveOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                liveOnly
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-[#f8f4e6] dark:bg-[#141926] text-stone-700 dark:text-[#c9d1e6] border-[#ded5bd] dark:border-[#1f2433] hover:bg-[#efe7d2] dark:hover:bg-[#1c2334]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{liveOnly ? `Live only (${liveTopics})` : `All topics (${totalTopics})`}</span>
            </button>

            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#f8f4e6] dark:bg-[#141926] border border-[#ded5bd] dark:border-[#1f2433]">
              <span className="text-xs font-bold text-stone-800 dark:text-[#e8ebf4] tabular-nums">
                {doneCount}/{totalTopics} ({progressPct}%)
              </span>
              <div className="w-12 h-1.5 bg-[#ded5bd] dark:bg-[#1f2433] rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand-600 dark:bg-[#7aa2ff] rounded-full transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Part Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setSelectedPart('all')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
              selectedPart === 'all'
                ? 'bg-stone-900 dark:bg-[#7aa2ff] text-white dark:text-[#0a0c13] border-stone-900 dark:border-[#7aa2ff]'
                : 'bg-[#f8f4e6] dark:bg-[#141926] text-stone-700 dark:text-[#c9d1e6] border-[#ded5bd] dark:border-[#1f2433] hover:border-stone-400 dark:hover:border-[#344060]'
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>All Parts</span>
          </button>

          {toc.map((part) => {
            const active = selectedPart === part.slug;
            const liveCount = part.chapters.reduce(
              (s, c) => s + c.subchapters.filter((sub) => sub.done).length,
              0
            );
            return (
              <button
                key={part.slug}
                type="button"
                onClick={() => setSelectedPart(part.slug)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                  active
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-[#f8f4e6] dark:bg-[#141926] text-stone-700 dark:text-[#c9d1e6] border-[#ded5bd] dark:border-[#1f2433] hover:border-brand-300 dark:hover:border-[#344060]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: active ? '#fff' : PART_ACCENTS[part.number] ?? '#6366f1' }}
                />
                <span>{part.title}</span>
                <span className={`text-[10px] ${active ? 'text-white/80' : 'text-stone-400 dark:text-[#5c6480]'}`}>
                  {liveCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-stone-600 dark:text-[#8b93a8]">
        <span>
          Showing <strong className="text-stone-900 dark:text-[#e8ebf4]">{totalVisible}</strong> lessons
          {selectedPart !== 'all' && ` in ${toc.find((p) => p.slug === selectedPart)?.title}`}
        </span>
        {!liveOnly && (
          <button
            type="button"
            onClick={() => setLiveOnly(true)}
            className="font-semibold text-brand-700 dark:text-[#7aa2ff] hover:underline cursor-pointer"
          >
            Hide upcoming lessons
          </button>
        )}
      </div>

      {/* Chapter Groups with 3-Column Visual Lesson Cards */}
      {visibleGroups.length === 0 ? (
        <div className="bg-[#fcfaf2] dark:bg-[#10131d] border border-[#ded5bd] dark:border-[#1f2433] rounded-2xl p-10 text-center">
          <p className="text-sm font-semibold text-stone-800 dark:text-[#e8ebf4]">
            No lessons match this filter{liveOnly ? ' (try switching from "Live only" to "All topics")' : ''}.
          </p>
          <div className="mt-3 flex justify-center gap-2">
            {liveOnly && (
              <button
                type="button"
                onClick={() => setLiveOnly(false)}
                className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-brand-600 text-white cursor-pointer"
              >
                Show all topics
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedPart('all');
              }}
              className="px-4 py-1.5 rounded-xl text-xs font-semibold border border-[#ded5bd] dark:border-[#283044] bg-[#f8f4e6] dark:bg-[#161b29] text-stone-700 dark:text-[#c9d1e6] cursor-pointer"
            >
              Reset search
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {visibleGroups.map((group) => {
            const accent = PART_ACCENTS[group.partNumber] ?? '#6366f1';
            return (
              <section key={`${group.partSlug}-${group.chapterSlug}`}>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: accent }}
                    />
                    <Link
                      href={`/learn/${group.partSlug}`}
                      className="text-xs font-semibold text-stone-500 dark:text-[#8b93a8] hover:text-brand-700 dark:hover:text-[#7aa2ff] truncate"
                    >
                      {group.partTitle}
                    </Link>
                    <span className="text-stone-400 dark:text-[#5c6480] text-xs">/</span>
                    <Link
                      href={`/learn/${group.partSlug}/${group.chapterSlug}`}
                      className="text-sm font-bold text-stone-900 dark:text-[#e8ebf4] hover:text-brand-700 dark:hover:text-[#7aa2ff] truncate"
                    >
                      {group.chapterTitle}
                    </Link>
                  </div>
                  <Link
                    href={`/learn/${group.partSlug}/${group.chapterSlug}`}
                    className="text-xs font-semibold text-brand-700 dark:text-[#7aa2ff] hover:underline flex-shrink-0"
                  >
                    Chapter →
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {group.lessons.map((lesson) => {
                    const isUserDone = completed.has(lesson.slug);
                    const is3D = THREE_D_SLUGS.has(lesson.slug);
                    const planId = getCanonicalPlanId(lesson.slug);
                    const inPlan = canonicalSelectedSet.has(planId);

                    return (
                      <div
                        key={lesson.slug}
                        className={`group rounded-2xl border overflow-hidden flex flex-col justify-between transition-all shadow-2xs hover:shadow-sm ${
                          isUserDone
                            ? 'bg-emerald-50/55 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60'
                            : lesson.done
                            ? 'bg-[#fcfaf2] dark:bg-[#10131d] border-[#ded5bd] dark:border-[#1f2433] hover:border-brand-400 dark:hover:border-[#7aa2ff] hover:bg-white dark:hover:bg-[#151a28]'
                            : 'bg-[#f8f4e6]/55 dark:bg-[#0d1018] border-[#e7dfc8] dark:border-[#181d2b]'
                        }`}
                      >
                        {/* Colored Top Accent Strip */}
                        <div className="h-1 w-full" style={{ backgroundColor: accent }} />

                        <div className="p-4 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <div className="flex items-center gap-1.5">
                                {is3D && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-50 dark:bg-[#1a2238] text-brand-700 dark:text-[#7aa2ff] border border-brand-200 dark:border-[#2c385c]">
                                    <Box className="w-2.5 h-2.5" />
                                    3D
                                  </span>
                                )}
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                    lesson.done
                                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                      : 'bg-stone-200/80 dark:bg-[#1c2233] text-stone-500 dark:text-[#8b93a8]'
                                  }`}
                                >
                                  {lesson.done ? 'Live' : 'Soon'}
                                </span>
                              </div>

                              {lesson.estimatedMinutes && (
                                <span className="inline-flex items-center gap-1 text-[11px] text-stone-500 dark:text-[#8b93a8]">
                                  <Clock className="w-3 h-3" />
                                  {lesson.estimatedMinutes}m
                                </span>
                              )}
                            </div>

                            <Link
                              href={lesson.href}
                              className={`block font-bold text-sm leading-snug group-hover:text-brand-700 dark:group-hover:text-[#7aa2ff] transition-colors ${
                                lesson.done ? 'text-stone-900 dark:text-[#e8ebf4]' : 'text-stone-600 dark:text-[#8b93a8]'
                              }`}
                            >
                              {lesson.title}
                            </Link>

                            {lesson.innerLabel && (
                              <p className="text-[11px] text-brand-700 dark:text-[#7aa2ff] mt-1.5 truncate">
                                ↳ {lesson.innerLabel}
                              </p>
                            )}
                          </div>

                          <div className="mt-4 pt-2.5 border-t border-[#eae2cc] dark:border-[#1f2433] flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-1.5">
                              {isUserDone ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold text-[11px]">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Done
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => togglePlanConcept(planId)}
                                  className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                                    inPlan
                                      ? 'border-brand-400 dark:border-[#7aa2ff] bg-brand-50 dark:bg-[#1a2238] text-brand-700 dark:text-[#7aa2ff]'
                                      : 'border-[#ded5bd] dark:border-[#283044] bg-[#f8f4e6] dark:bg-[#161b29] text-stone-700 dark:text-[#c9d1e6] hover:border-brand-400 dark:hover:border-[#7aa2ff]'
                                  }`}
                                >
                                  {inPlan ? '✓ In plan' : '+ Plan'}
                                </button>
                              )}
                            </div>

                            <Link
                              href={lesson.href}
                              className="inline-flex items-center gap-1 font-semibold text-brand-700 dark:text-[#7aa2ff] group-hover:translate-x-0.5 transition-transform"
                            >
                              <span>Start</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
