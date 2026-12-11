'use client';

import { useState, useEffect, Fragment } from 'react';
import katex from 'katex';
import { cn } from '@/lib/utils';

// Matches inline $...$ LaTeX while ignoring currency amounts like $100k or $1M, and inline `code`.
const RICH_TOKEN_RE =
  /(\$(?!\s)(?!\d+(?:\.\d+)?[kmbKMB]\b)(?:[^$\n]*?[^\s$\\]|[^\s$\\])\$|`[^`\n]+`)/g;

function renderInlineLatex(latex: string): string {
  try {
    return katex.renderToString(latex, {
      throwOnError: false,
      strict: false,
      displayMode: false,
    });
  } catch {
    return latex;
  }
}

function QuizRichText({ text }: { text: string }) {
  const parts = text.split(RICH_TOKEN_RE);
  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (part.startsWith('$') && part.endsWith('$') && part.length >= 3) {
          const latex = part.slice(1, -1);
          return (
            <span
              key={idx}
              className="inline-block align-baseline"
              dangerouslySetInnerHTML={{ __html: renderInlineLatex(latex) }}
            />
          );
        }
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 3) {
          return (
            <code
              key={idx}
              className="px-1.5 py-0.5 rounded bg-stone-200/80 dark:bg-[#171c2b] text-brand-900 dark:text-[#9ee6b8] font-mono text-[0.88em] font-semibold"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </>
  );
}

export interface QuizQuestion {
  id: string;
  kind: 'mcq' | 'numeric';
  text: string;
  options?: string[];        // for mcq
  correctIndex?: number;     // for mcq
  correctValue?: number;     // for numeric
  tolerance?: number;        // for numeric (±)
  explanation: string;
  figureHint?: string;       // what to try in the figure
}

interface QuizProps {
  questions: QuizQuestion[];
}

type AnswerState = {
  selected: number | string | null;
  submitted: boolean;
  correct: boolean;
};

export function Quiz({ questions }: QuizProps) {
  const [phase, setPhase] = useState<'idle' | 'answering' | 'results'>('idle');
  const [current, setCurrent] = useState(0);
  const [countdown, setCountdown] = useState<number>(0);
  const [answers, setAnswers] = useState<AnswerState[]>(
    questions.map(() => ({ selected: null, submitted: false, correct: false }))
  );

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const q = questions[current];
  const ans = answers[current];
  const score = answers.filter((a) => a.correct).length;

  function selectOption(idx: number) {
    if (ans.submitted) return;
    setAnswers((prev) =>
      prev.map((a, i) => (i === current ? { ...a, selected: idx } : a))
    );
  }

  function submitAnswer() {
    if (ans.selected === null || String(ans.selected).trim() === '') return;
    let correct = false;
    if (q.kind === 'mcq') {
      correct = ans.selected === q.correctIndex;
    } else if (q.kind === 'numeric') {
      const num = Number(ans.selected);
      if (Number.isNaN(num)) return;
      const diff = Math.abs(num - (q.correctValue ?? 0));
      correct = diff <= (q.tolerance ?? 0.01);
    }
    if (!correct) {
      setCountdown(3);
    } else {
      setCountdown(0);
    }
    setAnswers((prev) =>
      prev.map((a, i) => (i === current ? { ...a, submitted: true, correct } : a))
    );
  }

  function next() {
    setCountdown(0);
    if (current < questions.length - 1) {
      setCurrent((c) => c + 1);
    } else {
      setPhase('results');
    }
  }

  function retake() {
    setCurrent(0);
    setCountdown(0);
    setAnswers(questions.map(() => ({ selected: null, submitted: false, correct: false })));
    setPhase('answering');
  }

  // ── Idle ──
  if (phase === 'idle') {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-[#1f2433] bg-slate-50 dark:bg-[#10131d] p-6 text-center">
        <p className="text-2xl mb-2">🧩</p>
        <p className="font-semibold text-slate-800 dark:text-[#e8ebf4] mb-1">Ready to test yourself?</p>
        <p className="text-sm text-slate-500 dark:text-[#8b93a8] mb-4">{questions.length} questions · explanations shown after</p>
        <button
          onClick={() => setPhase('answering')}
          className="px-5 py-2.5 bg-brand-600 text-white font-semibold rounded-xl hover:bg-brand-700 transition-colors shadow-sm"
        >
          Take the quiz →
        </button>
      </div>
    );
  }

  // ── Results ──
  if (phase === 'results') {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-[#1f2433] bg-white dark:bg-[#10131d] overflow-hidden">
        {/* Score header */}
        <div className={cn(
          'px-6 py-5 text-center',
          score === questions.length ? 'bg-green-50 dark:bg-emerald-950/40' : 'bg-blue-50 dark:bg-blue-950/35'
        )}>
          <p className="text-3xl font-black text-slate-900 dark:text-[#e8ebf4]">
            {score} / {questions.length}
          </p>
          <p className="text-sm text-slate-600 dark:text-[#c9d1e6] mt-1">
            {score === questions.length
              ? '🎉 Perfect! You got them all.'
              : score >= questions.length / 2
              ? '👍 Good work — check the explanations below.'
              : '📖 Review the explanations and try again.'}
          </p>
        </div>

        {/* Per-question explanation */}
        <div className="divide-y divide-slate-100 dark:divide-[#1f2433]">
          {questions.map((q, i) => (
            <div key={q.id} className="px-6 py-5">
              <div className="flex items-start gap-3">
                <span className="text-lg flex-shrink-0 mt-0.5">
                  {answers[i].correct ? '✅' : '❌'}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800 dark:text-[#e8ebf4] mb-2">
                    <QuizRichText text={q.text} />
                  </p>
                  {q.kind === 'mcq' && q.options && (
                    <p className="text-sm text-green-700 dark:text-emerald-300 mb-2">
                      ✓ Correct answer: <strong><QuizRichText text={q.options[q.correctIndex ?? 0]} /></strong>
                    </p>
                  )}
                  {q.kind === 'numeric' && q.correctValue !== undefined && (
                    <p className="text-sm text-green-700 dark:text-emerald-300 mb-2">
                      ✓ Correct value: <strong>{q.correctValue}</strong>
                    </p>
                  )}
                  <p className="text-sm text-slate-600 dark:text-[#c9d1e6] leading-relaxed">
                    <QuizRichText text={q.explanation} />
                  </p>
                  {q.figureHint && (
                    <p className="mt-2 text-xs text-brand-600 dark:text-[#7aa2ff] font-medium">
                      🔭 <QuizRichText text={q.figureHint} />
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="px-6 py-4 bg-slate-50 dark:bg-[#141926] border-t border-slate-200 dark:border-[#1f2433] flex justify-center">
          <button
            onClick={retake}
            className="px-5 py-2.5 border border-slate-300 dark:border-[#283044] text-slate-700 dark:text-[#e8ebf4] font-semibold rounded-xl hover:bg-white dark:hover:bg-[#1a2030] transition-colors"
          >
            ↺ Retake quiz
          </button>
        </div>
      </div>
    );
  }

  // ── Answering ──
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-[#1f2433] bg-white dark:bg-[#10131d] overflow-hidden">
      {/* Progress bar */}
      <div className="h-1 bg-slate-100 dark:bg-[#1f2433]">
        <div
          className="h-full bg-brand-500 dark:bg-[#7aa2ff] transition-all"
          style={{ width: `${((current + 1) / questions.length) * 100}%` }}
        />
      </div>

      <div className="px-6 py-5">
        {/* Counter */}
        <p className="text-xs font-semibold text-slate-400 dark:text-[#8b93a8] mb-3">
          Question {current + 1} of {questions.length}
        </p>

        {/* Question */}
        <p className="text-base font-semibold text-slate-900 dark:text-[#e8ebf4] mb-5 leading-snug">
          <QuizRichText text={q.text} />
        </p>

        {/* MCQ options */}
        {q.kind === 'mcq' && q.options && (
          <div className="space-y-2 mb-5">
            {q.options.map((opt, idx) => (
              <button
                key={idx}
                onClick={() => selectOption(idx)}
                className={cn('quiz-option', {
                  'selected':  !ans.submitted && ans.selected === idx,
                  'correct':   ans.submitted && idx === q.correctIndex,
                  'incorrect': ans.submitted && ans.selected === idx && idx !== q.correctIndex,
                })}
              >
                <span className="font-semibold text-slate-400 dark:text-[#8b93a8] mr-2">
                  {String.fromCharCode(65 + idx)}.
                </span>
                <QuizRichText text={opt} />
              </button>
            ))}
          </div>
        )}

        {/* Numeric input */}
        {q.kind === 'numeric' && (
          <div className="mb-5">
            <input
              type="number"
              value={ans.selected ?? ''}
              placeholder="Your answer"
              disabled={ans.submitted}
              onChange={(e) =>
                setAnswers((prev) =>
                  prev.map((a, i) => (i === current ? { ...a, selected: e.target.value } : a))
                )
              }
              className="w-40 px-3 py-2 rounded-xl border-2 border-slate-200 dark:border-[#242a3d] bg-white dark:bg-[#0b0e17] text-slate-900 dark:text-[#e8ebf4] focus:outline-none focus:border-brand-400 dark:focus:border-[#7aa2ff] text-sm"
            />
          </div>
        )}

        {/* Explanation (shown after submitting) */}
        {ans.submitted && (
          <div className={cn(
            'rounded-xl px-4 py-3 mb-4 text-sm transition-all',
            ans.correct
              ? 'bg-green-50 dark:bg-emerald-950/40 text-green-900 dark:text-emerald-200 border border-green-200 dark:border-emerald-800/60'
              : 'bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 border border-amber-200 dark:border-amber-800/60'
          )}>
            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-2">
              <p className="font-bold text-sm">
                {ans.correct ? '✅ Correct!' : '❌ Not quite.'}
              </p>
              {!ans.correct && countdown > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700/60 animate-pulse">
                  <span>⏳ Read the notes</span>
                  <span className="font-mono font-bold text-amber-900 dark:text-amber-100">{countdown}s</span>
                </span>
              )}
            </div>
            <p className="leading-relaxed text-slate-700 dark:text-[#c9d1e6]">
              <QuizRichText text={q.explanation} />
            </p>
            {q.figureHint && (
              <p className="mt-2 text-xs font-medium text-brand-700 dark:text-[#7aa2ff]">
                🔭 <QuizRichText text={q.figureHint} />
              </p>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          {!ans.submitted ? (
            <button
              onClick={submitAnswer}
              disabled={ans.selected === null || String(ans.selected).trim() === ''}
              className="px-5 py-2 bg-brand-600 text-white font-semibold rounded-xl hover:bg-brand-700 disabled:opacity-40 transition-colors"
            >
              Check answer
            </button>
          ) : (
            <button
              onClick={next}
              disabled={countdown > 0}
              className={cn(
                'px-5 py-2 font-semibold rounded-xl transition-all inline-flex items-center gap-2',
                countdown > 0
                  ? 'bg-slate-100 dark:bg-[#161b29] text-slate-400 dark:text-[#5c6480] border border-slate-200 dark:border-[#1f2433] cursor-not-allowed shadow-none'
                  : 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm active:scale-[0.98]'
              )}
            >
              {countdown > 0 ? (
                <>
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-200 dark:bg-[#242b3d] text-slate-600 dark:text-[#c9d1e6] text-xs font-bold font-mono">
                    {countdown}
                  </span>
                  <span>
                    {current < questions.length - 1
                      ? `Next question (${countdown}s)`
                      : `See results (${countdown}s)`}
                  </span>
                </>
              ) : (
                <span>{current < questions.length - 1 ? 'Next question →' : 'See results →'}</span>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
