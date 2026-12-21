'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, ArrowRight, FlaskConical, BookOpen } from 'lucide-react';
import { toc } from '@/lib/toc';
import {
  buildTopicSearchHref,
  matchesTopicSearch,
  notifyLessonSearchNavigate,
} from '@/lib/searchIndex';
import { SIMULATIONS } from '@/lib/simulations';

interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  kind: 'sim' | 'lesson';
  live?: boolean;
}

export function CommandSearch({ isDark }: { isDark: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
        return;
      }
      if (
        e.key === '/' &&
        !open &&
        !(e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement ||
          e.target instanceof HTMLSelectElement)
      ) {
        e.preventDefault();
        setOpen(true);
      }
      if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const out: SearchResult[] = [];

    // Matching simulations
    Object.values(SIMULATIONS).forEach((s) => {
      if (!q || s.name.toLowerCase().includes(q) || s.subject.toLowerCase().includes(q)) {
        out.push({
          id: `sim-${s.id}`,
          title: `${s.name} Simulation`,
          subtitle: `${s.subject} · Interactive 3D`,
          href: `/simulate/${s.id}`,
          kind: 'sim',
          live: true,
        });
      }
    });

    // Matching lessons from TOC
    for (const part of toc) {
      for (const chap of part.chapters) {
        for (const sub of chap.subchapters) {
          const m = matchesTopicSearch(part.title, chap.title, sub.title, sub.slug, q);
          if (m.matched) {
            const base = `/learn/${part.slug}/${chap.slug}/${sub.slug}`;
            const inner = q ? m.innerMatch : null;
            out.push({
              id: `lesson-${chap.slug}-${sub.slug}`,
              title: sub.title,
              subtitle: inner
                ? `${chap.title} · ${inner.label}`
                : `${part.title} · ${chap.title}`,
              href: buildTopicSearchHref(base, inner, q),
              kind: 'lesson',
              live: Boolean(sub.done),
            });
          }
          if (out.length >= 12) return out;
        }
      }
    }
    return out;
  }, [query]);

  const navigate = (href: string) => {
    setOpen(false);
    notifyLessonSearchNavigate(href);
    router.push(href);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && results[activeIdx]) {
      e.preventDefault();
      navigate(results[activeIdx].href);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Quick search (⌘K or /)"
        aria-label="Open quick search"
        className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 sm:w-auto sm:px-2.5 rounded-full text-xs font-medium border transition-colors cursor-pointer shrink-0 ${
          isDark
            ? 'border-[#1f2433] bg-[#10131d] text-[#8b93a8] hover:text-[#e8ebf4] hover:border-[#7aa2ff]'
            : 'border-[#dbd1b5] bg-[#faf6eb] text-stone-700 hover:bg-[#efe7d2]'
        }`}
      >
        <Search className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden lg:inline">Search</span>
        <kbd
          className={`hidden xl:inline text-[10px] px-1.5 py-0.2 rounded ${
            isDark ? 'bg-[#171c2b] text-[#8b93a8]' : 'bg-[#ede5cb] text-stone-600'
          }`}
        >
          ⌘K
        </kbd>
      </button>

      {open && (
        <div
          className={`fixed inset-0 z-50 backdrop-blur-xs flex items-start justify-center pt-[12vh] px-4 ${
            isDark ? 'bg-black/60' : 'bg-stone-900/35'
          }`}
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Quick search"
        >
          <div
            className={`w-full max-w-lg rounded-2xl border overflow-hidden transition-colors ${
              isDark
                ? 'border-[#1f2433] bg-[#10131d] text-[#e8ebf4] shadow-2xl'
                : 'border-[#ded5bd] bg-[#fcfaf2] text-stone-900 shadow-[0_24px_60px_rgba(40,30,10,0.18)]'
            }`}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
          >
            <div
              className={`flex items-center gap-2.5 px-4 py-3 border-b ${
                isDark
                  ? 'border-[#1f2433] bg-[#10131d]'
                  : 'border-[#e5ddc4] bg-[#f8f4e6]/80'
              }`}
            >
              <Search
                className={`w-4 h-4 flex-shrink-0 ${
                  isDark ? 'text-[#8b93a8]' : 'text-stone-500'
                }`}
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIdx(0);
                }}
                placeholder="Search lessons, concepts, or simulations..."
                className={`flex-1 bg-transparent text-sm focus:outline-none ${
                  isDark
                    ? 'text-[#e8ebf4] placeholder:text-[#5c6480]'
                    : 'text-stone-900 placeholder:text-stone-400'
                }`}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setActiveIdx(0);
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear query"
                  className={`text-[11px] font-medium px-2 py-0.5 rounded-md border transition-colors cursor-pointer ${
                    isDark
                      ? 'border-[#1f2433] text-[#8b93a8] hover:text-[#e8ebf4] hover:bg-[#1a2030]'
                      : 'border-[#dbd1b5] bg-[#fcfaf2] text-stone-600 hover:text-stone-900 hover:bg-[#efe7d2]'
                  }`}
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close search"
                className={`p-1 rounded-lg transition-colors cursor-pointer ${
                  isDark
                    ? 'text-[#8b93a8] hover:text-[#e8ebf4] hover:bg-[#1a2030]'
                    : 'text-stone-500 hover:text-stone-900 hover:bg-[#ede5cb]'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[340px] overflow-y-auto p-2 space-y-0.5">
              {results.length === 0 ? (
                <div
                  className={`py-8 text-center text-xs ${
                    isDark ? 'text-[#8b93a8]' : 'text-stone-500'
                  }`}
                >
                  No lessons or simulations matched &ldquo;{query}&rdquo;.
                </div>
              ) : (
                results.map((item, idx) => {
                  const isActive = idx === activeIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.href)}
                      onMouseEnter={() => setActiveIdx(idx)}
                      className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors cursor-pointer ${
                        isActive
                          ? isDark
                            ? 'bg-[#7aa2ff]/15 text-[#e8ebf4]'
                            : 'bg-brand-50 text-stone-900 ring-1 ring-brand-200/80'
                          : isDark
                          ? 'text-[#8b93a8] hover:text-[#e8ebf4] hover:bg-[#151a28]'
                          : 'text-stone-700 hover:bg-[#f5eed7]/80'
                      }`}
                    >
                      {item.kind === 'sim' ? (
                        <FlaskConical
                          className={`w-4 h-4 flex-shrink-0 ${
                            isDark ? 'text-[#7aa2ff]' : 'text-brand-600'
                          }`}
                        />
                      ) : (
                        <BookOpen
                          className={`w-4 h-4 flex-shrink-0 ${
                            isDark ? 'text-[#9ee6b8]' : 'text-emerald-600'
                          }`}
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-medium truncate ${
                              isDark ? 'text-[#e8ebf4]' : 'text-stone-900'
                            }`}
                          >
                            {item.title}
                          </span>
                          {item.kind === 'lesson' && (
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-full shrink-0 ${
                                item.live
                                  ? isDark
                                    ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/50'
                                    : 'bg-emerald-100 text-emerald-800'
                                  : isDark
                                  ? 'bg-[#1a2030] text-[#6f7891]'
                                  : 'bg-stone-200/80 text-stone-500'
                              }`}
                            >
                              {item.live ? 'Live' : 'Soon'}
                            </span>
                          )}
                        </div>
                        <div
                          className={`text-[11px] truncate ${
                            isDark ? 'text-[#8b93a8]' : 'text-stone-500'
                          }`}
                        >
                          {item.subtitle}
                        </div>
                      </div>
                      <ArrowRight
                        className={`w-3.5 h-3.5 flex-shrink-0 ${
                          isActive
                            ? isDark
                              ? 'text-[#7aa2ff]'
                              : 'text-brand-600'
                            : isDark
                            ? 'text-[#5c6480]'
                            : 'text-stone-400'
                        }`}
                      />
                    </button>
                  );
                })
              )}
            </div>

            {/* Keyboard Hints Footer */}
            <div
              className={`px-4 py-2 border-t text-[11px] flex items-center justify-between ${
                isDark
                  ? 'border-[#1f2433] bg-[#0d1018] text-[#5c6480]'
                  : 'border-[#e5ddc4] bg-[#f8f4e6]/70 text-stone-500'
              }`}
            >
              <span>↑↓ navigate · ↵ open</span>
              <span>Esc to close</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
