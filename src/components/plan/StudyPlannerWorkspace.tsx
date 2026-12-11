'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  Layers,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useAppState } from '@/components/layout/AppStateContext';
import {
  CURATED_TRACKS,
  buildStudySchedule,
  computePlanStats,
  formatPlanMarkdown,
  generateIcsCalendar,
  getAllPlanTopics,
  getCanonicalPlanId,
  getPlanPartFilters,
  isTopicCompleted,
  searchPlanTopics,
  todayYmd,
  type PlanTopic,
} from '@/lib/planner';
import { toggleComplete, useCompletedSlugs } from '@/lib/progress';

const WEEKDAYS = [
  { day: 1, short: 'Mon' },
  { day: 2, short: 'Tue' },
  { day: 3, short: 'Wed' },
  { day: 4, short: 'Thu' },
  { day: 5, short: 'Fri' },
  { day: 6, short: 'Sat' },
  { day: 0, short: 'Sun' },
];

const DEFAULT_DAYS = [1, 3, 5];

function formatDuration(totalMinutes: number): string {
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function StudyPlannerWorkspace() {
  const {
    lang,
    plans,
    activePlan,
    activePlanId,
    switchPlan,
    renamePlan,
    deletePlan,
    selectedPlanIds,
    togglePlanConcept,
    setPlanConcepts,
    updatePlanSchedule,
  } = useAppState();
  const completedSlugs = useCompletedSlugs();

  const [query, setQuery] = useState('');
  const [partFilter, setPartFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | '3d' | 'selected'>('all');
  const [appendTracks, setAppendTracks] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [copiedMd, setCopiedMd] = useState(false);

  const allTopics = useMemo(() => getAllPlanTopics(), []);
  const partFilters = useMemo(() => getPlanPartFilters(), []);

  const startDate = activePlan.schedule?.startDate || todayYmd();
  const time = activePlan.schedule?.time || '20:00';
  const minutes = activePlan.schedule?.minutes || 20;
  const daysOfWeek =
    activePlan.schedule?.daysOfWeek && activePlan.schedule.daysOfWeek.length > 0
      ? activePlan.schedule.daysOfWeek
      : DEFAULT_DAYS;

  const canonicalSelectedSet = useMemo(
    () => new Set(selectedPlanIds.map(getCanonicalPlanId)),
    [selectedPlanIds]
  );

  const schedule = useMemo(
    () =>
      buildStudySchedule(selectedPlanIds, {
        startDate,
        daysOfWeek,
        completedSlugs,
      }),
    [selectedPlanIds, startDate, daysOfWeek, completedSlugs]
  );

  const prereqSet = useMemo(() => {
    const set = new Set<string>();
    for (const s of schedule) {
      if (s.isPrereq) set.add(s.id);
    }
    return set;
  }, [schedule]);

  const activeStats = useMemo(
    () => computePlanStats(selectedPlanIds, completedSlugs),
    [selectedPlanIds, completedSlugs]
  );

  const filteredTopics = useMemo(
    () =>
      searchPlanTopics(allTopics, {
        query,
        partSlug: partFilter,
        status: statusFilter,
        selectedIds: selectedPlanIds,
      }),
    [allTopics, query, partFilter, statusFilter, selectedPlanIds]
  );

  const groupedTopics = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        partTitle: string;
        partIcon: string;
        chapterTitle: string;
        accent: string;
        topics: PlanTopic[];
      }
    >();

    for (const topic of filteredTopics) {
      const chTitle = topic.chapterTitle || 'Core Concepts';
      const key = `${topic.partSlug}::${chTitle}`;
      const existing = map.get(key);
      if (existing) {
        existing.topics.push(topic);
      } else {
        map.set(key, {
          key,
          partTitle: topic.partTitle,
          partIcon: topic.partIcon,
          chapterTitle: chTitle,
          accent: topic.accentColor,
          topics: [topic],
        });
      }
    }
    return Array.from(map.values());
  }, [filteredTopics]);

  const counts = useMemo(() => {
    let live = 0;
    let threeD = 0;
    const byPart: Record<string, number> = {};
    for (const topic of allTopics) {
      if (topic.isLive) live++;
      if (topic.has3D) threeD++;
      byPart[topic.partSlug] = (byPart[topic.partSlug] || 0) + 1;
    }
    return {
      all: allTopics.length,
      live,
      threeD,
      selected: canonicalSelectedSet.size,
      byPart,
    };
  }, [allTopics, canonicalSelectedSet.size]);

  const nextSession = useMemo(
    () => schedule.find((s) => !s.isDone) ?? schedule[0],
    [schedule]
  );

  const allCompleted = schedule.length > 0 && schedule.every((s) => s.isDone);

  const toggleWeekday = (day: number) => {
    const exists = daysOfWeek.includes(day);
    if (exists && daysOfWeek.length <= 1) return;
    const next = exists ? daysOfWeek.filter((d) => d !== day) : [...daysOfWeek, day];
    updatePlanSchedule({ daysOfWeek: next, sessionsPerWeek: next.length });
  };

  const handleApplyTrack = (topicIds: string[]) => {
    if (appendTracks) {
      setPlanConcepts([...selectedPlanIds, ...topicIds]);
    } else {
      setPlanConcepts(topicIds);
    }
  };

  const handleAddGroup = (topics: PlanTopic[]) => {
    setPlanConcepts([...selectedPlanIds, ...topics.map((t) => t.id)]);
  };

  const handleStartRename = (id: string, currentName: string) => {
    setEditingPlanId(id);
    setEditingName(currentName);
  };

  const handleCommitRename = () => {
    if (editingPlanId && editingName.trim()) {
      renamePlan(editingPlanId, editingName);
    }
    setEditingPlanId(null);
    setEditingName('');
  };

  const handleDownloadIcs = () => {
    if (!schedule.length) return;
    const ics = generateIcsCalendar(activePlan.name, schedule, time, minutes);
    const blob = new Blob([ics], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activePlan.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'mltheta-study-plan'}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopyMarkdown = async () => {
    if (!schedule.length) return;
    const md = formatPlanMarkdown(activePlan.name, schedule, time, locale);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const locale = lang === 'bn' ? 'bn-BD' : 'en-US';
  const dateFmt: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' };

  return (
    <div className="py-6 sm:py-8">
      <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-6 space-y-5">
        {/* Compact Top Workspace Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#e5ddc4] dark:border-[#1f2433]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-[#8b93a8] mb-1">
              <Link
                href="/"
                className="hover:text-brand-700 dark:hover:text-[#7aa2ff] transition-colors"
              >
                Home
              </Link>
              <span>/</span>
              <span className="font-semibold text-stone-800 dark:text-[#e8ebf4]">Study Planner</span>
            </div>
            <div className="flex items-baseline gap-3 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900 dark:text-[#e8ebf4]">
                Study Planner
              </h1>
              <span className="text-xs sm:text-sm text-stone-600 dark:text-[#8b93a8]">
                {allTopics.length} curriculum topics · auto-prerequisite scheduling · calendar sync
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/learn"
              className="px-3.5 py-2 rounded-full text-xs font-semibold border border-[#dbd1b5] dark:border-[#1f2433] bg-[#fcfaf3] dark:bg-[#10131d] text-stone-700 dark:text-[#c9d1e6] hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-colors"
            >
              Curriculum directory
            </Link>
            <Link
              href="/plan/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-brand-600 text-white hover:bg-brand-700 dark:bg-[#7aa2ff] dark:text-[#0a0c13] transition-colors shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New plan</span>
            </Link>
          </div>
        </div>

        {/* Desktop 3-Column Workspace: Left Rail | Center Catalog | Right Sticky Schedule */}
        <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)_370px] xl:grid-cols-[260px_minmax(0,1fr)_390px] gap-5 items-start">
          {/* LEFT RAIL: Plans, Filters, Parts, Curated Tracks */}
          <aside className="space-y-4 lg:sticky lg:top-[calc(var(--header-height)+16px)] lg:max-h-[calc(100vh-var(--header-height)-32px)] lg:overflow-y-auto lg:pr-1">
            {/* Plans Card */}
            <div className="rounded-2xl border border-[#dbd1b5] dark:border-[#1f2433] bg-[#fcfaf3] dark:bg-[#10131d] p-3.5 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-[#8b93a8]">
                  Your Plans ({plans.length})
                </h2>
                <Link
                  href="/plan/new"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 dark:text-[#7aa2ff] hover:underline"
                >
                  <Plus className="w-3 h-3" />
                  <span>New</span>
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                {plans.map((plan) => {
                  const isActive = plan.id === activePlanId;
                  const stats = computePlanStats(plan.conceptIds, completedSlugs);
                  const isEditing = editingPlanId === plan.id;

                  return (
                    <div
                      key={plan.id}
                      onClick={() => {
                        if (!isEditing) switchPlan(plan.id);
                      }}
                      className={`rounded-xl border p-2.5 transition-all cursor-pointer ${
                        isActive
                          ? 'bg-white dark:bg-[#151b2c] border-brand-500 dark:border-[#7aa2ff] ring-1 ring-brand-500/20 dark:ring-[#7aa2ff]/20'
                          : 'bg-[#f8f4e6]/70 dark:bg-[#0d1018] border-[#e5ddc4] dark:border-[#1b2030] hover:border-brand-300 dark:hover:border-[#344060]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        {isEditing ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              handleCommitRename();
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="flex-1"
                          >
                            <input
                              type="text"
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              onBlur={handleCommitRename}
                              autoFocus
                              className="w-full text-xs font-bold px-2 py-0.5 rounded border border-brand-400 dark:border-[#7aa2ff] bg-white dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4] focus:outline-none"
                            />
                          </form>
                        ) : (
                          <div className="flex items-center gap-1.5 min-w-0 flex-1">
                            {isActive && (
                              <span className="w-1.5 h-1.5 rounded-full bg-brand-600 dark:bg-[#7aa2ff] shrink-0" />
                            )}
                            <span className="text-xs font-bold text-stone-900 dark:text-[#e8ebf4] truncate">
                              {plan.name}
                            </span>
                          </div>
                        )}

                        <div
                          className="flex items-center gap-0.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => handleStartRename(plan.id, plan.name)}
                            title="Rename plan"
                            aria-label={`Rename ${plan.name}`}
                            className="p-1 rounded text-stone-400 dark:text-[#6f7891] hover:text-stone-700 dark:hover:text-[#e8ebf4]"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          {plans.length > 1 && (
                            <button
                              type="button"
                              onClick={() => deletePlan(plan.id)}
                              title="Delete plan"
                              aria-label={`Delete ${plan.name}`}
                              className="p-1 rounded text-stone-400 dark:text-[#6f7891] hover:text-red-600 dark:hover:text-red-400"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="h-1 bg-[#e5ddc4] dark:bg-[#1f2433] rounded-full overflow-hidden my-1.5">
                        <div
                          className="h-full bg-brand-600 dark:bg-[#7aa2ff] rounded-full transition-all"
                          style={{ width: `${stats.pct}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-[#8b93a8] tabular-nums">
                        <span>
                          {stats.doneCount}/{stats.totalCount} ({stats.pct}%)
                        </span>
                        <span>~{formatDuration(stats.totalMinutes)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Curriculum Parts Vertical Filter (Desktop) */}
            <div className="rounded-2xl border border-[#dbd1b5] dark:border-[#1f2433] bg-[#fcfaf3] dark:bg-[#10131d] p-3.5 shadow-2xs space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-[#8b93a8]">
                Curriculum Parts
              </h2>
              <div className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible pb-1 lg:pb-0">
                <button
                  type="button"
                  onClick={() => setPartFilter('all')}
                  className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    partFilter === 'all'
                      ? 'bg-stone-900 dark:bg-[#7aa2ff] text-white dark:text-[#0a0c13] font-semibold'
                      : 'text-stone-700 dark:text-[#c9d1e6] hover:bg-[#efe7d2] dark:hover:bg-[#171d2e]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 shrink-0" />
                    <span>All Parts</span>
                  </span>
                  <span className="text-[11px] opacity-75 tabular-nums">{counts.all}</span>
                </button>

                {partFilters.map((p) => {
                  const active = partFilter === p.slug;
                  return (
                    <button
                      key={p.slug}
                      type="button"
                      onClick={() => setPartFilter(p.slug)}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'bg-brand-600 text-white font-semibold'
                          : 'text-stone-700 dark:text-[#c9d1e6] hover:bg-[#efe7d2] dark:hover:bg-[#171d2e]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: active ? '#fff' : p.accent }}
                        />
                        <span className="truncate">{p.title}</span>
                      </span>
                      <span className="text-[11px] opacity-75 tabular-nums shrink-0">
                        {counts.byPart[p.slug] ?? 0}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Curated Tracks */}
            <div className="rounded-2xl border border-[#dbd1b5] dark:border-[#1f2433] bg-[#fcfaf3] dark:bg-[#10131d] p-3.5 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-[#8b93a8]">
                  <Sparkles className="w-3.5 h-3.5 text-brand-600 dark:text-[#7aa2ff]" />
                  <span>Quick tracks</span>
                </span>
                <label className="inline-flex items-center gap-1 text-[11px] text-stone-600 dark:text-[#8b93a8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={appendTracks}
                    onChange={(e) => setAppendTracks(e.target.checked)}
                    className="rounded accent-brand-600 dark:accent-[#7aa2ff]"
                  />
                  <span>Append</span>
                </label>
              </div>
              <div className="flex flex-wrap lg:flex-col gap-1.5">
                {CURATED_TRACKS.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    title={track.description}
                    onClick={() => handleApplyTrack(track.topicIds)}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[#e5ddc4] dark:border-[#1d2336] bg-white/80 dark:bg-[#0d1018] text-stone-800 dark:text-[#e8ebf4] hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-colors cursor-pointer text-left"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: track.accent }}
                      />
                      <span className="truncate">{lang === 'bn' ? track.nameBn : track.name}</span>
                    </span>
                    <span className="text-[10px] text-stone-400 dark:text-[#6f7891] shrink-0 tabular-nums">
                      {track.topicIds.length}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* CENTER COLUMN: Next Up + Search + Scrollable 2-Column Curriculum Topic Grid */}
          <main className="min-w-0 space-y-4 lg:space-y-0 lg:gap-4 lg:sticky lg:top-[calc(var(--header-height)+16px)] lg:max-h-[calc(100vh-var(--header-height)-32px)] lg:flex lg:flex-col">
            {/* Next Up Compact Focus Strip */}
            {schedule.length > 0 && nextSession && (
              <section className="shrink-0 rounded-2xl border border-[#dbd1b5] dark:border-[#1f2433] bg-[#fcfaf3] dark:bg-[#10131d] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-2xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6] dark:bg-[#151a29]"
                    aria-hidden="true"
                  >
                    {allCompleted ? '🎉' : nextSession.topic.partIcon}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap text-[11px]">
                      <span className="font-bold uppercase tracking-wider text-brand-700 dark:text-[#7aa2ff]">
                        {allCompleted ? 'Plan Complete' : 'Next up'}
                      </span>
                      <span className="text-stone-500 dark:text-[#8b93a8]">
                        · {nextSession.date.toLocaleDateString(locale, dateFmt)} at {time}
                      </span>
                    </div>
                    <h2 className="text-sm sm:text-base font-bold text-stone-900 dark:text-[#e8ebf4] truncate">
                      {allCompleted
                        ? `All ${schedule.length} topics in "${activePlan.name}" completed!`
                        : lang === 'bn' && nextSession.topic.titleBn
                        ? nextSession.topic.titleBn
                        : nextSession.topic.title}
                    </h2>
                  </div>
                </div>

                {!allCompleted && (
                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    {nextSession.topic.tocSlug && (
                      <button
                        type="button"
                        onClick={() => toggleComplete(nextSession.topic.tocSlug!)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border border-[#dbd1b5] dark:border-[#283044] bg-[#f8f4e6] dark:bg-[#161b29] text-stone-800 dark:text-[#e8ebf4] hover:border-emerald-500 transition-colors cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Done</span>
                      </button>
                    )}
                    {nextSession.topic.simHref && (
                      <Link
                        href={nextSession.topic.simHref}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border border-[#dbd1b5] dark:border-[#283044] bg-white dark:bg-[#161b29] text-stone-800 dark:text-[#e8ebf4] hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-colors"
                      >
                        <Box className="w-3.5 h-3.5" />
                        <span>3D</span>
                      </Link>
                    )}
                    <Link
                      href={nextSession.topic.learnHref}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-brand-600 text-white hover:bg-brand-700 dark:bg-[#7aa2ff] dark:text-[#0a0c13] transition-colors"
                    >
                      <span>Start</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </section>
            )}

            {/* Search & Status Toolbar */}
            <div className="shrink-0 rounded-2xl border border-[#dbd1b5] dark:border-[#1f2433] bg-[#fcfaf3] dark:bg-[#10131d] p-4 shadow-2xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-stone-400 dark:text-[#8b93a8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search topics, chapters, or keywords (e.g. ridge, attention, PCA, RAG)..."
                    aria-label="Search curriculum topics"
                    className="w-full text-sm pl-10 pr-9 py-2 rounded-xl border border-[#ded5bd] dark:border-[#1f2433] bg-white dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4] placeholder:text-stone-400 dark:placeholder:text-[#5c6480] focus:outline-none focus:ring-2 focus:ring-brand-400 dark:focus:ring-[#7aa2ff]"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear topic search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 dark:text-[#8b93a8] hover:text-stone-700 dark:hover:text-[#e8ebf4]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {canonicalSelectedSet.size > 0 && (
                  <button
                    type="button"
                    onClick={() => setPlanConcepts([])}
                    className="self-start sm:self-auto px-3 py-2 rounded-xl text-xs font-semibold border border-[#e5ddc4] dark:border-[#1f2433] text-stone-600 dark:text-[#8b93a8] hover:text-red-600 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-800 transition-colors cursor-pointer shrink-0"
                  >
                    Clear selected ({canonicalSelectedSet.size})
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: `All (${counts.all})` },
                      { id: 'live', label: `Live (${counts.live})` },
                      { id: '3d', label: `3D (${counts.threeD})` },
                      { id: 'selected', label: `In plan (${counts.selected})` },
                    ] as const
                  ).map((tab) => {
                    const active = statusFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStatusFilter(tab.id)}
                        className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-stone-900 dark:bg-[#7aa2ff] text-white dark:text-[#0a0c13] border-stone-900 dark:border-[#7aa2ff]'
                            : 'bg-[#f8f4e6] dark:bg-[#141926] text-stone-700 dark:text-[#c9d1e6] border-[#ded5bd] dark:border-[#1f2433] hover:border-brand-400 dark:hover:border-[#344060]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-[#8b93a8]">
                  <span>
                    Showing <strong className="text-stone-900 dark:text-[#e8ebf4]">{filteredTopics.length}</strong>
                  </span>
                  {(query || partFilter !== 'all' || statusFilter !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setPartFilter('all');
                        setStatusFilter('all');
                      }}
                      className="font-semibold text-brand-700 dark:text-[#7aa2ff] hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Scrollable 2-Column Desktop Grouped Curriculum Grid */}
            <div className="max-h-[580px] lg:max-h-none lg:flex-1 lg:min-h-[260px] overflow-y-auto pr-1.5">
              {groupedTopics.length === 0 ? (
                <div className="rounded-2xl border border-[#dbd1b5] dark:border-[#1f2433] bg-[#fcfaf3] dark:bg-[#10131d] p-10 text-center">
                  <p className="text-sm font-semibold text-stone-800 dark:text-[#e8ebf4]">
                    No topics matched your search or filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setPartFilter('all');
                      setStatusFilter('all');
                    }}
                    className="mt-3 px-4 py-1.5 rounded-full text-xs font-semibold bg-brand-600 text-white dark:bg-[#7aa2ff] dark:text-[#0a0c13] cursor-pointer"
                  >
                    Show all topics
                  </button>
                </div>
              ) : (
                <div className="space-y-4 pb-1">
                  {groupedTopics.map((group) => (
                  <section
                    key={group.key}
                    className="rounded-2xl border border-[#dbd1b5] dark:border-[#1f2433] bg-[#fcfaf3] dark:bg-[#10131d] overflow-hidden shadow-2xs"
                  >
                    <div className="px-4 py-2.5 bg-[#f5eed7]/85 dark:bg-[#141926] border-b border-[#e5ddc4] dark:border-[#1f2433] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: group.accent }}
                        />
                        <span className="text-xs font-semibold text-stone-500 dark:text-[#8b93a8] truncate">
                          {group.partTitle}
                        </span>
                        <span className="text-stone-400 dark:text-[#5c6480] text-xs">/</span>
                        <h3 className="text-xs sm:text-sm font-bold text-stone-900 dark:text-[#e8ebf4] truncate">
                          {group.chapterTitle}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddGroup(group.topics)}
                        className="text-xs font-semibold text-brand-700 dark:text-[#7aa2ff] hover:underline shrink-0 cursor-pointer"
                      >
                        + Add chapter ({group.topics.length})
                      </button>
                    </div>

                    <div className="p-3 grid grid-cols-1 md:grid-cols-2 gap-2.5 bg-[#faf6eb]/50 dark:bg-[#0c0f17]">
                      {group.topics.map((topic) => {
                        const isSelected = canonicalSelectedSet.has(topic.id);
                        const isPrereq = !isSelected && prereqSet.has(topic.id);
                        const isDone = isTopicCompleted(topic, completedSlugs);

                        return (
                          <div
                            key={topic.id}
                            className={`group rounded-xl border p-3 flex items-start justify-between gap-2 transition-all ${
                              isSelected
                                ? 'bg-white dark:bg-[#161e33] border-brand-500 dark:border-[#7aa2ff] shadow-2xs'
                                : isPrereq
                                ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-300 dark:border-amber-700/50'
                                : 'bg-white/85 dark:bg-[#10131d] border-[#e5ddc4] dark:border-[#1d2334] hover:border-brand-300 dark:hover:border-[#344060]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => togglePlanConcept(topic.id)}
                              className="flex items-start gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                            >
                              <span
                                className={`mt-0.5 w-[18px] h-[18px] rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                  isSelected
                                    ? 'border-transparent text-white dark:text-[#0a0c13]'
                                    : isPrereq
                                    ? 'border-amber-400 dark:border-amber-500/60 text-amber-600 dark:text-amber-300'
                                    : 'border-[#cfc3a3] dark:border-[#2c344d]'
                                }`}
                                style={{
                                  backgroundColor: isSelected ? topic.accentColor : 'transparent',
                                }}
                              >
                                {isSelected ? (
                                  <Check className="w-3 h-3 stroke-[3]" />
                                ) : isPrereq ? (
                                  <span className="text-[9px] font-bold">P</span>
                                ) : null}
                              </span>

                              <div className="min-w-0 flex-1">
                                <div className="text-xs sm:text-[13px] font-semibold text-stone-900 dark:text-[#e8ebf4] leading-snug">
                                  {lang === 'bn' && topic.titleBn ? topic.titleBn : topic.title}
                                </div>
                                <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                                  <span
                                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                                      topic.isLive
                                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                        : 'bg-stone-200/70 dark:bg-[#1c2233] text-stone-500 dark:text-[#8b93a8]'
                                    }`}
                                  >
                                    {topic.isLive ? 'Live' : 'Soon'}
                                  </span>
                                  {topic.has3D && (
                                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-brand-50 dark:bg-[#1a2238] text-brand-700 dark:text-[#7aa2ff] border border-brand-200 dark:border-[#2c385c]">
                                      3D
                                    </span>
                                  )}
                                  {isPrereq && (
                                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300">
                                      prereq
                                    </span>
                                  )}
                                  {isDone && (
                                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                                      <CheckCircle2 className="w-3 h-3" />
                                      Done
                                    </span>
                                  )}
                                  <span className="inline-flex items-center gap-0.5 text-[10px] text-stone-400 dark:text-[#6f7891] tabular-nums ml-auto">
                                    <Clock className="w-2.5 h-2.5" />
                                    {topic.estimatedMinutes}m
                                  </span>
                                </div>
                              </div>
                            </button>

                            <Link
                              href={topic.learnHref}
                              title={`Open ${topic.title}`}
                              aria-label={`Open ${topic.title}`}
                              className="p-1 rounded-lg text-stone-400 dark:text-[#6f7891] hover:text-brand-700 dark:hover:text-[#7aa2ff] hover:bg-[#efe7d2] dark:hover:bg-[#1d2336] shrink-0"
                            >
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}
            </div>
          </main>

          {/* RIGHT STICKY SIDEBAR: Schedule Builder & Live Timeline */}
          <aside className="bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4 lg:space-y-0 lg:gap-4 lg:sticky lg:top-[calc(var(--header-height)+16px)] lg:max-h-[calc(100vh-var(--header-height)-32px)] lg:flex lg:flex-col">
            <div className="flex items-center justify-between gap-2 shrink-0">
              <div>
                <h2 className="text-base font-bold text-stone-900 dark:text-[#e8ebf4]">
                  Schedule & Timeline
                </h2>
                <p className="text-[11px] text-stone-500 dark:text-[#8b93a8] truncate">
                  {activePlan.name}
                  {prereqSet.size > 0 ? ` · +${prereqSet.size} prereqs` : ''}
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#f5eed7] dark:bg-[#161c2e] text-brand-700 dark:text-[#7aa2ff] tabular-nums shrink-0">
                {activeStats.doneCount}/{activeStats.totalCount}
              </span>
            </div>

            {/* Schedule Config Controls */}
            <div className="rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6]/70 dark:bg-[#0d1018] p-3 space-y-3 shrink-0">
              <div className="grid grid-cols-3 gap-2">
                <label className="text-[11px] text-stone-600 dark:text-[#8b93a8] flex flex-col gap-1">
                  <span className="font-semibold">Start</span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => updatePlanSchedule({ startDate: e.target.value })}
                    className="bg-white dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4] border border-[#dbd1b5] dark:border-[#1f2433] rounded-lg px-2 py-1 text-xs dark:[color-scheme:dark]"
                  />
                </label>
                <label className="text-[11px] text-stone-600 dark:text-[#8b93a8] flex flex-col gap-1">
                  <span className="font-semibold">Time</span>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => updatePlanSchedule({ time: e.target.value })}
                    className="bg-white dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4] border border-[#dbd1b5] dark:border-[#1f2433] rounded-lg px-2 py-1 text-xs dark:[color-scheme:dark]"
                  />
                </label>
                <label className="text-[11px] text-stone-600 dark:text-[#8b93a8] flex flex-col gap-1">
                  <span className="font-semibold">Length</span>
                  <select
                    value={String(minutes)}
                    onChange={(e) => updatePlanSchedule({ minutes: parseInt(e.target.value, 10) })}
                    className="bg-white dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4] border border-[#dbd1b5] dark:border-[#1f2433] rounded-lg px-2 py-1 text-xs dark:[color-scheme:dark]"
                  >
                    <option value="15">15m</option>
                    <option value="20">20m</option>
                    <option value="30">30m</option>
                    <option value="45">45m</option>
                    <option value="60">60m</option>
                  </select>
                </label>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] text-stone-600 dark:text-[#8b93a8] mb-1">
                  <span className="font-semibold">Study days</span>
                  <span className="tabular-nums">{daysOfWeek.length}d/wk</span>
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {WEEKDAYS.map((wd) => {
                    const active = daysOfWeek.includes(wd.day);
                    return (
                      <button
                        key={wd.day}
                        type="button"
                        onClick={() => toggleWeekday(wd.day)}
                        className={`py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-brand-600 text-white border-brand-600 dark:bg-[#7aa2ff] dark:text-[#0a0c13] dark:border-[#7aa2ff]'
                            : 'bg-white dark:bg-[#10131d] text-stone-600 dark:text-[#8b93a8] border-[#dbd1b5] dark:border-[#1f2433] hover:border-brand-400'
                        }`}
                      >
                        {wd.short}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Summary Stats Strip */}
            <div className="grid grid-cols-3 gap-2 text-center shrink-0">
              <div className="rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6]/50 dark:bg-[#0d1018] py-2 px-1.5">
                <div className="text-sm font-extrabold text-stone-900 dark:text-[#e8ebf4] tabular-nums">
                  {schedule.length}
                </div>
                <div className="text-[10px] text-stone-500 dark:text-[#8b93a8]">Sessions</div>
              </div>
              <div className="rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6]/50 dark:bg-[#0d1018] py-2 px-1.5">
                <div className="text-sm font-extrabold text-stone-900 dark:text-[#e8ebf4] tabular-nums">
                  {formatDuration(activeStats.totalMinutes)}
                </div>
                <div className="text-[10px] text-stone-500 dark:text-[#8b93a8]">Reading</div>
              </div>
              <div className="rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6]/50 dark:bg-[#0d1018] py-2 px-1.5">
                <div className="text-xs font-extrabold text-brand-700 dark:text-[#7aa2ff] tabular-nums truncate mt-0.5">
                  {schedule.length > 0
                    ? schedule[schedule.length - 1].date.toLocaleDateString(locale, {
                        month: 'short',
                        day: 'numeric',
                      })
                    : '—'}
                </div>
                <div className="text-[10px] text-stone-500 dark:text-[#8b93a8]">Finishes</div>
              </div>
            </div>

            {/* Scrollable Timeline */}
            <div className="lg:flex-1 lg:min-h-[160px] overflow-y-auto">
              {schedule.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#dbd1b5] dark:border-[#242a3d] p-6 text-center text-xs text-stone-500 dark:text-[#8b93a8]">
                  <Calendar className="w-5 h-5 mx-auto mb-1.5 opacity-60" />
                  <p className="font-semibold text-stone-700 dark:text-[#c9d1e6]">
                    No sessions scheduled
                  </p>
                  <p className="mt-0.5">Select topics or a quick track to build your timeline.</p>
                </div>
              ) : (
                <ol className="list-none divide-y divide-[#eae2cc] dark:divide-[#1a1f2e] border border-[#e5ddc4] dark:border-[#1f2433] rounded-xl bg-white/80 dark:bg-[#0d1018]">
                  {schedule.map((item, idx) => {
                    const title =
                      lang === 'bn' && item.topic.titleBn ? item.topic.titleBn : item.topic.title;
                    return (
                      <li
                        key={item.id}
                        className={`p-2.5 flex items-center justify-between gap-2 transition-colors ${
                          item.isDone ? 'bg-emerald-50/45 dark:bg-emerald-950/20' : ''
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-[10px] text-stone-500 dark:text-[#8b93a8] tabular-nums">
                            <span className="font-bold text-stone-700 dark:text-[#c9d1e6]">
                              #{idx + 1}
                            </span>
                            <span>·</span>
                            <span>{item.date.toLocaleDateString(locale, dateFmt)}</span>
                            <span>·</span>
                            <span>{time}</span>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: item.topic.accentColor }}
                            />
                            <Link
                              href={item.topic.learnHref}
                              className={`text-xs font-semibold hover:text-brand-700 dark:hover:text-[#7aa2ff] transition-colors truncate max-w-[200px] ${
                                item.isDone
                                  ? 'line-through text-stone-500 dark:text-[#6f7891]'
                                  : 'text-stone-900 dark:text-[#e8ebf4]'
                              }`}
                            >
                              {title}
                            </Link>
                            {item.isPrereq && (
                              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-medium bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300">
                                prereq
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {item.topic.tocSlug && (
                            <button
                              type="button"
                              onClick={() => toggleComplete(item.topic.tocSlug!)}
                              title={item.isDone ? 'Mark incomplete' : 'Mark done'}
                              aria-label={item.isDone ? `Unmark ${title}` : `Mark ${title} done`}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-colors cursor-pointer ${
                                item.isDone
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-[#f8f4e6] dark:bg-[#161b29] text-stone-700 dark:text-[#c9d1e6] border-[#dbd1b5] dark:border-[#283044] hover:border-emerald-500'
                              }`}
                            >
                              {item.isDone ? '✓ Done' : 'Done'}
                            </button>
                          )}
                          {!item.isPrereq && (
                            <button
                              type="button"
                              onClick={() => togglePlanConcept(item.id)}
                              title="Remove from plan"
                              aria-label={`Remove ${title} from plan`}
                              className="p-1 rounded text-stone-400 dark:text-[#6f7891] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            {/* Pinned Export Actions */}
            <div className="space-y-2 pt-2 border-t border-[#e5ddc4] dark:border-[#1f2433] shrink-0">
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!schedule.length}
                  onClick={handleDownloadIcs}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full font-semibold text-xs bg-brand-600 text-white hover:bg-brand-700 dark:bg-[#7aa2ff] dark:text-[#0a0c13] disabled:opacity-50 transition-all cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export .ics</span>
                </button>
                <button
                  type="button"
                  disabled={!schedule.length}
                  onClick={handleCopyMarkdown}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full font-semibold text-xs border border-[#dbd1b5] dark:border-[#283044] bg-[#f8f4e6] dark:bg-[#161b29] text-stone-800 dark:text-[#e8ebf4] hover:border-brand-400 dark:hover:border-[#7aa2ff] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedMd ? 'Copied!' : 'Markdown'}</span>
                </button>
              </div>
              <p className="text-[11px] text-stone-500 dark:text-[#8b93a8] leading-snug">
                Includes 10-min reminders & lesson links for Google/Apple Calendar.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
