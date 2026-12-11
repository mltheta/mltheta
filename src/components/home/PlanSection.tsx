'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search, X } from 'lucide-react';
import { useAppState } from '@/components/layout/AppStateContext';
import {
  DAYS_MAP,
  buildStudySchedule,
  computePlanStats,
  generateIcsCalendar,
  getAllPlanTopics,
  getCanonicalPlanId,
  getPlanPartFilters,
  searchPlanTopics,
  todayYmd,
} from '@/lib/planner';
import { useCompletedSlugs } from '@/lib/progress';

export function PlanSection() {
  const {
    lang,
    theme,
    t,
    isSignedIn,
    plans,
    activePlan,
    activePlanId,
    switchPlan,
    selectedPlanIds,
    togglePlanConcept,
  } = useAppState();
  const completedSlugs = useCompletedSlugs();
  const [startDate, setStartDate] = useState(todayYmd);
  const [time, setTime] = useState('20:00');
  const [minutes, setMinutes] = useState('20');
  const [sessionsPerWeek, setSessionsPerWeek] = useState(3);
  const [query, setQuery] = useState('');
  const [partFilter, setPartFilter] = useState<string>('all');

  const allTopics = useMemo(() => getAllPlanTopics(), []);
  const partFilters = useMemo(() => getPlanPartFilters(), []);
  const canonicalSelectedSet = useMemo(
    () => new Set(selectedPlanIds.map(getCanonicalPlanId)),
    [selectedPlanIds]
  );

  const visibleTopics = useMemo(() => {
    const matched = searchPlanTopics(allTopics, {
      query,
      partSlug: partFilter,
      selectedIds: selectedPlanIds,
    });
    // Keep homepage compact when unfiltered by showing selected + core/live topics first (capped at 30 unless searching)
    if (!query.trim() && partFilter === 'all') {
      const selected = matched.filter((topic) => canonicalSelectedSet.has(topic.id));
      const rest = matched.filter((topic) => !canonicalSelectedSet.has(topic.id) && topic.isLive);
      return [...selected, ...rest].slice(0, 28);
    }
    return matched;
  }, [allTopics, query, partFilter, selectedPlanIds, canonicalSelectedSet]);

  const schedule = useMemo(
    () =>
      buildStudySchedule(selectedPlanIds, {
        startDate,
        daysOfWeek: DAYS_MAP[sessionsPerWeek] || DAYS_MAP[3],
        completedSlugs,
      }),
    [selectedPlanIds, startDate, sessionsPerWeek, completedSlugs]
  );

  const downloadIcs = () => {
    if (!schedule.length) return;
    const ics = generateIcsCalendar(activePlan.name, schedule, time, parseInt(minutes, 10) || 20);
    const blob = new Blob([ics], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mltheta-study-plan.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const locale = lang === 'bn' ? 'bn-BD' : 'en-US';
  const dateFmt: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' };
  const isDark = theme === 'dark';

  return (
    <section id="plan" className="py-14 sm:py-20 scroll-mt-[var(--header-height)] border-t border-[#e5ddc4] dark:border-[#1f2433]">
      <div className="w-full max-w-[1180px] mx-auto px-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-[clamp(26px,4vw,38px)] font-bold leading-tight tracking-tight mb-2.5 text-stone-900 dark:text-[#e8ebf4]">
              {t('nav_plan')}
            </h2>
            <p className="text-stone-600 dark:text-[#8b93a8] max-w-[620px]">{t('plan_p')}</p>
          </div>
          <Link
            href="/plan"
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border border-[#dbd1b5] dark:border-[#1f2433] bg-[#fcfaf3] dark:bg-[#10131d] text-stone-800 dark:text-[#e8ebf4] hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-colors shrink-0"
          >
            <span>Open full planner</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Real Saved Plans Strip */}
        {(isSignedIn || plans.length > 1) && (
          <div className="mb-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {plans.map((p) => {
                const stats = computePlanStats(p.conceptIds, completedSlugs);
                const isActive = p.id === activePlanId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => switchPlan(p.id)}
                    className={`text-left bg-[#fcfaf3] dark:bg-[#10131d] border rounded-2xl p-4 shadow-2xs transition-colors cursor-pointer ${
                      isActive
                        ? 'border-brand-500 dark:border-[#7aa2ff]'
                        : 'border-[#dbd1b5] dark:border-[#1f2433] hover:border-brand-300 dark:hover:border-[#344060]'
                    }`}
                  >
                    <b className="text-stone-900 dark:text-[#e8ebf4] text-sm block truncate">
                      {p.name}
                    </b>
                    <div className="h-1.5 bg-[#e5ddc4] dark:bg-[#1f2433] rounded-md overflow-hidden my-2.5">
                      <i
                        className="block h-full bg-brand-600 dark:bg-[#7aa2ff]"
                        style={{ width: `${stats.pct}%` }}
                      />
                    </div>
                    <small className="text-xs text-stone-600 dark:text-[#8b93a8] tabular-nums">
                      {stats.doneCount}/{stats.totalCount} done ({stats.pct}%)
                    </small>
                  </button>
                );
              })}
              <Link
                href="/plan/new"
                className="bg-[#fcfaf3] dark:bg-[#10131d] border border-dashed border-[#dbd1b5] dark:border-[#1f2433] hover:border-brand-500 dark:hover:border-[#7aa2ff] rounded-2xl p-4 grid place-items-center text-brand-700 dark:text-[#7aa2ff] font-semibold text-sm min-h-[96px] transition-colors"
              >
                + New plan
              </Link>
            </div>
          </div>
        )}

        {/* Interactive Planner */}
        <div
          id="planner"
          className="scroll-mt-[calc(var(--header-height)+16px)] bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-7 shadow-2xs"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h3 className="text-base font-bold text-stone-900 dark:text-[#e8ebf4]">1 · {t('pk')}</h3>
              <span className="text-xs text-stone-500 dark:text-[#8b93a8]">
                {canonicalSelectedSet.size} selected
              </span>
            </div>

            {/* Search & Part Filter */}
            <div className="flex flex-col sm:flex-row gap-2 mb-3">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-stone-400 dark:text-[#8b93a8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search topics (e.g. ridge, attention, PCA)..."
                  aria-label="Search study topics"
                  className="w-full text-xs pl-8 pr-7 py-2 rounded-xl border border-[#dbd1b5] dark:border-[#1f2433] bg-white dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4] placeholder:text-stone-400 dark:placeholder:text-[#5c6480] focus:outline-none focus:border-brand-400 dark:focus:border-[#7aa2ff]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear topic search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 dark:text-[#8b93a8]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <select
                value={partFilter}
                onChange={(e) => setPartFilter(e.target.value)}
                aria-label="Filter topics by curriculum part"
                className="text-xs px-2.5 py-2 rounded-xl border border-[#dbd1b5] dark:border-[#1f2433] bg-white dark:bg-[#0b0e17] text-stone-800 dark:text-[#e8ebf4] dark:[color-scheme:dark]"
              >
                <option value="all">All Parts ({allTopics.length})</option>
                {partFilters.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-2 mt-2.5 mb-5 max-h-[210px] overflow-y-auto pr-1">
              {visibleTopics.length === 0 ? (
                <p className="text-xs text-stone-500 dark:text-[#8b93a8] py-2">
                  No topics matched &ldquo;{query}&rdquo;.
                </p>
              ) : (
                visibleTopics.map((topic) => {
                  const active = canonicalSelectedSet.has(topic.id);
                  const color = topic.accentColor;
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => togglePlanConcept(topic.id)}
                      style={{
                        borderColor: active ? color : isDark ? '#1f2433' : '#dbd1b5',
                        backgroundColor: active ? color : isDark ? 'transparent' : '#faf6eb',
                        color: active ? '#0a0c13' : isDark ? '#e8ebf4' : '#292524',
                      }}
                      className={`px-3 py-1.5 sm:py-1 rounded-full border text-xs transition-all cursor-pointer ${
                        active ? 'font-semibold shadow-2xs' : 'hover:border-brand-400'
                      }`}
                    >
                      {lang === 'bn' && topic.titleBn ? topic.titleBn : topic.title}
                    </button>
                  );
                })
              )}
            </div>

            <h3 className="text-base font-bold text-stone-900 dark:text-[#e8ebf4]">2 · {t('tl')}</h3>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3 mt-2.5 mb-4">
              <label className="text-xs text-stone-600 dark:text-[#8b93a8] flex flex-col gap-1">
                Start
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-white dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4] border border-[#dbd1b5] dark:border-[#1f2433] rounded-lg px-2.5 py-1.5 text-sm dark:[color-scheme:dark]"
                />
              </label>
              <label className="text-xs text-stone-600 dark:text-[#8b93a8] flex flex-col gap-1">
                Time
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="bg-white dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4] border border-[#dbd1b5] dark:border-[#1f2433] rounded-lg px-2.5 py-1.5 text-sm dark:[color-scheme:dark]"
                />
              </label>
              <label className="text-xs text-stone-600 dark:text-[#8b93a8] flex flex-col gap-1">
                Minutes
                <select
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  className="bg-white dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4] border border-[#dbd1b5] dark:border-[#1f2433] rounded-lg px-2.5 py-1.5 text-sm dark:[color-scheme:dark]"
                >
                  <option value="15">15</option>
                  <option value="20">20</option>
                  <option value="30">30</option>
                  <option value="45">45</option>
                  <option value="60">60</option>
                </select>
              </label>
            </div>

            <label className="text-xs text-stone-600 dark:text-[#8b93a8] flex flex-col gap-1">
              <span>
                Sessions per week: <b className="text-stone-900 dark:text-[#e8ebf4]">{sessionsPerWeek}</b>
              </span>
              <input
                type="range"
                min={1}
                max={7}
                value={sessionsPerWeek}
                onChange={(e) => setSessionsPerWeek(parseInt(e.target.value, 10))}
                className="w-full accent-brand-600 dark:accent-[#7aa2ff] mt-1 cursor-pointer"
              />
            </label>
          </div>

          <div>
            <h3 className="text-base font-bold text-stone-900 dark:text-[#e8ebf4]">3 · {t('sch')}</h3>
            <div className="mt-2 text-sm text-stone-600 dark:text-[#8b93a8] min-h-[22px] tabular-nums">
              {schedule.length > 0 ? (
                <>
                  <b className="text-brand-700 dark:text-[#7aa2ff]">{schedule.length}</b> sessions · ends{' '}
                  <b className="text-brand-700 dark:text-[#7aa2ff]">
                    {schedule[schedule.length - 1].date.toLocaleDateString(locale, dateFmt)}
                  </b>
                </>
              ) : (
                t('plan_pick_one')
              )}
            </div>

            <ol className="list-none max-h-[250px] overflow-y-auto my-3 divide-y divide-[#e5ddc4] dark:divide-[#1f2433]">
              {schedule.map((item) => {
                const title =
                  lang === 'bn' && item.topic.titleBn ? item.topic.titleBn : item.topic.title;
                return (
                  <li
                    key={item.id}
                    className="flex justify-between items-center gap-2 py-2 text-sm text-stone-800 dark:text-[#e8ebf4]"
                  >
                    <span>
                      {item.date.toLocaleDateString(locale, dateFmt)} ·{' '}
                      <small className="text-stone-500 dark:text-[#8b93a8]">{time}</small>
                    </span>
                    <span className="text-right font-medium">
                      <Link
                        href={item.topic.learnHref}
                        className="hover:text-brand-700 dark:hover:text-[#7aa2ff] transition-colors"
                      >
                        {title}
                      </Link>
                      {item.isPrereq && (
                        <em className="not-italic text-[11px] text-stone-600 dark:text-[#8b93a8] bg-[#faf6eb] dark:bg-transparent border border-[#dbd1b5] dark:border-[#1f2433] rounded-full px-2 ml-1.5">
                          prerequisite
                        </em>
                      )}
                    </span>
                  </li>
                );
              })}
            </ol>

            <button
              type="button"
              disabled={!schedule.length}
              onClick={downloadIcs}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm bg-brand-600 text-white hover:bg-brand-700 dark:bg-[#7aa2ff] dark:text-[#0a0c13] disabled:opacity-50 transition-all cursor-pointer"
            >
              {t('dl')}
            </button>
            <p className="text-xs text-stone-500 dark:text-[#8b93a8] mt-2.5 leading-relaxed">{t('ics_note')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
