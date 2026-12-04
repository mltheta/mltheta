'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useAppState } from '@/components/layout/AppStateContext';
import { CONCEPTS, SUBJECTS, getConceptById, orderWithPrerequisites } from '@/lib/concepts';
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
    t,
    isSignedIn,
    plans,
    activePlan,
    activePlanId,
    switchPlan,
    deletePlan,
    selectedPlanIds,
    togglePlanConcept,
  } = useAppState();
  const completedSlugs = useCompletedSlugs();
  const [startDate, setStartDate] = useState(todayYmd);
  const [time, setTime] = useState('20:00');
  const [minutes, setMinutes] = useState('20');
  const [sessionsPerWeek, setSessionsPerWeek] = useState(3);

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

  const downloadIcs = () => {
    if (!schedule.length) return;
    const pad = (n: number) => String(n).padStart(2, '0');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const tm = `${time.replace(':', '')}00`;

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//MLTheta//Study Plan//EN',
      'CALSCALE:GREGORIAN',
    ];

    schedule.forEach((item, i) => {
      const concept = getConceptById(item.id);
      const title = concept?.name ?? item.id;
      const ds = `${item.date.getFullYear()}${pad(item.date.getMonth() + 1)}${pad(item.date.getDate())}T${tm}`;
      lines.push(
        'BEGIN:VEVENT',
        `UID:mltheta-${Date.now()}-${i}@mltheta`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${ds}`,
        `DURATION:PT${minutes}M`,
        `SUMMARY:${activePlan.name}: ${title}`,
        `DESCRIPTION:Study session: ${title}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT10M',
        'ACTION:DISPLAY',
        'DESCRIPTION:Study time',
        'END:VALARM',
        'END:VEVENT'
      );
    });

    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar' });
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

  return (
    <section id="plan" className="py-14 sm:py-20 scroll-mt-[var(--header-height)]">
      <div className="w-full max-w-[1180px] mx-auto px-5">
        <h2 className="text-[clamp(26px,4vw,38px)] font-bold leading-tight tracking-tight mb-2.5 text-[#e8ebf4]">
          {t('nav_plan')}
        </h2>
        <p className="text-[#8b93a8] mb-8 max-w-[620px]">{t('plan_p')}</p>

        {/* Saved Plans & Signed-in Weekly Strip */}
        {(isSignedIn || plans.length > 1) && (
          <div className="mb-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-4">
              {plans.map((p) => {
                const ordered = orderWithPrerequisites(p.conceptIds);
                const doneInPlan = ordered.filter((cid) => {
                  const c = getConceptById(cid);
                  return c?.tocSlug ? completedSlugs.has(c.tocSlug) : false;
                }).length;
                const pct = ordered.length > 0 ? Math.round((doneInPlan / ordered.length) * 100) : 0;
                const isActive = p.id === activePlanId;

                return (
                  <div
                    key={p.id}
                    onClick={() => switchPlan(p.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') switchPlan(p.id);
                    }}
                    className={`bg-[#10131d] border rounded-2xl p-4 cursor-pointer transition-colors ${
                      isActive ? 'border-[#7aa2ff]' : 'border-[#1f2433] hover:border-[#7aa2ff]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <b className="text-[#e8ebf4] text-sm truncate">{p.name}</b>
                      {plans.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deletePlan(p.id);
                          }}
                          title="Delete plan"
                          className="text-xs text-[#8b93a8] hover:text-red-400 px-1"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                    <div className="h-1.5 bg-[#1f2433] rounded-md overflow-hidden my-2.5">
                      <i className="block h-full bg-[#7aa2ff]" style={{ width: `${pct}%` }} />
                    </div>
                    <small className="text-xs text-[#8b93a8]">
                      {pct}% · {ordered.length} sessions
                    </small>
                  </div>
                );
              })}
              <Link
                href="/plan/new"
                className="bg-[#10131d] border border-dashed border-[#1f2433] hover:border-[#7aa2ff] rounded-2xl p-4 grid place-items-center text-[#7aa2ff] font-semibold text-sm min-h-[96px] transition-colors"
              >
                + New plan
              </Link>
            </div>

            {isSignedIn && (
              <>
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
                      className={`min-w-0 bg-[#10131d] border rounded-xl p-2.5 text-xs min-h-[62px] ${
                        d.state === 'now'
                          ? 'border-[#7aa2ff] text-[#e8ebf4]'
                          : d.state === 'done'
                          ? 'border-[#1f2433] text-[#9ee6b8]'
                          : 'border-[#1f2433] text-[#8b93a8]'
                      }`}
                    >
                      <small className="block opacity-70 mb-0.5">{d.day}</small>
                      <span className="block truncate" title={d.text}>
                        {d.text}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-[#8b93a8]">{t('demo_note')}</p>
              </>
            )}
          </div>
        )}

        {/* Interactive Planner */}
        <div
          id="planner"
          className="scroll-mt-[calc(var(--header-height)+16px)] bg-[#10131d] border border-[#1f2433] rounded-2xl p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-7"
        >
          <div>
            <h3 className="text-base font-bold text-[#e8ebf4]">1 · {t('pk')}</h3>
            <div className="flex flex-wrap gap-2 mt-2.5 mb-5">
              {CONCEPTS.map((c) => {
                const active = selectedPlanIds.includes(c.id);
                const color = SUBJECTS[c.subject].css;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => togglePlanConcept(c.id)}
                    style={{
                      borderColor: active ? color : '#1f2433',
                      backgroundColor: active ? color : 'transparent',
                      color: active ? '#0a0c13' : '#e8ebf4',
                    }}
                    className={`px-3 py-1.5 sm:py-1 rounded-full border text-xs transition-all cursor-pointer ${
                      active ? 'font-semibold' : 'hover:opacity-90'
                    }`}
                  >
                    {lang === 'bn' ? c.nameBn : c.name}
                  </button>
                );
              })}
            </div>

            <h3 className="text-base font-bold text-[#e8ebf4]">2 · {t('tl')}</h3>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3 mt-2.5 mb-4">
              <label className="text-xs text-[#8b93a8] flex flex-col gap-1">
                Start
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-[#0b0e17] text-[#e8ebf4] border border-[#1f2433] rounded-lg px-2.5 py-1.5 text-sm [color-scheme:dark]"
                />
              </label>
              <label className="text-xs text-[#8b93a8] flex flex-col gap-1">
                Time
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="bg-[#0b0e17] text-[#e8ebf4] border border-[#1f2433] rounded-lg px-2.5 py-1.5 text-sm [color-scheme:dark]"
                />
              </label>
              <label className="text-xs text-[#8b93a8] flex flex-col gap-1">
                Minutes
                <select
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  className="bg-[#0b0e17] text-[#e8ebf4] border border-[#1f2433] rounded-lg px-2.5 py-1.5 text-sm [color-scheme:dark]"
                >
                  <option value="15">15</option>
                  <option value="20">20</option>
                  <option value="30">30</option>
                  <option value="45">45</option>
                  <option value="60">60</option>
                </select>
              </label>
            </div>

            <label className="text-xs text-[#8b93a8] flex flex-col gap-1">
              <span>
                Sessions per week: <b className="text-[#e8ebf4]">{sessionsPerWeek}</b>
              </span>
              <input
                type="range"
                min={1}
                max={7}
                value={sessionsPerWeek}
                onChange={(e) => setSessionsPerWeek(parseInt(e.target.value, 10))}
                className="w-full accent-[#7aa2ff] mt-1 cursor-pointer"
              />
            </label>
          </div>

          <div>
            <h3 className="text-base font-bold text-[#e8ebf4]">3 · {t('sch')}</h3>
            <div className="mt-2 text-sm text-[#8b93a8] min-h-[22px] tabular-nums">
              {schedule.length > 0 ? (
                <>
                  <b className="text-[#7aa2ff]">{schedule.length}</b> sessions · ends{' '}
                  <b className="text-[#7aa2ff]">
                    {schedule[schedule.length - 1].date.toLocaleDateString(locale, dateFmt)}
                  </b>
                </>
              ) : (
                'Pick at least one topic.'
              )}
            </div>

            <ol className="list-none max-h-[250px] overflow-y-auto my-3 divide-y divide-[#1f2433]">
              {schedule.map((item) => {
                const concept = getConceptById(item.id);
                return (
                  <li
                    key={item.id}
                    className="flex justify-between items-center gap-2 py-2 text-sm text-[#e8ebf4]"
                  >
                    <span>
                      {item.date.toLocaleDateString(locale, dateFmt)} ·{' '}
                      <small className="text-[#8b93a8]">{time}</small>
                    </span>
                    <span className="text-right">
                      {lang === 'bn' ? concept?.nameBn ?? item.id : concept?.name ?? item.id}
                      {item.isPrereq && (
                        <em className="not-italic text-[11px] text-[#8b93a8] border border-[#1f2433] rounded-full px-2 ml-1.5">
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
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm bg-[#7aa2ff] text-[#0a0c13] hover:shadow-[0_0_24px_rgba(122,162,255,0.45)] disabled:opacity-50 transition-all cursor-pointer"
            >
              {t('dl')}
            </button>
            <p className="text-xs text-[#8b93a8] mt-2.5 leading-relaxed">{t('ics_note')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
