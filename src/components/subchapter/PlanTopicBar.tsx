'use client';

import Link from 'next/link';
import { useAppState } from '@/components/layout/AppStateContext';
import { getCanonicalPlanId, resolvePlanTopic } from '@/lib/planner';
import { useCompletedSlugs, toggleComplete } from '@/lib/progress';

export function PlanTopicBar({ subSlug }: { subSlug: string }) {
  const { lang, t, selectedPlanIds, togglePlanConcept } = useAppState();
  const completed = useCompletedSlugs();
  const topic = resolvePlanTopic(subSlug);

  if (!topic) return null;

  const inPlan = selectedPlanIds.map(getCanonicalPlanId).includes(topic.id);
  const isDone = completed.has(subSlug);
  const label = lang === 'bn' && topic.titleBn ? topic.titleBn : topic.title;

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl border border-[#d8cfb4] dark:border-[#1f2433] bg-[#fcfaf2] dark:bg-[#10131d] text-xs">
      <div className="flex items-center gap-2 text-stone-700 dark:text-[#c9d1e6]">
        <span className="font-semibold text-stone-900 dark:text-[#e8ebf4]">
          {inPlan ? t('in_plan') : topic.simHref ? t('interactive_concept') : 'Study Planner'}
        </span>
        {inPlan && (
          <Link
            href="/plan"
            className="px-2 py-0.5 rounded-full bg-brand-50 dark:bg-[#1a2238] text-brand-700 dark:text-[#7aa2ff] border border-brand-200 dark:border-[#2c385c] font-medium hover:underline"
          >
            {label}
          </Link>
        )}
      </div>

      <div className="flex items-center gap-2">
        {topic.simHref && (
          <Link
            href={topic.simHref}
            className="px-3 py-1.5 rounded-lg font-semibold bg-stone-900 dark:bg-brand-600 text-white hover:bg-stone-800 dark:hover:bg-brand-700 transition-colors"
          >
            {t('open_sandbox')}
          </Link>
        )}

        {inPlan ? (
          <>
            <button
              type="button"
              onClick={() => toggleComplete(subSlug)}
              className={`px-3 py-1.5 rounded-lg font-semibold border transition-colors cursor-pointer ${
                isDone
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white dark:bg-[#161b29] text-stone-800 dark:text-[#e8ebf4] border-[#d8cfb4] dark:border-[#283044] hover:border-brand-400 dark:hover:border-[#7aa2ff]'
              }`}
            >
              {isDone ? t('done_badge') : t('mark_done')}
            </button>
            <button
              type="button"
              onClick={() => togglePlanConcept(topic.id)}
              title="Remove from study plan"
              className="px-2.5 py-1.5 rounded-lg font-medium text-stone-500 dark:text-[#8b93a8] hover:text-red-600 dark:hover:text-red-400 border border-transparent hover:border-[#d8cfb4] dark:hover:border-[#283044] transition-colors cursor-pointer"
            >
              Remove
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => togglePlanConcept(topic.id)}
            className="px-3 py-1.5 rounded-lg font-semibold bg-white dark:bg-[#161b29] text-stone-800 dark:text-[#e8ebf4] border border-[#d8cfb4] dark:border-[#283044] hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-colors cursor-pointer"
          >
            {t('add_to_plan')}
          </button>
        )}
      </div>
    </div>
  );
}
