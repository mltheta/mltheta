'use client';

import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';

export function HomeHeroActions() {
  return (
    <div className="mt-7 flex flex-col items-center gap-3">
      <div className="flex flex-col sm:flex-row gap-3 justify-center w-full max-w-xs sm:max-w-none">
        <Link
          href="/learn"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-brand-600 text-white font-semibold rounded-xl hover:bg-brand-700 active:scale-[0.98] transition-all duration-200 shadow-sm hover:shadow-md"
        >
          <span>Start Learning</span>
          <ArrowRight className="w-4 h-4" />
        </Link>

        <Link
          href="/resources"
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#fcfaf2] text-stone-800 font-semibold rounded-xl border border-[#ded5bd] hover:bg-[#f8f4e6] hover:border-stone-400 active:scale-[0.98] transition-all duration-200 shadow-2xs"
        >
          <BookOpen className="w-4 h-4 text-brand-600" />
          <span>Browse Resources</span>
        </Link>
      </div>

      <Link
        href="/about"
        className="text-xs font-medium text-stone-500 hover:text-brand-600 transition-colors"
      >
        About MLTheta &amp; our open-source mission →
      </Link>
    </div>
  );
}
