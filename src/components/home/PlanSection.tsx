'use client';

import Link from 'next/link';
import { ArrowRight, Calendar, GitBranch, Layers } from 'lucide-react';
import { useAppState } from '@/components/layout/AppStateContext';

export function PlanSection() {
  const { lang, t } = useAppState();
  const isBn = lang === 'bn';

  return (
    <section
      id="plan"
      className="py-14 sm:py-20 scroll-mt-[var(--header-height)] border-t border-[#e5ddc4] dark:border-[#1f2433]"
    >
      <div className="w-full max-w-[1180px] mx-auto px-5">
        <div className="bg-[#fcfaf3] dark:bg-[#10131d] border border-[#dbd1b5] dark:border-[#1f2433] rounded-2xl p-6 sm:p-8 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-[680px] space-y-3">
            <h2 className="text-[clamp(26px,4vw,38px)] font-bold leading-tight tracking-tight text-stone-900 dark:text-[#e8ebf4]">
              {t('nav_plan')}
            </h2>
            <p className="text-stone-600 dark:text-[#8b93a8] leading-relaxed">
              {t('plan_p')}
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1 text-xs text-stone-700 dark:text-[#c9d1e6]">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#dbd1b5] dark:border-[#1f2433] bg-[#faf6eb] dark:bg-[#0b0e17]">
                <Layers className="w-3.5 h-3.5 text-brand-600 dark:text-[#7aa2ff]" />
                <span>{isBn ? '১৫৮টি টপিক ও কিউরেটেড ট্র্যাক' : '158 topics & curated tracks'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#dbd1b5] dark:border-[#1f2433] bg-[#faf6eb] dark:bg-[#0b0e17]">
                <GitBranch className="w-3.5 h-3.5 text-brand-600 dark:text-[#7aa2ff]" />
                <span>{isBn ? 'স্বয়ংক্রিয় পূর্বশর্ত সাজানো' : 'Auto-ordered prerequisites'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#dbd1b5] dark:border-[#1f2433] bg-[#faf6eb] dark:bg-[#0b0e17]">
                <Calendar className="w-3.5 h-3.5 text-brand-600 dark:text-[#7aa2ff]" />
                <span>{isBn ? '.ics ক্যালেন্ডার ও রিমাইন্ডার' : '.ics calendar export & reminders'}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/plan"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-semibold bg-brand-600 text-white hover:bg-brand-700 dark:bg-[#7aa2ff] dark:text-[#0a0c13] transition-colors shadow-xs"
            >
              <span>{isBn ? 'স্টাডি প্ল্যানার খোলো' : 'Open Study Planner'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
