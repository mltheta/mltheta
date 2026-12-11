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
    <div className="bg-[#f4eed9] text-stone-900 dark:bg-[#0a0c13] dark:text-[#e8ebf4] min-h-[calc(100vh-var(--header-height))] py-8 sm:py-12">
      <div className="w-full max-w-[1180px] mx-auto px-4 sm:px-6">
        <div className="mb-6 pb-4 border-b border-[#e5ddc4] dark:border-[#1f2433]">
          <Link
            href="/plan"
            className="text-xs font-medium text-stone-500 dark:text-[#8b93a8] hover:text-brand-700 dark:hover:text-[#7aa2ff] transition-colors"
          >
            ← Back to Study Planner
          </Link>
          <h1 className="text-[clamp(26px,3.5vw,36px)] font-extrabold text-stone-900 dark:text-[#e8ebf4] mt-1.5">
            Create a New Study Plan
          </h1>
          <p className="text-sm text-stone-600 dark:text-[#8b93a8] mt-1 max-w-[680px]">
            Name your goal, choose a curated track or search across all {allTopics.length} topics,
            and set your weekly rhythm. Prerequisites are scheduled automatically.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-6 items-start"
        >
          {/* Left Desktop Config Column */}
          <div className="bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-5 space-y-5 shadow-2xs lg:sticky lg:top-[calc(var(--header-height)+16px)]">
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

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-stone-900 dark:text-[#e8ebf4]">
                  Weekly rhythm
                </span>
                <select
                  value={String(minutes)}
                  onChange={(e) => setMinutes(parseInt(e.target.value, 10))}
                  aria-label="Minutes per session"
                  className="bg-white dark:bg-[#0b0e17] text-stone-800 dark:text-[#e8ebf4] border border-[#dbd1b5] dark:border-[#1f2433] rounded-lg px-2 py-1 text-xs dark:[color-scheme:dark]"
                >
                  <option value="15">15 min / session</option>
                  <option value="20">20 min / session</option>
                  <option value="30">30 min / session</option>
                  <option value="45">45 min / session</option>
                  <option value="60">60 min / session</option>
                </select>
              </div>
              <div className="grid grid-cols-7 gap-1">
                {WEEKDAYS.map((wd) => {
                  const active = daysOfWeek.includes(wd.day);
                  return (
                    <button
                      key={wd.day}
                      type="button"
                      onClick={() => toggleDay(wd.day)}
                      className={`py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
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

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-900 dark:text-[#e8ebf4]">
                <Sparkles className="w-3.5 h-3.5 text-brand-600 dark:text-[#7aa2ff]" />
                <span>Curated tracks</span>
              </span>
              <div className="flex flex-wrap lg:flex-col gap-1.5">
                {CURATED_TRACKS.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    title={tpl.description}
                    onClick={() => {
                      setName(lang === 'bn' ? tpl.nameBn : tpl.name);
                      setSelected(tpl.topicIds.map(getCanonicalPlanId));
                    }}
                    className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-xs font-medium border border-[#dbd1b5] dark:border-[#1f2433] bg-white dark:bg-[#0b0e17] text-stone-700 dark:text-[#c9d1e6] hover:border-brand-400 dark:hover:border-[#7aa2ff] cursor-pointer transition-colors text-left"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: tpl.accent }}
                      />
                      <span className="truncate">{lang === 'bn' ? tpl.nameBn : tpl.name}</span>
                    </span>
                    <span className="text-[10px] text-stone-400 dark:text-[#6f7891] shrink-0">
                      {tpl.topicIds.length}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[#e5ddc4] dark:border-[#1f2433] space-y-3">
              <div className="text-xs text-stone-600 dark:text-[#8b93a8] flex items-center justify-between">
                <span>Selected: <strong className="text-stone-900 dark:text-[#e8ebf4]">{selected.length}</strong></span>
                <span>With prereqs: <strong className="text-brand-700 dark:text-[#7aa2ff]">{orderedCount}</strong></span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="submit"
                  className="flex-1 px-5 py-2.5 rounded-full font-semibold text-sm bg-brand-600 text-white hover:bg-brand-700 dark:bg-[#7aa2ff] dark:text-[#0a0c13] cursor-pointer transition-colors"
                >
                  Create plan →
                </button>
                <Link
                  href="/plan"
                  className="px-4 py-2.5 rounded-full font-semibold text-sm border border-[#dbd1b5] dark:border-[#1f2433] text-stone-600 dark:text-[#8b93a8] hover:text-stone-900 dark:hover:text-[#e8ebf4] transition-colors"
                >
                  Cancel
                </Link>
              </div>
            </div>
          </div>

          {/* Right Desktop Topic Search & Picker */}
          <div className="bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-5 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-bold text-stone-900 dark:text-[#e8ebf4]">
                Search & pick target topics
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

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPartFilter('all')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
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
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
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

            {filteredTopics.length === 0 ? (
              <div className="p-8 text-center text-xs text-stone-500 dark:text-[#8b93a8] rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-white/60 dark:bg-[#0b0e17]">
                No topics matched &ldquo;{query}&rdquo;.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[560px] overflow-y-auto pr-1">
                {filteredTopics.map((topic) => {
                  const active = selected.includes(topic.id);
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => toggle(topic.id)}
                      className={`flex items-start justify-between gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-[#161e33] border-brand-500 dark:border-[#7aa2ff] shadow-2xs'
                          : 'bg-white/80 dark:bg-[#0b0e17] border-[#e5ddc4] dark:border-[#1f2433] hover:border-brand-300 dark:hover:border-[#344060]'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className={`mt-0.5 w-[18px] h-[18px] rounded-md border flex items-center justify-center shrink-0 ${
                            active
                              ? 'border-transparent text-white dark:text-[#0a0c13]'
                              : 'border-[#cfc3a3] dark:border-[#2c344d]'
                          }`}
                          style={{ backgroundColor: active ? topic.accentColor : 'transparent' }}
                        >
                          {active && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-[13px] font-semibold text-stone-900 dark:text-[#e8ebf4] leading-snug">
                            {lang === 'bn' && topic.titleBn ? topic.titleBn : topic.title}
                          </div>
                          <div className="text-[11px] text-stone-500 dark:text-[#8b93a8] truncate mt-0.5">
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
                })}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
