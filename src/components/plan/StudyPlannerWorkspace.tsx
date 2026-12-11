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

  // Group filtered topics by Part -> Chapter for clean browsing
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
    for (const topic of allTopics) {
      if (topic.isLive) live++;
      if (topic.has3D) threeD++;
    }
    return {
      all: allTopics.length,
      live,
      threeD,
      selected: canonicalSelectedSet.size,
    };
  }, [allTopics, canonicalSelectedSet.size]);

  const nextSession = useMemo(
    () => schedule.find((s) => !s.isDone) ?? schedule[0],
    [schedule]
  );

  const allCompleted = schedule.length > 0 && schedule.every((s) => s.isDone);

  const toggleWeekday = (day: number) => {
    const exists = daysOfWeek.includes(day);
    if (exists && daysOfWeek.length <= 1) return; // keep at least 1 study day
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
    <div className="py-8 sm:py-12">
      <div className="w-full max-w-[1220px] mx-auto px-4 sm:px-6 space-y-7">
        {/* Top Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Link
              href="/"
              className="text-xs font-medium text-stone-500 dark:text-[#8b93a8] hover:text-brand-700 dark:hover:text-[#7aa2ff] transition-colors"
            >
              ← Back to home
            </Link>
            <h1 className="text-[clamp(28px,4vw,40px)] font-extrabold tracking-tight text-stone-900 dark:text-[#e8ebf4] mt-1">
              Study Planner
            </h1>
            <p className="text-sm text-stone-600 dark:text-[#8b93a8] max-w-[650px] mt-1">
              Search all {allTopics.length} topics across the curriculum, auto-schedule prerequisites,
              track completion, and export your study calendar.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <Link
              href="/learn"
              className="px-4 py-2 rounded-full text-xs font-semibold border border-[#dbd1b5] dark:border-[#1f2433] bg-[#fcfaf3] dark:bg-[#10131d] text-stone-700 dark:text-[#c9d1e6] hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-colors"
            >
              Browse curriculum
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

        {/* Saved Plans Switcher Strip (Real plans + real completion progress) */}
        <section aria-label="Your study plans">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
                  className={`group rounded-2xl border p-4 transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white dark:bg-[#141928] border-brand-500 dark:border-[#7aa2ff] ring-1 ring-brand-500/30 dark:ring-[#7aa2ff]/30 shadow-xs'
                      : 'bg-[#fcfaf3] dark:bg-[#10131d] border-[#dbd1b5] dark:border-[#1f2433] hover:border-brand-300 dark:hover:border-[#344060]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleCommitRename();
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="flex-1 flex items-center gap-1.5"
                      >
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onBlur={handleCommitRename}
                          autoFocus
                          className="w-full text-sm font-bold px-2 py-0.5 rounded-lg border border-brand-400 dark:border-[#7aa2ff] bg-white dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4] focus:outline-none"
                        />
                      </form>
                    ) : (
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          {isActive && (
                            <span className="w-2 h-2 rounded-full bg-brand-600 dark:bg-[#7aa2ff] shrink-0" />
                          )}
                          <h2 className="text-sm font-bold text-stone-900 dark:text-[#e8ebf4] truncate">
                            {plan.name}
                          </h2>
                        </div>
                      </div>
                    )}

                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => handleStartRename(plan.id, plan.name)}
                        title="Rename plan"
                        aria-label={`Rename ${plan.name}`}
                        className="p-1 rounded-lg text-stone-400 dark:text-[#6f7891] hover:text-stone-700 dark:hover:text-[#e8ebf4] hover:bg-[#efe7d2] dark:hover:bg-[#1d2336]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {plans.length > 1 && (
                        <button
                          type="button"
                          onClick={() => deletePlan(plan.id)}
                          title="Delete plan"
                          aria-label={`Delete ${plan.name}`}
                          className="p-1 rounded-lg text-stone-400 dark:text-[#6f7891] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="h-1.5 bg-[#e5ddc4] dark:bg-[#1f2433] rounded-full overflow-hidden my-2.5">
                    <div
                      className="h-full bg-brand-600 dark:bg-[#7aa2ff] rounded-full transition-all"
                      style={{ width: `${stats.pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-stone-600 dark:text-[#8b93a8] tabular-nums">
                    <span>
                      {stats.doneCount}/{stats.totalCount} done ({stats.pct}%)
                    </span>
                    <span>~{formatDuration(stats.totalMinutes)}</span>
                  </div>
                </div>
              );
            })}

            <Link
              href="/plan/new"
              className="bg-[#fcfaf3]/70 dark:bg-[#10131d]/70 border border-dashed border-[#cfc3a3] dark:border-[#2a3147] hover:border-brand-500 dark:hover:border-[#7aa2ff] rounded-2xl p-4 flex flex-col items-center justify-center gap-1 text-brand-700 dark:text-[#7aa2ff] font-semibold text-sm min-h-[96px] transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Create another plan</span>
            </Link>
          </div>
        </section>

        {/* Next Up Actionable Focus Banner */}
        {schedule.length > 0 && nextSession && (
          <section className="rounded-2xl border border-[#dbd1b5] dark:border-[#1f2433] bg-[#fcfaf3] dark:bg-[#10131d] p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs">
            <div className="flex items-start gap-3.5 min-w-0">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6] dark:bg-[#151a29]"
                aria-hidden="true"
              >
                {allCompleted ? '🎉' : nextSession.topic.partIcon}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand-700 dark:text-[#7aa2ff]">
                    {allCompleted ? 'Plan Complete' : 'Next up in your plan'}
                  </span>
                  <span className="text-xs text-stone-500 dark:text-[#8b93a8]">
                    · {nextSession.date.toLocaleDateString(locale, dateFmt)} at {time}
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-[#e8ebf4] truncate mt-0.5">
                  {allCompleted
                    ? `All ${schedule.length} topics in "${activePlan.name}" completed!`
                    : lang === 'bn' && nextSession.topic.titleBn
                    ? nextSession.topic.titleBn
                    : nextSession.topic.title}
                </h2>
                {!allCompleted && (
                  <p className="text-xs text-stone-600 dark:text-[#8b93a8] mt-0.5">
                    {nextSession.topic.partTitle}
                    {nextSession.topic.chapterTitle ? ` · ${nextSession.topic.chapterTitle}` : ''} · ~
                    {nextSession.topic.estimatedMinutes} min
                  </p>
                )}
              </div>
            </div>

            {!allCompleted && (
              <div className="flex items-center gap-2 flex-wrap shrink-0">
                {nextSession.topic.tocSlug && (
                  <button
                    type="button"
                    onClick={() => toggleComplete(nextSession.topic.tocSlug!)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border border-[#dbd1b5] dark:border-[#283044] bg-[#f8f4e6] dark:bg-[#161b29] text-stone-800 dark:text-[#e8ebf4] hover:border-emerald-500 transition-colors cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Mark done</span>
                  </button>
                )}
                {nextSession.topic.simHref && (
                  <Link
                    href={nextSession.topic.simHref}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border border-[#dbd1b5] dark:border-[#283044] bg-white dark:bg-[#161b29] text-stone-800 dark:text-[#e8ebf4] hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-colors"
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>3D Sim</span>
                  </Link>
                )}
                <Link
                  href={nextSession.topic.learnHref}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-brand-600 text-white hover:bg-brand-700 dark:bg-[#7aa2ff] dark:text-[#0a0c13] transition-colors"
                >
                  <span>Start lesson</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </section>
        )}

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.95fr] gap-6 items-start">
          {/* LEFT: Searchable Curriculum Topic Explorer */}
          <section className="bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-4 sm:p-6 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-[#e8ebf4]">
                  1 · Search & Pick Topics
                </h2>
                <p className="text-xs text-stone-500 dark:text-[#8b93a8]">
                  {canonicalSelectedSet.size} chosen
                  {prereqSet.size > 0 ? ` + ${prereqSet.size} auto-prerequisites` : ''}
                </p>
              </div>

              {canonicalSelectedSet.size > 0 && (
                <button
                  type="button"
                  onClick={() => setPlanConcepts([])}
                  className="text-xs font-semibold text-stone-500 dark:text-[#8b93a8] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                >
                  Clear selected
                </button>
              )}
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 dark:text-[#8b93a8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any topic, chapter, or keyword (e.g. ridge, attention, PCA, RAG)..."
                aria-label="Search curriculum topics"
                className="w-full text-sm pl-10 pr-9 py-2.5 rounded-xl border border-[#ded5bd] dark:border-[#1f2433] bg-white dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4] placeholder:text-stone-400 dark:placeholder:text-[#5c6480] focus:outline-none focus:ring-2 focus:ring-brand-400 dark:focus:ring-[#7aa2ff]"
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

            {/* Status Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'live', label: `Live lessons (${counts.live})` },
                  { id: '3d', label: `3D Interactive (${counts.threeD})` },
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

            {/* Part Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setPartFilter('all')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                  partFilter === 'all'
                    ? 'bg-brand-600 text-white border-brand-600'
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
                        : 'bg-[#f8f4e6] dark:bg-[#141926] text-stone-700 dark:text-[#c9d1e6] border-[#ded5bd] dark:border-[#1f2433] hover:border-brand-300 dark:hover:border-[#344060]'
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

            {/* Curated Learning Tracks */}
            <div className="rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6]/70 dark:bg-[#0d1018] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-800 dark:text-[#e8ebf4]">
                  <Sparkles className="w-3.5 h-3.5 text-brand-600 dark:text-[#7aa2ff]" />
                  <span>Quick curated tracks</span>
                </span>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-stone-600 dark:text-[#8b93a8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={appendTracks}
                    onChange={(e) => setAppendTracks(e.target.checked)}
                    className="rounded accent-brand-600 dark:accent-[#7aa2ff]"
                  />
                  <span>Append to current plan</span>
                </label>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {CURATED_TRACKS.map((track) => (
                  <button
                    key={track.id}
                    type="button"
                    title={track.description}
                    onClick={() => handleApplyTrack(track.topicIds)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border border-[#dbd1b5] dark:border-[#242a3d] bg-white dark:bg-[#141926] text-stone-800 dark:text-[#e8ebf4] hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-colors cursor-pointer"
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: track.accent }}
                    />
                    <span>{lang === 'bn' ? track.nameBn : track.name}</span>
                    <span className="text-[10px] text-stone-400 dark:text-[#6f7891]">
                      ({track.topicIds.length})
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Results Summary */}
            <div className="flex items-center justify-between text-xs text-stone-500 dark:text-[#8b93a8]">
              <span>
                Showing <strong className="text-stone-900 dark:text-[#e8ebf4]">{filteredTopics.length}</strong>{' '}
                topics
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
                  Reset filters
                </button>
              )}
            </div>

            {/* Scrollable Grouped Curriculum List */}
            {groupedTopics.length === 0 ? (
              <div className="rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6]/50 dark:bg-[#0d1018] p-8 text-center">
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
              <div className="max-h-[540px] overflow-y-auto pr-1 space-y-4">
                {groupedTopics.map((group) => (
                  <div
                    key={group.key}
                    className="rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] overflow-hidden"
                  >
                    <div className="px-3.5 py-2 bg-[#f5eed7]/90 dark:bg-[#141926] border-b border-[#e5ddc4] dark:border-[#1f2433] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: group.accent }}
                        />
                        <span className="text-[11px] font-semibold text-stone-500 dark:text-[#8b93a8] truncate">
                          {group.partTitle}
                        </span>
                        <span className="text-stone-400 dark:text-[#5c6480] text-xs">/</span>
                        <span className="text-xs font-bold text-stone-900 dark:text-[#e8ebf4] truncate">
                          {group.chapterTitle}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddGroup(group.topics)}
                        className="text-[11px] font-semibold text-brand-700 dark:text-[#7aa2ff] hover:underline shrink-0 cursor-pointer"
                      >
                        + Add all ({group.topics.length})
                      </button>
                    </div>

                    <div className="divide-y divide-[#eee7d1] dark:divide-[#1a1f2e] bg-white/70 dark:bg-[#0d1018]">
                      {group.topics.map((topic) => {
                        const isSelected = canonicalSelectedSet.has(topic.id);
                        const isPrereq = !isSelected && prereqSet.has(topic.id);
                        const isDone = isTopicCompleted(topic, completedSlugs);

                        return (
                          <div
                            key={topic.id}
                            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 transition-colors ${
                              isSelected
                                ? 'bg-brand-50/70 dark:bg-[#172038]'
                                : isPrereq
                                ? 'bg-amber-50/50 dark:bg-amber-950/15'
                                : 'hover:bg-[#faf6eb] dark:hover:bg-[#131826]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => togglePlanConcept(topic.id)}
                              className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                            >
                              <span
                                className={`w-[18px] h-[18px] rounded-md border flex items-center justify-center shrink-0 transition-colors ${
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
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-xs sm:text-sm font-medium text-stone-900 dark:text-[#e8ebf4] truncate">
                                    {lang === 'bn' && topic.titleBn ? topic.titleBn : topic.title}
                                  </span>
                                  {topic.has3D && (
                                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-brand-50 dark:bg-[#1a2238] text-brand-700 dark:text-[#7aa2ff] border border-brand-200 dark:border-[#2c385c]">
                                      3D
                                    </span>
                                  )}
                                  <span
                                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                                      topic.isLive
                                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                        : 'bg-stone-200/70 dark:bg-[#1c2233] text-stone-500 dark:text-[#8b93a8]'
                                    }`}
                                  >
                                    {topic.isLive ? 'Live' : 'Soon'}
                                  </span>
                                  {isPrereq && (
                                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300">
                                      prerequisite
                                    </span>
                                  )}
                                  {isDone && (
                                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                                      <CheckCircle2 className="w-3 h-3" />
                                      Done
                                    </span>
                                  )}
                                </div>
                              </div>
                            </button>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-stone-400 dark:text-[#6f7891] tabular-nums">
                                <Clock className="w-3 h-3" />
                                {topic.estimatedMinutes}m
                              </span>
                              <Link
                                href={topic.learnHref}
                                title={`Open ${topic.title}`}
                                aria-label={`Open ${topic.title}`}
                                className="p-1 rounded-lg text-stone-400 dark:text-[#6f7891] hover:text-brand-700 dark:hover:text-[#7aa2ff] hover:bg-[#efe7d2] dark:hover:bg-[#1d2336]"
                              >
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* RIGHT: Schedule Builder, Session Timeline & Export */}
          <section className="bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-4 sm:p-6 shadow-2xs space-y-5 lg:sticky lg:top-[calc(var(--header-height)+16px)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-[#e8ebf4]">
                2 · Schedule & Timeline
              </h2>
              <span className="text-xs font-semibold text-brand-700 dark:text-[#7aa2ff] tabular-nums">
                {activeStats.doneCount}/{activeStats.totalCount} completed
              </span>
            </div>

            {/* Schedule Config Inputs */}
            <div className="rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6]/70 dark:bg-[#0d1018] p-3.5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="text-xs text-stone-600 dark:text-[#8b93a8] flex flex-col gap-1">
                  <span className="font-semibold">Start date</span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => updatePlanSchedule({ startDate: e.target.value })}
                    className="bg-white dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4] border border-[#dbd1b5] dark:border-[#1f2433] rounded-lg px-2.5 py-1.5 text-xs dark:[color-scheme:dark]"
                  />
                </label>
                <label className="text-xs text-stone-600 dark:text-[#8b93a8] flex flex-col gap-1">
                  <span className="font-semibold">Study time</span>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => updatePlanSchedule({ time: e.target.value })}
                    className="bg-white dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4] border border-[#dbd1b5] dark:border-[#1f2433] rounded-lg px-2.5 py-1.5 text-xs dark:[color-scheme:dark]"
                  />
                </label>
                <label className="text-xs text-stone-600 dark:text-[#8b93a8] flex flex-col gap-1">
                  <span className="font-semibold">Session length</span>
                  <select
                    value={String(minutes)}
                    onChange={(e) => updatePlanSchedule({ minutes: parseInt(e.target.value, 10) })}
                    className="bg-white dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4] border border-[#dbd1b5] dark:border-[#1f2433] rounded-lg px-2.5 py-1.5 text-xs dark:[color-scheme:dark]"
                  >
                    <option value="15">15 min</option>
                    <option value="20">20 min</option>
                    <option value="30">30 min</option>
                    <option value="45">45 min</option>
                    <option value="60">60 min</option>
                  </select>
                </label>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-stone-600 dark:text-[#8b93a8] mb-1.5">
                  <span className="font-semibold">Study days</span>
                  <span className="tabular-nums">{daysOfWeek.length} days / week</span>
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {WEEKDAYS.map((wd) => {
                    const active = daysOfWeek.includes(wd.day);
                    return (
                      <button
                        key={wd.day}
                        type="button"
                        onClick={() => toggleWeekday(wd.day)}
                        className={`py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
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

            {/* Schedule Summary Metrics */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6]/50 dark:bg-[#0d1018] p-2.5">
                <div className="text-base font-extrabold text-stone-900 dark:text-[#e8ebf4] tabular-nums">
                  {schedule.length}
                </div>
                <div className="text-[11px] text-stone-500 dark:text-[#8b93a8]">Sessions</div>
              </div>
              <div className="rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6]/50 dark:bg-[#0d1018] p-2.5">
                <div className="text-base font-extrabold text-stone-900 dark:text-[#e8ebf4] tabular-nums">
                  {formatDuration(activeStats.totalMinutes)}
                </div>
                <div className="text-[11px] text-stone-500 dark:text-[#8b93a8]">Est. reading</div>
              </div>
              <div className="rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6]/50 dark:bg-[#0d1018] p-2.5">
                <div className="text-xs sm:text-sm font-extrabold text-brand-700 dark:text-[#7aa2ff] tabular-nums truncate">
                  {schedule.length > 0
                    ? schedule[schedule.length - 1].date.toLocaleDateString(locale, {
                        month: 'short',
                        day: 'numeric',
                      })
                    : '—'}
                </div>
                <div className="text-[11px] text-stone-500 dark:text-[#8b93a8]">Finishes</div>
              </div>
            </div>

            {/* Scheduled Session List */}
            {schedule.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#dbd1b5] dark:border-[#242a3d] p-8 text-center text-xs text-stone-500 dark:text-[#8b93a8]">
                <Calendar className="w-6 h-6 mx-auto mb-2 opacity-60" />
                <p className="font-semibold text-stone-700 dark:text-[#c9d1e6]">
                  Your schedule is empty
                </p>
                <p className="mt-1">
                  Search topics on the left or pick a curated track to generate your timeline.
                </p>
              </div>
            ) : (
              <ol className="list-none max-h-[380px] overflow-y-auto divide-y divide-[#eae2cc] dark:divide-[#1a1f2e] border border-[#e5ddc4] dark:border-[#1f2433] rounded-xl bg-white/70 dark:bg-[#0d1018]">
                {schedule.map((item, idx) => {
                  const title =
                    lang === 'bn' && item.topic.titleBn ? item.topic.titleBn : item.topic.title;
                  return (
                    <li
                      key={item.id}
                      className={`p-3 flex items-center justify-between gap-2.5 transition-colors ${
                        item.isDone ? 'bg-emerald-50/45 dark:bg-emerald-950/20' : ''
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-[#8b93a8] tabular-nums">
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
                            className={`text-sm font-semibold hover:text-brand-700 dark:hover:text-[#7aa2ff] transition-colors ${
                              item.isDone
                                ? 'line-through text-stone-500 dark:text-[#6f7891]'
                                : 'text-stone-900 dark:text-[#e8ebf4]'
                            }`}
                          >
                            {title}
                          </Link>
                          {item.isPrereq && (
                            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300">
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
                            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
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
                            className="p-1 rounded-lg text-stone-400 dark:text-[#6f7891] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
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

            {/* Export Actions */}
            <div className="space-y-2.5 pt-1">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!schedule.length}
                  onClick={handleDownloadIcs}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full font-semibold text-xs sm:text-sm bg-brand-600 text-white hover:bg-brand-700 dark:bg-[#7aa2ff] dark:text-[#0a0c13] disabled:opacity-50 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download calendar (.ics)</span>
                </button>
                <button
                  type="button"
                  disabled={!schedule.length}
                  onClick={handleCopyMarkdown}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full font-semibold text-xs border border-[#dbd1b5] dark:border-[#283044] bg-[#f8f4e6] dark:bg-[#161b29] text-stone-800 dark:text-[#e8ebf4] hover:border-brand-400 dark:hover:border-[#7aa2ff] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedMd ? 'Copied!' : 'Copy Markdown'}</span>
                </button>
              </div>
              <p className="text-[11px] text-stone-500 dark:text-[#8b93a8] leading-relaxed">
                Each `.ics` event includes a 10-minute reminder and lesson link. Import into Google
                Calendar, Apple Calendar, or Outlook.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
