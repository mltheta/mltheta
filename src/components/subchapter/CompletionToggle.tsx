'use client';

import { useState, useEffect } from 'react';
import { isComplete, toggleComplete } from '@/lib/progress';

interface CompletionToggleProps {
  slug: string;
}

export function CompletionToggle({ slug }: CompletionToggleProps) {
  const [done, setDone] = useState(false);

  useEffect(() => {
    setDone(isComplete(slug));
  }, [slug]);

  function handleToggle() {
    const nextState = toggleComplete(slug);
    setDone(nextState);
  }

  return (
    <div className="my-6 p-4 rounded-xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2]/95 dark:bg-[#10131d] flex items-center justify-between gap-4 shadow-2xs">
      <div className="flex items-center gap-3">
        <span className="text-2xl">{done ? '🏆' : '🎯'}</span>
        <div>
          <p className="text-sm font-semibold text-slate-800 dark:text-[#e8ebf4]">
            {done ? 'Topic Mastered!' : 'Mastered this concept?'}
          </p>
          <p className="text-xs text-slate-500 dark:text-[#8b93a8]">
            {done
              ? 'Marked as finished in your curriculum progress.'
              : 'Tick this box when you feel confident explaining it.'}
          </p>
        </div>
      </div>

      <button
        onClick={handleToggle}
        className={`px-4 py-2 text-xs font-semibold rounded-xl border transition-all ${
          done
            ? 'bg-green-600 text-white border-green-600 shadow-sm hover:bg-green-700'
            : 'bg-white dark:bg-[#161b29] text-slate-700 dark:text-[#e8ebf4] border-slate-300 dark:border-[#283044] hover:border-brand-400 dark:hover:border-[#7aa2ff] hover:bg-brand-50 dark:hover:bg-[#1d2436]'
        }`}
      >
        {done ? '✓ Completed' : 'Mark as Complete'}
      </button>
    </div>
  );
}
