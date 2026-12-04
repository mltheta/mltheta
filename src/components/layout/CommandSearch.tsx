'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, ArrowRight, FlaskConical, BookOpen } from 'lucide-react';
import { toc } from '@/lib/toc';
import { matchesTopicSearch } from '@/lib/searchIndex';
import { CONCEPTS } from '@/lib/concepts';

interface SearchResult {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  kind: 'sim' | 'lesson';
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
    CONCEPTS.filter((c) => c.hasSim).forEach((c) => {
      if (!q || c.name.toLowerCase().includes(q) || c.subject.toLowerCase().includes(q)) {
        out.push({
          id: `sim-${c.id}`,
          title: `${c.name} Simulation`,
          subtitle: `${c.subject} · Interactive 3D`,
          href: '/simulate',
          kind: 'sim',
        });
      }
    });

    // Matching lessons from TOC
    for (const part of toc) {
      for (const chap of part.chapters) {
        for (const sub of chap.subchapters) {
          const m = matchesTopicSearch(part.title, chap.title, sub.title, sub.slug, q);
          if (m.matched) {
            out.push({
              id: `lesson-${chap.slug}-${sub.slug}`,
              title: sub.title,
              subtitle: `${part.title} · ${chap.title}`,
              href: `/learn/${part.slug}/${chap.slug}/${sub.slug}`,
              kind: 'lesson',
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
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
          isDark
            ? 'border-[#1f2433] text-[#8b93a8] hover:text-[#e8ebf4] hover:border-[#7aa2ff]'
            : 'border-[#dbd1b5] bg-[#faf6eb] text-stone-700 hover:bg-[#efe7d2]'
        }`}
      >
        <Search className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Search</span>
        <kbd
          className={`hidden md:inline text-[10px] px-1.5 py-0.2 rounded ${
            isDark ? 'bg-[#10131d] text-[#8b93a8]' : 'bg-[#ede5cb] text-stone-600'
          }`}
        >
          ⌘K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-[12vh] px-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[#1f2433] bg-[#10131d] text-[#e8ebf4] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#1f2433]">
              <Search className="w-4 h-4 text-[#8b93a8] flex-shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIdx(0);
                }}
                placeholder="Search lessons, concepts, or simulations..."
                className="flex-1 bg-transparent text-sm text-[#e8ebf4] placeholder:text-[#5c6480] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close search"
                className="p-1 text-[#8b93a8] hover:text-[#e8ebf4]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[340px] overflow-y-auto p-2">
              {results.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#8b93a8]">
                  No lessons or simulations matched &ldquo;{query}&rdquo;.
                </div>
              ) : (
                results.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.href)}
                    onMouseEnter={() => setActiveIdx(idx)}
                    className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors cursor-pointer ${
                      idx === activeIdx ? 'bg-[#7aa2ff]/15 text-[#e8ebf4]' : 'text-[#8b93a8] hover:text-[#e8ebf4]'
                    }`}
                  >
                    {item.kind === 'sim' ? (
                      <FlaskConical className="w-4 h-4 text-[#7aa2ff] flex-shrink-0" />
                    ) : (
                      <BookOpen className="w-4 h-4 text-[#9ee6b8] flex-shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-[#e8ebf4] truncate">{item.title}</div>
                      <div className="text-[11px] text-[#8b93a8] truncate">{item.subtitle}</div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#5c6480] flex-shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
