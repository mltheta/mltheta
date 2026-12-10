'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Calendar, CheckCircle2, Loader2 } from 'lucide-react';
import { useAppState } from '@/components/layout/AppStateContext';
import { CONCEPTS, SUBJECTS, getConceptById, orderWithPrerequisites } from '@/lib/concepts';
import {
  buildIcsCalendar,
  requestCalendarAccessToken,
  syncScheduleToGoogleCalendar,
  type ScheduledSession,
} from '@/lib/googleCalendar';
import { openExternalUrl } from '@/lib/externalLinks';
import { useCompletedSlugs } from '@/lib/progress';

const DAYS_MAP: Record<number, number[]> = {
  1: [1],
  2: [1, 4],
  3: [1, 3, 5],
  4: [1, 2, 4, 5],
  5: [1, 2, 3, 4, 5],
  6: [1, 2, 3, 4, 5, 6],
  7: [0, 1, 2, 3, 4, 5, 6],
};

function todayYmd() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function PlanSection() {
  const {
    lang,
    theme,
    t,
    isSignedIn,
    plans,
    activePlan,
    selectedPlanIds,
    togglePlanConcept,
    googleCalendarToken,
    setGoogleCalendarToken,
  } = useAppState();
  const [startDate, setStartDate] = useState(todayYmd);
  const [time, setTime] = useState('20:00');
  const [minutes, setMinutes] = useState('20');
  const [sessionsPerWeek, setSessionsPerWeek] = useState(3);
  const [isSyncingGcal, setIsSyncingGcal] = useState(false);
  const [syncProgress, setSyncProgress] = useState<{ done: number; total: number } | null>(null);
  const [syncStatus, setSyncStatus] = useState<{
    kind: 'success' | 'denied' | 'info' | 'error';
    message: string;
    link?: string;
  } | null>(null);

  const schedule = useMemo(() => {
    const orderedIds = orderWithPrerequisites(selectedPlanIds);
    const allowedDays = DAYS_MAP[sessionsPerWeek] || DAYS_MAP[3];
    const cursor = new Date(`${startDate || todayYmd()}T00:00:00`);
    const out: { id: string; date: Date; isPrereq: boolean }[] = [];
    let idx = 0;
    let guard = 0;

    while (idx < orderedIds.length && guard++ < 900) {
      if (allowedDays.includes(cursor.getDay())) {
        const id = orderedIds[idx++];
        out.push({
          id,
          date: new Date(cursor),
          isPrereq: !selectedPlanIds.includes(id),
        });
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    return out;
  }, [selectedPlanIds, startDate, sessionsPerWeek]);

  useEffect(() => {
    setSyncStatus(null);
  }, [schedule, time, minutes, activePlan.id, isSignedIn]);

  const scheduledSessions: ScheduledSession[] = useMemo(
    () =>
      schedule.map((item) => {
        const concept = getConceptById(item.id);
        return {
          id: item.id,
          title: concept?.name ?? item.id,
          date: item.date,
          learnHref: concept?.learnHref,
        };
      }),
    [schedule]
  );

  const downloadIcs = () => {
    if (!scheduledSessions.length) return;
    const icsText = buildIcsCalendar(
      scheduledSessions,
      activePlan.name,
      time,
      parseInt(minutes, 10) || 20
    );
    const blob = new Blob([icsText], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mltheta-study-plan.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleSyncGoogleCalendar = async () => {
    if (!isSignedIn || !scheduledSessions.length || isSyncingGcal) return;
    setIsSyncingGcal(true);
    setSyncStatus(null);
    setSyncProgress(null);

    try {
      let token = googleCalendarToken;
      if (!token) {
        const perm = await requestCalendarAccessToken();
        if (!perm.ok) {
          if (
            perm.reason === 'permission_denied' ||
            perm.reason === 'popup_closed' ||
            perm.reason === 'popup_blocked'
          ) {
            setSyncStatus({ kind: 'denied', message: t('sync_gcal_denied') });
          } else if (perm.reason === 'not_configured') {
            setSyncStatus({ kind: 'info', message: t('sync_gcal_unconfigured') });
          } else if (perm.reason === 'unsupported_platform') {
            setSyncStatus({ kind: 'info', message: t('sync_gcal_native') });
          } else if (perm.reason === 'offline') {
            setSyncStatus({ kind: 'error', message: t('sync_gcal_offline') });
          } else {
            setSyncStatus({ kind: 'error', message: perm.message || t('sync_gcal_error') });
          }
          return;
        }
        token = perm.accessToken;
        setGoogleCalendarToken(token);
      }

      setSyncProgress({ done: 0, total: scheduledSessions.length });
      const result = await syncScheduleToGoogleCalendar({
        accessToken: token,
        sessions: scheduledSessions,
        planName: activePlan.name,
        time,
        durationMinutes: parseInt(minutes, 10) || 20,
        onProgress: (done, total) => setSyncProgress({ done, total }),
      });

      if (result.errorReason === 'unauthorized') {
        setGoogleCalendarToken(null);
        setSyncStatus({ kind: 'denied', message: t('sync_gcal_denied') });
        return;
      }

      if (result.errorReason === 'offline') {
        setSyncStatus({ kind: 'error', message: t('sync_gcal_offline') });
        return;
      }

      if (result.ok) {
        setSyncStatus({
          kind: 'success',
          message: `${t('sync_gcal_success')} (${result.createdCount}/${scheduledSessions.length}).`,
          link: result.eventLinks[0] || 'https://calendar.google.com',
        });
      } else if (result.createdCount > 0) {
        setSyncStatus({
          kind: 'info',
          message: `${result.createdCount}/${scheduledSessions.length} — ${t('sync_gcal_partial')}`,
          link: result.eventLinks[0] || 'https://calendar.google.com',
        });
      } else {
        setSyncStatus({
          kind: 'error',
          message: result.errorMessage || t('sync_gcal_error'),
        });
      }
    } finally {
      setIsSyncingGcal(false);
      setSyncProgress(null);
    }
  };

  const locale = lang === 'bn' ? 'bn-BD' : 'en-US';
  const dateFmt: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' };

  return (
    <section id="plan" className="py-14 sm:py-20 scroll-mt-[var(--header-height)] border-t border-[#e5ddc4] dark:border-[#1f2433]">
      <div className="w-full max-w-[1180px] mx-auto px-5">
        <h2 className="text-[clamp(26px,4vw,38px)] font-bold leading-tight tracking-tight mb-2.5 text-stone-900 dark:text-[#e8ebf4]">
          {t('nav_plan')}
        </h2>
        <p className="text-stone-600 dark:text-[#8b93a8] mb-8 max-w-[620px]">{t('plan_p')}</p>

        {/* Saved Plans & Signed-in Weekly Strip */}
        {(isSignedIn || plans.length > 1) && (
          <div className="mb-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
              {[
                { name: 'Neural nets', pct: 62, end: 'Jan 20' },
                { name: 'Linear algebra', pct: 30, end: 'Feb 3' },
                { name: 'Algorithms', pct: 10, end: 'Mar 1' },
              ].map((p) => (
                <div key={p.name} className="bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-4 shadow-2xs">
                  <b className="text-stone-900 dark:text-[#e8ebf4] text-sm">{p.name}</b>
                  <div className="h-1.5 bg-[#e5ddc4] dark:bg-[#1f2433] rounded-md overflow-hidden my-2.5">
                    <i className="block h-full bg-brand-600 dark:bg-[#7aa2ff]" style={{ width: `${p.pct}%` }} />
                  </div>
                  <small className="text-xs text-stone-600 dark:text-[#8b93a8]">
                    {p.pct}% · ends {p.end}
                  </small>
                </div>
              ))}
              <a
                href="#planner"
                className="bg-[#fcfaf3] dark:bg-[#10131d] border border-dashed border-[#dbd1b5] dark:border-[#1f2433] hover:border-brand-500 dark:hover:border-[#7aa2ff] rounded-2xl p-4 grid place-items-center text-brand-700 dark:text-[#7aa2ff] font-semibold text-sm min-h-[96px] transition-colors"
              >
                + New plan
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 mb-2">
              {[
                { day: 'Mon', text: '✓ Vectors', state: 'done' },
                { day: 'Tue', text: '✓ Dot product', state: 'done' },
                { day: 'Wed', text: '▸ Eigenvectors', state: 'now' },
                { day: 'Thu', text: '·', state: 'idle' },
                { day: 'Fri', text: 'Derivatives', state: 'idle' },
                { day: 'Sat', text: '·', state: 'idle' },
                { day: 'Sun', text: '·', state: 'idle' },
              ].map((d) => (
                <div
                  key={d.day}
                  className={`min-w-0 bg-[#fcfaf3] dark:bg-[#10131d] border rounded-xl p-2.5 text-xs min-h-[62px] ${
                    d.state === 'now'
                      ? 'border-brand-600 text-stone-900 font-semibold dark:border-[#7aa2ff] dark:text-[#e8ebf4]'
                      : d.state === 'done'
                      ? 'border-emerald-300 bg-emerald-50/70 text-emerald-800 dark:border-[#1f2433] dark:bg-[#10131d] dark:text-[#9ee6b8]'
                      : 'border-[#dbd1b5] text-stone-500 dark:border-[#1f2433] dark:text-[#8b93a8]'
                  }`}
                >
                  <small className="block opacity-70 mb-0.5">{d.day}</small>
                  <span className="block truncate" title={d.text}>
                    {d.text}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-xs text-stone-500 dark:text-[#8b93a8]">{t('demo_note')}</p>
          </div>
        )}

        {/* Interactive Planner */}
        <div
          id="planner"
          className="scroll-mt-[calc(var(--header-height)+16px)] bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-7 shadow-2xs"
        >
          <div>
            <h3 className="text-base font-bold text-stone-900 dark:text-[#e8ebf4]">1 · {t('pk')}</h3>
            <div className="flex flex-wrap gap-2 mt-2.5 mb-5">
              {CONCEPTS.map((c) => {
                const active = selectedPlanIds.includes(c.id);
                const color = SUBJECTS[c.subject].css;
                const isDark = theme === 'dark';
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => togglePlanConcept(c.id)}
                    style={{
                      borderColor: active ? color : isDark ? '#1f2433' : '#dbd1b5',
                      backgroundColor: active ? color : isDark ? 'transparent' : '#faf6eb',
                      color: active ? '#0a0c13' : isDark ? '#e8ebf4' : '#292524',
                    }}
                    className={`px-3 py-1.5 sm:py-1 rounded-full border text-xs transition-all cursor-pointer ${
                      active ? 'font-semibold shadow-2xs' : 'hover:border-brand-400'
                    }`}
                  >
                    {lang === 'bn' ? c.nameBn : c.name}
                  </button>
                );
              })}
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
                const concept = getConceptById(item.id);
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
                      {lang === 'bn' ? concept?.nameBn ?? item.id : concept?.name ?? item.id}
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

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!schedule.length}
                onClick={downloadIcs}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm bg-brand-600 text-white hover:bg-brand-700 dark:bg-[#7aa2ff] dark:text-[#0a0c13] disabled:opacity-50 transition-all cursor-pointer"
              >
                {t('dl')}
              </button>

              {isSignedIn && (
                <button
                  type="button"
                  disabled={!schedule.length || isSyncingGcal}
                  onClick={handleSyncGoogleCalendar}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm border border-[#dbd1b5] dark:border-[#2a334d] bg-white dark:bg-[#161b29] text-stone-800 dark:text-[#e8ebf4] hover:border-brand-500 dark:hover:border-[#7aa2ff] hover:text-brand-700 dark:hover:text-[#7aa2ff] disabled:opacity-50 transition-all cursor-pointer"
                >
                  {isSyncingGcal ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : syncStatus?.kind === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Calendar className="w-4 h-4" />
                  )}
                  <span>
                    {isSyncingGcal
                      ? syncProgress
                        ? `${t('syncing_gcal')} (${syncProgress.done}/${syncProgress.total})`
                        : t('syncing_gcal')
                      : t('sync_gcal')}
                  </span>
                </button>
              )}
            </div>

            {syncStatus && (
              <div
                role="status"
                aria-live="polite"
                className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
                  syncStatus.kind === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/35 dark:border-emerald-800/60 dark:text-emerald-200'
                    : syncStatus.kind === 'denied'
                    ? 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/35 dark:border-amber-800/60 dark:text-amber-200'
                    : syncStatus.kind === 'error'
                    ? 'bg-red-50 border-red-200 text-red-900 dark:bg-red-950/35 dark:border-red-800/60 dark:text-red-200'
                    : 'bg-slate-50 border-slate-200 text-slate-700 dark:bg-[#141926] dark:border-[#242c42] dark:text-[#c9d1e6]'
                }`}
              >
                <span>{syncStatus.message}</span>
                {syncStatus.link && (
                  <a
                    href={syncStatus.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      e.preventDefault();
                      if (syncStatus.link) openExternalUrl(syncStatus.link);
                    }}
                    className="font-semibold underline whitespace-nowrap"
                  >
                    {t('open_gcal')}
                  </a>
                )}
              </div>
            )}

            <p className="text-xs text-stone-500 dark:text-[#8b93a8] mt-2.5 leading-relaxed">{t('ics_note')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
