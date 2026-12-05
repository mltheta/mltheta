'use client';

import Link from 'next/link';
import { useAppState } from '@/components/layout/AppStateContext';
import { getConceptByTocSlug } from '@/lib/concepts';
import { useCompletedSlugs, toggleComplete } from '@/lib/progress';

export function PlanTopicBar({ subSlug }: { subSlug: string }) {
  const { lang, t, selectedPlanIds, addToPlan } = useAppState();
  const completed = useCompletedSlugs();
  const concept = getConceptByTocSlug(subSlug);

  if (!concept) return null;

  const inPlan = selectedPlanIds.includes(concept.id);
  const isDone = completed.has(subSlug);

  if (!inPlan && !concept.hasSim) {
    return null;
  }

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl border border-[#d8cfb4] bg-[#fcfaf2] text-xs">
      <div className="flex items-center gap-2 text-stone-700">
        <span className="font-semibold text-stone-900">
          {inPlan ? t('in_plan') : t('interactive_concept')}
        </span>
        {inPlan && (
          <span className="px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200 font-medium">
            {lang === 'bn' ? concept.nameBn : concept.name}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {concept.hasSim && (
          <Link
            href={`/simulate/${concept.id}`}
            className="px-3 py-1.5 rounded-lg font-semibold bg-stone-900 text-white hover:bg-stone-800 transition-colors"
          >
            {t('open_sandbox')}
          </Link>
        )}

        {inPlan ? (
          <button
            type="button"
            onClick={() => toggleComplete(subSlug)}
            className={`px-3 py-1.5 rounded-lg font-semibold border transition-colors cursor-pointer ${
              isDone
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-stone-800 border-[#d8cfb4] hover:border-brand-400'
            }`}
          >
            {isDone ? t('done_badge') : t('mark_done')}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => addToPlan(concept.id)}
            className="px-3 py-1.5 rounded-lg font-semibold bg-white text-stone-800 border border-[#d8cfb4] hover:border-brand-400 transition-colors cursor-pointer"
          >
            {t('add_to_plan')}
          </button>
        )}
      </div>
    </div>
  );
}
