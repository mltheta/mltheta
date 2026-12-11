'use client';

import { useEffect, useState } from 'react';
import { hasFeedbackEndpoint, offlineQueue } from '@/lib/offlineQueue';
import { storage } from '@/lib/storage';
import { openExternalUrl } from '@/lib/externalLinks';
import { ISSUES_URL } from '@/lib/concepts';

interface FeedbackBarProps {
  subchapterSlug: string;
}

export function FeedbackBar({ subchapterSlug }: FeedbackBarProps) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState('');
  const [submittedText, setSubmittedText] = useState<string | null>(null);
  const endpointConfigured = hasFeedbackEndpoint();

  const ratingKey = `mltheta:rating:${subchapterSlug}`;
  const suggestionKey = `mltheta:suggestion:${subchapterSlug}`;

  useEffect(() => {
    let active = true;
    storage.get(ratingKey).then((val) => {
      if (active && val) setChosen(val);
    });
    storage.get(suggestionKey).then((val) => {
      if (active && val) setSubmittedText(val);
    });
    return () => {
      active = false;
    };
  }, [ratingKey, suggestionKey]);

  function pick(v: string) {
    setChosen(v);
    storage.set(ratingKey, v);
    if (endpointConfigured) {
      offlineQueue.enqueue('rating', subchapterSlug, { rating: v });
    }
  }

  function sendSuggestion() {
    const trimmed = suggestion.trim();
    if (!trimmed) return;
    storage.set(suggestionKey, trimmed);
    setSubmittedText(trimmed);
    setSuggestion('');

    if (endpointConfigured) {
      offlineQueue.enqueue('suggestion', subchapterSlug, { text: trimmed });
    }
  }

  const issueHref = submittedText
    ? `${ISSUES_URL}/new?title=${encodeURIComponent(
        `docs(${subchapterSlug}): lesson feedback`
      )}&body=${encodeURIComponent(
        `### Lesson\n\`${subchapterSlug}\`\n\n### Clarity Rating\n${chosen ?? 'not rated'}\n\n### Suggestion / Correction\n${submittedText}\n`
      )}`
    : `${ISSUES_URL}/new`;

  return (
    <div className="mt-10 pt-8 border-t border-[#ded5bd] dark:border-[#1f2433]">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <p className="text-sm font-semibold text-stone-800 dark:text-[#e8ebf4]">Was this clear?</p>
        <div className="flex gap-2">
          {[
            { label: '😊 Yes', value: 'yes' },
            { label: '😐 Somewhat', value: 'somewhat' },
            { label: '😕 Not yet', value: 'no' },
          ].map(({ label, value }) => (
            <button
              key={value}
              type="button"
              onClick={() => pick(value)}
              className={`px-3 py-1.5 text-sm rounded-lg border transition-colors cursor-pointer ${
                chosen === value
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-[#fcfaf2] dark:bg-[#10131d] text-stone-700 dark:text-[#c9d1e6] border-[#ded5bd] dark:border-[#1f2433] hover:bg-[#fffdf8] dark:hover:bg-[#161b29]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Suggestion box */}
      <div className="mt-4">
        {submittedText !== null ? (
          <div className="rounded-xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2] dark:bg-[#10131d] p-3.5 text-xs space-y-2">
            <p className="text-sm text-green-700 dark:text-emerald-400 font-medium">
              {endpointConfigured
                ? '✅ Thanks for the feedback! Your note has been queued for delivery.'
                : '✅ Note saved on this device.'}
            </p>
            <p className="text-stone-600 dark:text-[#8b93a8] leading-relaxed">
              &ldquo;{submittedText}&rdquo;
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {!endpointConfigured && (
                <a
                  href={issueHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    e.preventDefault();
                    openExternalUrl(issueHref);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold bg-brand-600 text-white hover:bg-brand-700 transition-colors"
                >
                  <span>Send to maintainers on GitHub ↗</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setSuggestion(submittedText);
                  setSubmittedText(null);
                }}
                className="px-3 py-1.5 rounded-lg font-medium border border-[#ded5bd] dark:border-[#283044] text-stone-700 dark:text-[#c9d1e6] hover:bg-[#f5eed7] dark:hover:bg-[#161b29] transition-colors cursor-pointer"
              >
                Edit note
              </button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              type="text"
              value={suggestion}
              onChange={(e) => setSuggestion(e.target.value)}
              placeholder="Suggest a correction or improvement…"
              className="flex-1 text-sm px-3 py-2 rounded-xl border border-slate-300 dark:border-[#1f2433]
                         focus:outline-none focus:ring-2 focus:ring-brand-300 dark:focus:ring-[#7aa2ff] bg-white dark:bg-[#10131d] text-slate-900 dark:text-[#e8ebf4] placeholder:text-slate-400 dark:placeholder:text-[#5c6480]"
              onKeyDown={(e) => e.key === 'Enter' && sendSuggestion()}
            />
            <button
              type="button"
              onClick={sendSuggestion}
              className="px-4 py-2 text-sm font-medium rounded-xl bg-slate-100 dark:bg-[#161b29] text-slate-700 dark:text-[#c9d1e6]
                         hover:bg-slate-200 dark:hover:bg-[#1d2436] transition-colors border border-slate-200 dark:border-[#283044] cursor-pointer"
            >
              Save
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
