'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Clock, Layers, Search, Sparkles, X } from 'lucide-react';
import { useAppState } from '@/components/layout/AppStateContext';
import {
  CURATED_TRACKS,
  getAllPlanTopics,
  getCanonicalPlanId,
  getPlanPartFilters,
  orderPlanTopics,
  searchPlanTopics,
} from '@/lib/planner';

const WEEKDAYS = [
  { day: 1, short: 'Mon' },
  { day: 2, short: 'Tue' },
  { day: 3, short: 'Wed' },
  { day: 4, short: 'Thu' },
  { day: 5, short: 'Fri' },
  { day: 6, short: 'Sat' },
  { day: 0, short: 'Sun' },
];

export default function NewPlanPage() {
  const router = useRouter();
  const { lang, createPlan } = useAppState();
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<string[]>(['gd']);
  const [query, setQuery] = useState('');
  const [partFilter, setPartFilter] = useState<string>('all');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1, 3, 5]);
  const [minutes, setMinutes] = useState<number>(20);

  const allTopics = useMemo(() => getAllPlanTopics(), []);
  const partFilters = useMemo(() => getPlanPartFilters(), []);

  const filteredTopics = useMemo(
    () =>
      searchPlanTopics(allTopics, {
        query,
        partSlug: partFilter,
        selectedIds: selected,
      }),
    [allTopics, query, partFilter, selected]
  );

  const orderedCount = useMemo(() => orderPlanTopics(selected).length, [selected]);

  const toggle = (rawId: string) => {
    const id = getCanonicalPlanId(rawId);
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleDay = (day: number) => {
    setDaysOfWeek((prev) => {
      if (prev.includes(day)) {
        return prev.length > 1 ? prev.filter((d) => d !== day) : prev;
      }
      return [...prev, day];
    });
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createPlan(name || 'Custom Study Plan', selected.length ? selected : ['gd'], {
      daysOfWeek,
      sessionsPerWeek: daysOfWeek.length,
      minutes,
    });
    router.push('/plan');
  };

  return (
    <div className="bg-[#f4eed9] text-stone-900 dark:bg-[#0a0c13] dark:text-[#e8ebf4] min-h-[calc(100vh-var(--header-height))] py-10 sm:py-14">
      <div className="w-full max-w-[920px] mx-auto px-4 sm:px-6">
        <Link
          href="/plan"
          className="text-xs font-medium text-stone-500 dark:text-[#8b93a8] hover:text-brand-700 dark:hover:text-[#7aa2ff] transition-colors"
        >
          ← Back to Study Planner
        </Link>
        <h1 className="text-[clamp(26px,4vw,38px)] font-extrabold text-stone-900 dark:text-[#e8ebf4] mt-2 mb-2">
          Create a New Study Plan
        </h1>
        <p className="text-sm text-stone-600 dark:text-[#8b93a8] mb-7 max-w-[640px]">
          Name your learning goal, pick a curated track or search topics across the curriculum, and
          set your weekly study rhythm. Prerequisites are scheduled automatically.
        </p>

        <form
          onSubmit={handleCreate}
          className="bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-5 sm:p-7 space-y-6 shadow-2xs"
        >
          {/* Plan Name & Pace */}
          <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-5">
            <label className="block text-xs text-stone-600 dark:text-[#8b93a8]">
              <span className="font-semibold text-stone-900 dark:text-[#e8ebf4] block mb-1.5">
                Plan name
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Deep Learning & Transformers"
                className="w-full bg-white dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4] border border-[#dbd1b5] dark:border-[#1f2433] rounded-xl px-3.5 py-2.5 text-sm placeholder:text-stone-400 dark:placeholder:text-[#5c6480] focus:outline-none focus:ring-2 focus:ring-brand-400 dark:focus:ring-[#7aa2ff]"
              />
            </label>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-stone-900 dark:text-[#e8ebf4]">
                  Weekly rhythm
                </span>
                <select
                  value={String(minutes)}
                  onChange={(e) => setMinutes(parseInt(e.target.value, 10))}
                  aria-label="Minutes per session"
                  className="bg-white dark:bg-[#0b0e17] text-stone-800 dark:text-[#e8ebf4] border border-[#dbd1b5] dark:border-[#1f2433] rounded-lg px-2 py-0.5 text-xs dark:[color-scheme:dark]"
                >
                  <option value="15">15 min / session</option>
                  <option value="20">20 min / session</option>
                  <option value="30">30 min / session</option>
                  <option value="45">45 min / session</option>
                  <option value="60">60 min / session</option>
                </select>
              </div>
              <div className="grid grid-cols-7 gap-1 pt-0.5">
                {WEEKDAYS.map((wd) => {
                  const active = daysOfWeek.includes(wd.day);
                  return (
                    <button
                      key={wd.day}
                      type="button"
                      onClick={() => toggleDay(wd.day)}
                      className={`py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-brand-600 text-white border-brand-600 dark:bg-[#7aa2ff] dark:text-[#0a0c13] dark:border-[#7aa2ff]'
                          : 'bg-white dark:bg-[#0b0e17] text-stone-600 dark:text-[#8b93a8] border-[#dbd1b5] dark:border-[#1f2433]'
                      }`}
                    >
                      {wd.short}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Curated Templates */}
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-900 dark:text-[#e8ebf4] mb-2">
              <Sparkles className="w-3.5 h-3.5 text-brand-600 dark:text-[#7aa2ff]" />
              <span>Start from a curated track</span>
            </span>
            <div className="flex flex-wrap gap-2">
              {CURATED_TRACKS.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  title={tpl.description}
                  onClick={() => {
                    setName(lang === 'bn' ? tpl.nameBn : tpl.name);
                    setSelected(tpl.topicIds.map(getCanonicalPlanId));
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-[#dbd1b5] dark:border-[#1f2433] bg-white dark:bg-[#0b0e17] text-stone-700 dark:text-[#c9d1e6] hover:border-brand-400 dark:hover:border-[#7aa2ff] cursor-pointer transition-colors"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: tpl.accent }}
                  />
                  <span>{lang === 'bn' ? tpl.nameBn : tpl.name}</span>
                  <span className="text-[10px] text-stone-400 dark:text-[#6f7891]">
                    ({tpl.topicIds.length})
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Searchable Topic Picker */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-stone-900 dark:text-[#e8ebf4]">
                Search & pick target topics ({selected.length} chosen · {orderedCount} total with
                prerequisites)
              </span>
              {selected.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelected([])}
                  className="text-xs font-semibold text-stone-500 dark:text-[#8b93a8] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                >
                  Clear all
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 dark:text-[#8b93a8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search topics (e.g. linear regression, self-attention, PCA, Docker)..."
                className="w-full text-sm pl-10 pr-9 py-2.5 rounded-xl border border-[#dbd1b5] dark:border-[#1f2433] bg-white dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4] placeholder:text-stone-400 dark:placeholder:text-[#5c6480] focus:outline-none focus:ring-2 focus:ring-brand-400 dark:focus:ring-[#7aa2ff]"
              />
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

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setPartFilter('all')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                  partFilter === 'all'
                    ? 'bg-stone-900 dark:bg-[#7aa2ff] text-white dark:text-[#0a0c13] border-stone-900 dark:border-[#7aa2ff]'
                    : 'bg-[#f8f4e6] dark:bg-[#141926] text-stone-700 dark:text-[#c9d1e6] border-[#ded5bd] dark:border-[#1f2433]'
                }`}
              >
                <Layers className="w-3 h-3" />
                <span>All Parts</span>
              </button>
              {partFilters.map((p) => {
                const active = partFilter === p.slug;
                return (
                  <button
                    key={p.slug}
                    type="button"
                    onClick={() => setPartFilter(p.slug)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                      active
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-[#f8f4e6] dark:bg-[#141926] text-stone-700 dark:text-[#c9d1e6] border-[#ded5bd] dark:border-[#1f2433]'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: active ? '#fff' : p.accent }}
                    />
                    <span>{p.title}</span>
                  </button>
                );
              })}
            </div>

            <div className="max-h-[320px] overflow-y-auto rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-white/80 dark:bg-[#0b0e17] divide-y divide-[#eee7d1] dark:divide-[#1a1f2e]">
              {filteredTopics.length === 0 ? (
                <div className="p-6 text-center text-xs text-stone-500 dark:text-[#8b93a8]">
                  No topics matched &ldquo;{query}&rdquo;.
                </div>
              ) : (
                filteredTopics.map((topic) => {
                  const active = selected.includes(topic.id);
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => toggle(topic.id)}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-brand-50/80 dark:bg-[#172038]'
                          : 'hover:bg-[#faf6eb] dark:hover:bg-[#131826]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-[18px] h-[18px] rounded-md border flex items-center justify-center shrink-0 ${
                            active
                              ? 'border-transparent text-white dark:text-[#0a0c13]'
                              : 'border-[#cfc3a3] dark:border-[#2c344d]'
                          }`}
                          style={{ backgroundColor: active ? topic.accentColor : 'transparent' }}
                        >
                          {active && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-medium text-stone-900 dark:text-[#e8ebf4] truncate">
                            {lang === 'bn' && topic.titleBn ? topic.titleBn : topic.title}
                          </div>
                          <div className="text-[11px] text-stone-500 dark:text-[#8b93a8] truncate">
                            {topic.partTitle}
                            {topic.chapterTitle ? ` · ${topic.chapterTitle}` : ''}
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] text-stone-400 dark:text-[#6f7891] shrink-0 tabular-nums">
                        <Clock className="w-3 h-3" />
                        {topic.estimatedMinutes}m
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full font-semibold text-sm bg-brand-600 text-white hover:bg-brand-700 dark:bg-[#7aa2ff] dark:text-[#0a0c13] cursor-pointer transition-colors"
            >
              Create plan →
            </button>
            <Link
              href="/plan"
              className="px-5 py-2.5 rounded-full font-semibold text-sm border border-[#dbd1b5] dark:border-[#1f2433] text-stone-600 dark:text-[#8b93a8] hover:text-stone-900 dark:hover:text-[#e8ebf4] transition-colors"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
