'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Compass,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from 'lucide-react';
import { toc } from '@/lib/toc';
import { matchesTopicSearch } from '@/lib/searchIndex';
import { useMobileNav } from '@/components/layout/MobileNavContext';
import { useCompletedSlugs } from '@/lib/progress';
import { CURRENT_APP_VERSION } from '@/lib/appUpdater';

export function Sidebar() {
  const { isOpen, close, isDesktopCollapsed, toggleDesktopCollapsed } = useMobileNav();
  const completed = useCompletedSlugs();
  const [search, setSearch] = useState('');
  const pathname = usePathname();
  const isHome = pathname === '/';

  // Determine active part slug from /learn/[part]/...
  const activePartSlug = useMemo(() => {
    const parts = pathname.split('/').filter(Boolean);
    return parts[0] === 'learn' && parts[1] ? parts[1] : null;
  }, [pathname]);

  // Collapsible Part accordions (default: active part or Part 0 open)
  const [expandedParts, setExpandedParts] = useState<Record<string, boolean>>(() => ({
    [activePartSlug ?? toc[0]?.slug ?? '']: true,
  }));

  useEffect(() => {
    if (activePartSlug) {
      setExpandedParts((prev) => ({ ...prev, [activePartSlug]: true }));
    }
  }, [activePartSlug]);

  const togglePart = (slug: string) => {
    setExpandedParts((prev) => ({ ...prev, [slug]: !prev[slug] }));
  };

  // Total topics in TOC
  const totalTopics = toc.reduce(
    (acc, part) => acc + part.chapters.reduce((cAcc, chap) => cAcc + chap.subchapters.length, 0),
    0
  );
  const doneCount = completed.size;
  const progressPct = totalTopics > 0 ? Math.round((doneCount / totalTopics) * 100) : 0;

  const query = search.trim().toLowerCase();

  // Pre-filter TOC so we can also show a clean empty state
  const filteredParts = useMemo(() => {
    return toc
      .map((part) => {
        const filteredChapters = part.chapters
          .map((chap) => {
            const matchedSubs = chap.subchapters
              .map((sub) => ({
                sub,
                match: matchesTopicSearch(part.title, chap.title, sub.title, sub.slug, query),
              }))
              .filter((item) => item.match.matched);
            return { ...chap, matchedSubs };
          })
          .filter((chap) => chap.matchedSubs.length > 0);

        const totalInPart = part.chapters.reduce((s, c) => s + c.subchapters.length, 0);
        const liveInPart = part.chapters.reduce(
          (s, c) => s + c.subchapters.filter((sub) => sub.done).length,
          0
        );

        return { part, filteredChapters, totalInPart, liveInPart };
      })
      .filter((item) => !query || item.filteredChapters.length > 0);
  }, [query]);

  return (
    <>
      {/* Floating Desktop Show Sidebar Button (when collapsed) */}
      {!isHome && isDesktopCollapsed && (
        <button
          type="button"
          onClick={toggleDesktopCollapsed}
          title="Show sidebar"
          aria-label="Show sidebar"
          className="hidden md:inline-flex items-center gap-1.5 fixed left-3 top-[calc(var(--header-height)+12px)] z-30
                     px-2.5 py-2 rounded-xl bg-[#fcfaf2]/95 backdrop-blur border border-[#d4c6a0]
                     text-stone-700 hover:text-brand-700 hover:border-brand-300 shadow-sm transition-all cursor-pointer"
        >
          <PanelLeftOpen className="w-4 h-4" />
        </button>
      )}

      {/* Mobile Dimmed Backdrop Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 md:hidden transition-opacity animate-in fade-in duration-200"
          onClick={close}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Drawer */}
      <aside
        className={`fixed left-0 top-0 md:top-[var(--header-height)] bottom-0
          h-full md:h-[calc(100vh-var(--header-height))]
          w-[300px] max-w-[85vw] md:w-[var(--sidebar-width)]
          bg-[#ede5cb] border-r border-[#d4c6a0] overflow-hidden z-50
          shadow-2xl md:shadow-[1px_0_3px_0_rgba(0,0,0,0.03)]
          transition-transform duration-300 ease-out flex flex-col
          ${isHome ? 'md:hidden' : ''}
          ${
            isOpen
              ? 'translate-x-0'
              : `-translate-x-full ${isHome || isDesktopCollapsed ? '' : 'md:translate-x-0'}`
          }`}
      >
        {/* Mobile Drawer Header (Hidden on Desktop) */}
        <div className="flex items-center justify-between px-4 h-[var(--header-height)] border-b border-[#d4c6a0] md:hidden flex-shrink-0 bg-[#eae1c5]">
          <Link href="/" onClick={close} className="flex items-center gap-2.5 font-bold text-stone-900">
            <Image
              src="/logo.png"
              alt="MLTheta Logo"
              width={28}
              height={28}
              className="w-7 h-7 object-contain drop-shadow-xs"
            />
            <span className="text-lg tracking-tight">
              ML<span className="text-brand-600">Theta</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={close}
            className="p-2 -mr-1.5 rounded-lg text-stone-600 hover:text-stone-900 hover:bg-[#ded1af] transition-colors"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search, Progress & Desktop Collapse Header */}
        <div className="p-3.5 border-b border-[#d4c6a0] bg-[#e5dcbf]/85 flex-shrink-0 space-y-2.5">
          {/* Search Box + Desktop Collapse Button */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search topics (e.g. PCA, rank)..."
                className="w-full text-xs pl-8 pr-7 py-1.5 rounded-lg border border-[#cbbe99] bg-[#faf6eb] text-stone-900
                           focus:outline-none focus:ring-1 focus:ring-brand-500 focus:bg-white placeholder:text-stone-500"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-800 p-0.5 rounded"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {!isHome && (
              <button
                type="button"
                onClick={toggleDesktopCollapsed}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className="hidden md:inline-flex items-center justify-center p-1.5 rounded-lg border border-[#cbbe99] bg-[#faf6eb]
                           text-stone-600 hover:text-brand-700 hover:border-brand-300 transition-colors flex-shrink-0 cursor-pointer"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Mastery Progress Bar */}
          <div>
            <div className="flex justify-between items-center text-[11px] text-stone-700 mb-1">
              <span className="font-semibold text-stone-900">Checklist Mastery</span>
              <span className="font-mono text-brand-800 font-bold">
                {doneCount} / {totalTopics} ({progressPct}%)
              </span>
            </div>
            <div className="h-1.5 w-full bg-[#d2c49c] rounded-full overflow-hidden">
              <div
                className="h-full bg-brand-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Scrollable Navigation */}
        <nav aria-label="Curriculum navigation" className="p-3 flex-1 overflow-y-auto">
          {/* Quick links to curriculum and resources */}
          <div className="pb-2.5 mb-3 border-b border-[#d4c6a0] space-y-1.5">
            <Link
              href="/learn"
              onClick={close}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors group shadow-2xs ${
                pathname === '/learn'
                  ? 'bg-brand-50 text-brand-700 border-brand-200'
                  : 'text-stone-900 bg-[#f5eed7] hover:bg-[#ded1af] hover:text-brand-700 border-[#d2c49c]'
              }`}
            >
              <Compass className="w-3.5 h-3.5 text-brand-600 flex-shrink-0" />
              <span>All Curriculum Directory</span>
              <ArrowRight className="w-3.5 h-3.5 ml-auto text-stone-400 group-hover:text-brand-700" />
            </Link>
            <Link
              href="/resources"
              onClick={close}
              className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors group shadow-2xs ${
                pathname === '/resources'
                  ? 'bg-brand-50 text-brand-700 border-brand-200'
                  : 'text-stone-900 bg-[#f5eed7] hover:bg-[#ded1af] hover:text-brand-700 border-[#d2c49c]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-brand-600 flex-shrink-0" />
              <span>Resources &amp; GitHub Code</span>
              <ArrowRight className="w-3.5 h-3.5 ml-auto text-stone-400 group-hover:text-brand-700" />
            </Link>
          </div>

          {filteredParts.length === 0 ? (
            <div className="text-center py-8 px-3">
              <p className="text-xs font-semibold text-stone-700">
                No topics matched &ldquo;{search}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setSearch('')}
                className="mt-2.5 px-3 py-1 rounded-lg text-xs font-semibold bg-[#f5eed7] text-brand-700 border border-[#d2c49c] hover:bg-[#ded1af] transition-colors cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredParts.map(({ part, filteredChapters, totalInPart, liveInPart }) => {
                const isExpanded = Boolean(query) || Boolean(expandedParts[part.slug]);
                const isPartActive = pathname === `/learn/${part.slug}`;

                return (
                  <div
                    key={part.slug}
                    className="rounded-xl border border-[#d4c6a0]/80 bg-[#f5eed7]/45 overflow-hidden"
                  >
                    {/* Part Accordion Header */}
                    <div className="flex items-center justify-between gap-1 px-2 py-1.5 bg-[#eae1c5]/70">
                      <button
                        type="button"
                        onClick={() => togglePart(part.slug)}
                        aria-expanded={isExpanded}
                        className="flex items-center gap-2 text-left flex-1 min-w-0 py-0.5 px-1 rounded hover:bg-[#ded1af]/60 transition-colors cursor-pointer"
                      >
                        <span className="text-sm flex-shrink-0">{part.icon}</span>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-stone-800 truncate">
                          {part.title}
                        </span>
                      </button>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold tabular-nums ${
                            liveInPart > 0
                              ? 'bg-emerald-100/80 text-emerald-800'
                              : 'bg-stone-200/70 text-stone-600'
                          }`}
                          title={`${liveInPart} of ${totalInPart} topics live`}
                        >
                          {liveInPart}/{totalInPart}
                        </span>
                        <Link
                          href={`/learn/${part.slug}`}
                          onClick={close}
                          title={`Open ${part.title}`}
                          aria-label={`Open ${part.title}`}
                          className={`p-1 rounded transition-colors ${
                            isPartActive
                              ? 'text-brand-700 bg-brand-100'
                              : 'text-stone-500 hover:text-brand-700 hover:bg-[#ded1af]'
                          }`}
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => togglePart(part.slug)}
                          aria-label={isExpanded ? `Collapse ${part.title}` : `Expand ${part.title}`}
                          className="p-1 rounded text-stone-500 hover:text-stone-800 hover:bg-[#ded1af] transition-colors cursor-pointer"
                        >
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-200 ${
                              isExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Chapters & Subchapters */}
                    {isExpanded && (
                      <div className="px-2 py-2 space-y-2.5 border-t border-[#d4c6a0]/60">
                        {filteredChapters.map((chapter) => (
                          <div key={chapter.slug}>
                            <Link
                              href={`/learn/${part.slug}/${chapter.slug}`}
                              onClick={close}
                              className={`block px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide transition-colors ${
                                pathname === `/learn/${part.slug}/${chapter.slug}`
                                  ? 'text-brand-700'
                                  : 'text-stone-600 hover:text-brand-700'
                              }`}
                            >
                              {chapter.title}
                            </Link>

                            <div className="space-y-0.5 mt-1">
                              {chapter.matchedSubs.map(({ sub, match }) => {
                                const isUserDone = completed.has(sub.slug);
                                const isLive = Boolean(sub.done);
                                const basePath = `/learn/${part.slug}/${chapter.slug}/${sub.slug}`;
                                const isActive = pathname === basePath;
                                const inner = query ? match.innerMatch : null;
                                const href = inner?.anchor ? `${basePath}#${inner.anchor}` : basePath;

                                return (
                                  <Link
                                    key={sub.slug}
                                    href={href}
                                    onClick={close}
                                    className={`flex items-start gap-2 px-2.5 py-1.5 text-xs rounded-lg transition-colors group ${
                                      isActive
                                        ? 'bg-brand-50 text-brand-700 font-semibold border border-brand-200/90 shadow-2xs'
                                        : isUserDone
                                        ? 'text-stone-900 font-medium hover:bg-emerald-100/70'
                                        : isLive
                                        ? 'text-stone-800 hover:text-brand-700 hover:bg-[#e5dcbf]'
                                        : 'text-stone-500 hover:text-stone-700 hover:bg-[#e5dcbf]/60'
                                    }`}
                                  >
                                    {isUserDone ? (
                                      <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 text-emerald-600 flex-shrink-0" />
                                    ) : (
                                      <span
                                        className={`w-1.5 h-1.5 mt-1.5 rounded-full flex-shrink-0 ml-1 mr-1 ${
                                          isActive
                                            ? 'bg-brand-600'
                                            : isLive
                                            ? 'bg-emerald-500'
                                            : 'bg-stone-300'
                                        }`}
                                      />
                                    )}

                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center justify-between gap-1.5">
                                        <span className="truncate">{sub.title}</span>
                                        {!isLive && (
                                          <span className="text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.2 rounded bg-stone-200/70 text-stone-500 flex-shrink-0">
                                            Soon
                                          </span>
                                        )}
                                      </div>
                                      {inner && (
                                        <span className="block text-[10px] text-brand-700 truncate mt-0.5">
                                          ↳{' '}
                                          {inner.type === 'section'
                                            ? `Section: ${inner.label}`
                                            : inner.type === 'keyword'
                                            ? `Covers: ${inner.label}`
                                            : inner.label}
                                        </span>
                                      )}
                                    </div>
                                  </Link>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </nav>

        {/* About Section at the bottom */}
        <div className="p-3 border-t border-[#d4c6a0] bg-[#e5dcbf]/85 flex-shrink-0">
          <div className="flex items-center justify-between px-3 py-2 rounded-xl border border-[#d2c49c] bg-[#f5eed7] shadow-2xs">
            <Link
              href="/about"
              onClick={close}
              className="text-xs font-bold text-stone-900 hover:text-brand-700 transition-colors flex items-center gap-2 group"
            >
              <Image
                src="/logo.png"
                alt="MLTheta Logo"
                width={20}
                height={20}
                className="w-5 h-5 object-contain"
              />
              <span>
                About ML<span className="text-brand-600">Theta</span>
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-brand-700" />
            </Link>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#ded1af] text-stone-900 border border-[#cbbe99] font-mono">
              v{CURRENT_APP_VERSION}
            </span>
          </div>
        </div>
      </aside>
    </>
  );
}
