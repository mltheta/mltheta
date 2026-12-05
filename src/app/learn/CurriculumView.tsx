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
import { matchesTopicSearch } from '@/lib/searchIndex';
import { useCompletedSlugs } from '@/lib/progress';
import { getConceptByTocSlug } from '@/lib/concepts';
import { useAppState } from '@/components/layout/AppStateContext';

const THREE_D_SLUGS = new Set([
  'gradient-descent',
  'eigenvalues-eigenvectors',
  'vectors-and-matrices',
  'dot-product-matrix-multiply',
  'loss-functions',
  'linear-regression',
  'knn',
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
  const { selectedPlanIds, addToPlan } = useAppState();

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
              href: inner?.anchor ? `${base}#${inner.anchor}` : base,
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
      <div className="bg-[#fcfaf2] rounded-2xl border border-[#ded5bd] p-4 shadow-2xs space-y-3.5">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search lessons (e.g. gradient descent, eigenvalues, KNN, PCA)..."
              className="w-full text-sm pl-9 pr-8 py-2 rounded-xl border border-[#ded5bd] bg-white
                         focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-brand-400
                         placeholder:text-stone-400 text-stone-900"
            />
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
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
                  : 'bg-[#f8f4e6] text-stone-700 border-[#ded5bd] hover:bg-[#efe7d2]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{liveOnly ? `Live only (${liveTopics})` : `All topics (${totalTopics})`}</span>
            </button>

            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#f8f4e6] border border-[#ded5bd]">
              <span className="text-xs font-bold text-stone-800 tabular-nums">
                {doneCount}/{totalTopics} ({progressPct}%)
              </span>
              <div className="w-12 h-1.5 bg-[#ded5bd] rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand-600 rounded-full transition-all"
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
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-[#f8f4e6] text-stone-700 border-[#ded5bd] hover:border-stone-400'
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
                    : 'bg-[#f8f4e6] text-stone-700 border-[#ded5bd] hover:border-brand-300'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: active ? '#fff' : PART_ACCENTS[part.number] ?? '#6366f1' }}
                />
                <span>{part.title}</span>
                <span className={`text-[10px] ${active ? 'text-white/80' : 'text-stone-400'}`}>
                  {liveCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-stone-600">
        <span>
          Showing <strong className="text-stone-900">{totalVisible}</strong> lessons
          {selectedPart !== 'all' && ` in ${toc.find((p) => p.slug === selectedPart)?.title}`}
        </span>
        {!liveOnly && (
          <button
            type="button"
            onClick={() => setLiveOnly(true)}
            className="font-semibold text-brand-700 hover:underline cursor-pointer"
          >
            Hide upcoming lessons
          </button>
        )}
      </div>

      {/* Chapter Groups with 3-Column Visual Lesson Cards */}
      {visibleGroups.length === 0 ? (
        <div className="bg-[#fcfaf2] border border-[#ded5bd] rounded-2xl p-10 text-center">
          <p className="text-sm font-semibold text-stone-800">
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
              className="px-4 py-1.5 rounded-xl text-xs font-semibold border border-[#ded5bd] bg-[#f8f4e6] text-stone-700 cursor-pointer"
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
                      className="text-xs font-semibold text-stone-500 hover:text-brand-700 truncate"
                    >
                      {group.partTitle}
                    </Link>
                    <span className="text-stone-400 text-xs">/</span>
                    <Link
                      href={`/learn/${group.partSlug}/${group.chapterSlug}`}
                      className="text-sm font-bold text-stone-900 hover:text-brand-700 truncate"
                    >
                      {group.chapterTitle}
                    </Link>
                  </div>
                  <Link
                    href={`/learn/${group.partSlug}/${group.chapterSlug}`}
                    className="text-xs font-semibold text-brand-700 hover:underline flex-shrink-0"
                  >
                    Chapter →
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {group.lessons.map((lesson) => {
                    const isUserDone = completed.has(lesson.slug);
                    const is3D = THREE_D_SLUGS.has(lesson.slug);
                    const concept = getConceptByTocSlug(lesson.slug);
                    const inPlan = concept ? selectedPlanIds.includes(concept.id) : false;

                    return (
                      <div
                        key={lesson.slug}
                        className={`group rounded-2xl border overflow-hidden flex flex-col justify-between transition-all shadow-2xs hover:shadow-sm ${
                          isUserDone
                            ? 'bg-emerald-50/55 border-emerald-200'
                            : lesson.done
                            ? 'bg-[#fcfaf2] border-[#ded5bd] hover:border-brand-400 hover:bg-white'
                            : 'bg-[#f8f4e6]/55 border-[#e7dfc8]'
                        }`}
                      >
                        {/* Colored Top Accent Strip */}
                        <div className="h-1 w-full" style={{ backgroundColor: accent }} />

                        <div className="p-4 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <div className="flex items-center gap-1.5">
                                {is3D && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-50 text-brand-700 border border-brand-200">
                                    <Box className="w-2.5 h-2.5" />
                                    3D
                                  </span>
                                )}
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                    lesson.done
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-stone-200/80 text-stone-500'
                                  }`}
                                >
                                  {lesson.done ? 'Live' : 'Soon'}
                                </span>
                              </div>

                              {lesson.estimatedMinutes && (
                                <span className="inline-flex items-center gap-1 text-[11px] text-stone-500">
                                  <Clock className="w-3 h-3" />
                                  {lesson.estimatedMinutes}m
                                </span>
                              )}
                            </div>

                            <Link
                              href={lesson.href}
                              className={`block font-bold text-sm leading-snug group-hover:text-brand-700 transition-colors ${
                                lesson.done ? 'text-stone-900' : 'text-stone-600'
                              }`}
                            >
                              {lesson.title}
                            </Link>

                            {lesson.innerLabel && (
                              <p className="text-[11px] text-brand-700 mt-1.5 truncate">
                                ↳ {lesson.innerLabel}
                              </p>
                            )}
                          </div>

                          <div className="mt-4 pt-2.5 border-t border-[#eae2cc] flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-1.5">
                              {isUserDone ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-[11px]">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Done
                                </span>
                              ) : concept ? (
                                <button
                                  type="button"
                                  onClick={() => addToPlan(concept.id)}
                                  className="px-2 py-0.5 rounded-lg text-[11px] font-semibold border border-[#ded5bd] bg-[#f8f4e6] text-stone-700 hover:border-brand-400 cursor-pointer"
                                >
                                  {inPlan ? '✓ In plan' : '+ Plan'}
                                </button>
                              ) : (
                                <span className="text-[11px] text-stone-400">Lesson</span>
                              )}
                            </div>

                            <Link
                              href={lesson.href}
                              className="inline-flex items-center gap-1 font-semibold text-brand-700 group-hover:translate-x-0.5 transition-transform"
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
