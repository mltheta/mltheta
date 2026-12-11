'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Compass,
  FlaskConical,
  GitPullRequest,
  Languages,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { isFullBleedRoute } from '@/components/layout/MainContent';
import { toc } from '@/lib/toc';
import { matchesTopicSearch } from '@/lib/searchIndex';
import { useMobileNav } from '@/components/layout/MobileNavContext';
import { useAppState } from '@/components/layout/AppStateContext';
import { GITHUB_URL } from '@/lib/concepts';
import { openExternalUrl } from '@/lib/externalLinks';
import { useCompletedSlugs } from '@/lib/progress';
import { CURRENT_APP_VERSION } from '@/lib/appUpdater';

export function Sidebar() {
  const { isOpen, close, isDesktopCollapsed, toggleDesktopCollapsed } = useMobileNav();
  const { lang, toggleLang, theme, toggleTheme, t } = useAppState();
  const completed = useCompletedSlugs();
  const isDark = theme === 'dark';
  const [search, setSearch] = useState('');
  const [liveOnly, setLiveOnly] = useState(false);
  const pathname = usePathname();
  const hideDesktop = isFullBleedRoute(pathname);

  // Determine active part & chapter slugs from /learn/[part]/[chapter]/...
  const { activePartSlug, activeChapterSlug } = useMemo(() => {
    const parts = pathname.split('/').filter(Boolean);
    return {
      activePartSlug: parts[0] === 'learn' && parts[1] ? parts[1] : null,
      activeChapterSlug: parts[0] === 'learn' && parts[2] ? parts[2] : null,
    };
  }, [pathname]);

  // Collapsible Part & Chapter accordions
  const [expandedParts, setExpandedParts] = useState<Record<string, boolean>>(() => ({
    [activePartSlug ?? toc[0]?.slug ?? '']: true,
  }));
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>(() => ({
    [activeChapterSlug ?? toc[0]?.chapters[0]?.slug ?? '']: true,
  }));

  useEffect(() => {
    if (activePartSlug) {
      setExpandedParts((prev) => ({ ...prev, [activePartSlug]: true }));
    }
    if (activeChapterSlug) {
      setExpandedChapters((prev) => ({ ...prev, [activeChapterSlug]: true }));
    }
  }, [activePartSlug, activeChapterSlug]);

  const togglePart = (slug: string) => {
    setExpandedParts((prev) => ({ ...prev, [slug]: !prev[slug] }));
  };

  const toggleChapter = (slug: string) => {
    setExpandedChapters((prev) => ({ ...prev, [slug]: !prev[slug] }));
  };

  // Total & live counts
  const { totalTopics, liveTopics } = useMemo(() => {
    let total = 0;
    let live = 0;
    for (const part of toc) {
      for (const chap of part.chapters) {
        total += chap.subchapters.length;
        live += chap.subchapters.filter((s) => s.done).length;
      }
    }
    return { totalTopics: total, liveTopics: live };
  }, []);

  const doneCount = completed.size;
  const progressPct = totalTopics > 0 ? Math.round((doneCount / totalTopics) * 100) : 0;

  const query = search.trim().toLowerCase();

  // Filter TOC by search query and liveOnly toggle
  const filteredParts = useMemo(() => {
    return toc
      .map((part) => {
        const filteredChapters = part.chapters
          .map((chap) => {
            const matchedSubs = chap.subchapters
              .filter((sub) => (!liveOnly || Boolean(sub.done)))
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
      .filter((item) => item.filteredChapters.length > 0);
  }, [query, liveOnly]);

  return (
    <>
      {/* Floating Desktop Show Sidebar Button (when collapsed) */}
      {!hideDesktop && isDesktopCollapsed && (
        <button
          type="button"
          onClick={toggleDesktopCollapsed}
          title="Show sidebar"
          aria-label="Show sidebar"
          className="hidden md:inline-flex items-center gap-1.5 fixed left-3 top-[calc(var(--header-height)+12px)] z-30
                     px-2.5 py-2 rounded-xl bg-[#fcfaf2]/95 dark:bg-[#10131d]/95 backdrop-blur border border-[#d4c6a0] dark:border-[#1f2433]
                     text-stone-700 dark:text-[#c9d1e6] hover:text-brand-700 dark:hover:text-[#7aa2ff] hover:border-brand-300 dark:hover:border-[#344060] shadow-sm transition-all cursor-pointer"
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
          bg-[#ede5cb] dark:bg-[#0d1018] border-r border-[#d4c6a0] dark:border-[#1f2433] overflow-hidden z-50
          shadow-2xl md:shadow-[1px_0_3px_0_rgba(0,0,0,0.03)]
          transition-transform duration-300 ease-out flex flex-col
          ${hideDesktop ? 'md:hidden' : ''}
          ${
            isOpen
              ? 'translate-x-0'
              : `-translate-x-full ${hideDesktop || isDesktopCollapsed ? '' : 'md:translate-x-0'}`
          }`}
      >
        {/* Mobile Drawer Header (Hidden on Desktop) */}
        <div className="flex items-center justify-between px-4 h-[var(--header-height)] border-b border-[#d4c6a0] dark:border-[#1f2433] md:hidden flex-shrink-0 bg-[#eae1c5] dark:bg-[#10131d]">
          <Link href="/" onClick={close} className="flex items-center gap-2.5 font-bold text-stone-900 dark:text-[#e8ebf4]">
            <Image
              src="/logo.png"
              alt="MLTheta Logo"
              width={28}
              height={28}
              className="w-7 h-7 object-contain drop-shadow-xs"
            />
            <span className="text-lg tracking-tight">
              ML<span className="text-brand-600 dark:text-[#7aa2ff]">Theta</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={close}
            className="p-2 -mr-1.5 rounded-lg text-stone-600 dark:text-[#8b93a8] hover:text-stone-900 dark:hover:text-[#e8ebf4] hover:bg-[#ded1af] dark:hover:bg-[#1f2433] transition-colors"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile Primary Navigation & Preferences (mirrors desktop header options) */}
        <div className="md:hidden px-3 py-2.5 border-b border-[#d4c6a0] dark:border-[#1f2433] bg-[#eae1c5]/70 dark:bg-[#0f131f] flex-shrink-0 space-y-2">
          <div className="grid grid-cols-3 gap-1.5">
            <Link
              href="/plan"
              onClick={close}
              className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                pathname.startsWith('/plan')
                  ? 'bg-brand-600 text-white border-brand-600 dark:bg-[#7aa2ff] dark:text-[#0a0c13] dark:border-[#7aa2ff]'
                  : 'bg-[#faf6eb] dark:bg-[#141926] text-stone-800 dark:text-[#c9d1e6] border-[#d2c49c] dark:border-[#1f2433]'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5 shrink-0" />
              <span>{t('nav_plan')}</span>
            </Link>
            <Link
              href="/simulate"
              onClick={close}
              className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                pathname.startsWith('/simulate')
                  ? 'bg-brand-600 text-white border-brand-600 dark:bg-[#7aa2ff] dark:text-[#0a0c13] dark:border-[#7aa2ff]'
                  : 'bg-[#faf6eb] dark:bg-[#141926] text-stone-800 dark:text-[#c9d1e6] border-[#d2c49c] dark:border-[#1f2433]'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5 shrink-0" />
              <span>{t('nav_sim')}</span>
            </Link>
            <Link
              href="/learn"
              onClick={close}
              className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                pathname.startsWith('/learn')
                  ? 'bg-brand-600 text-white border-brand-600 dark:bg-[#7aa2ff] dark:text-[#0a0c13] dark:border-[#7aa2ff]'
                  : 'bg-[#faf6eb] dark:bg-[#141926] text-stone-800 dark:text-[#c9d1e6] border-[#d2c49c] dark:border-[#1f2433]'
              }`}
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>{t('nav_learn')}</span>
            </Link>
            <Link
              href="/resources"
              onClick={close}
              className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                pathname.startsWith('/resources')
                  ? 'bg-brand-600 text-white border-brand-600 dark:bg-[#7aa2ff] dark:text-[#0a0c13] dark:border-[#7aa2ff]'
                  : 'bg-[#faf6eb] dark:bg-[#141926] text-stone-800 dark:text-[#c9d1e6] border-[#d2c49c] dark:border-[#1f2433]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Resources</span>
            </Link>
            <Link
              href="/contribute"
              onClick={close}
              className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                pathname.startsWith('/contribute')
                  ? 'bg-brand-600 text-white border-brand-600 dark:bg-[#7aa2ff] dark:text-[#0a0c13] dark:border-[#7aa2ff]'
                  : 'bg-[#faf6eb] dark:bg-[#141926] text-stone-800 dark:text-[#c9d1e6] border-[#d2c49c] dark:border-[#1f2433]'
              }`}
            >
              <GitPullRequest className="w-3.5 h-3.5 shrink-0" />
              <span>{t('contribute')}</span>
            </Link>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (Capacitor.isNativePlatform()) {
                  e.preventDefault();
                  openExternalUrl(GITHUB_URL);
                }
                close();
              }}
              className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold border bg-[#faf6eb] dark:bg-[#141926] text-stone-800 dark:text-[#c9d1e6] border-[#d2c49c] dark:border-[#1f2433]"
            >
              <span>GitHub</span>
              <ArrowUpRight className="w-3 h-3 shrink-0" />
            </a>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-[#d2c49c] dark:border-[#1f2433] bg-[#f5eed7] dark:bg-[#141926] text-stone-800 dark:text-[#c9d1e6] cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5 text-brand-600 dark:text-[#7aa2ff]" />
              <span>{lang === 'en' ? 'বাংলা (BN)' : 'English (EN)'}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-[#d2c49c] dark:border-[#1f2433] bg-[#f5eed7] dark:bg-[#141926] text-stone-800 dark:text-[#c9d1e6] cursor-pointer"
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#ffc86b]" />
                  <span>Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-brand-600" />
                  <span>Dark Mode</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Search, Filter, Progress & Desktop Collapse Header */}
        <div className="p-3 border-b border-[#d4c6a0] dark:border-[#1f2433] bg-[#e5dcbf]/85 dark:bg-[#10131d] flex-shrink-0 space-y-2.5">
          {/* Search Box + Desktop Collapse Button */}
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-stone-400 dark:text-[#8b93a8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search topics (e.g. PCA)..."
                className="w-full text-xs pl-8 pr-7 py-1.5 rounded-lg border border-[#cbbe99] dark:border-[#1f2433] bg-[#faf6eb] dark:bg-[#0b0e17] text-stone-900 dark:text-[#e8ebf4]
                           focus:outline-none focus:ring-1 focus:ring-brand-500 dark:focus:ring-[#7aa2ff] focus:bg-white dark:focus:bg-[#0b0e17] placeholder:text-stone-500 dark:placeholder:text-[#5c6480]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-500 dark:text-[#8b93a8] hover:text-stone-800 dark:hover:text-[#e8ebf4] p-0.5 rounded"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setLiveOnly((v) => !v)}
              title={`Show only live lessons (${liveTopics})`}
              className={`md:hidden inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer shrink-0 ${
                liveOnly
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'text-stone-700 dark:text-[#c9d1e6] bg-[#faf6eb] dark:bg-[#141926] hover:bg-[#ded1af] dark:hover:bg-[#1c2334] border-[#cbbe99] dark:border-[#1f2433]'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>Live</span>
            </button>

            {!hideDesktop && (
              <button
                type="button"
                onClick={toggleDesktopCollapsed}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className="hidden md:inline-flex items-center justify-center p-1.5 rounded-lg border border-[#cbbe99] dark:border-[#1f2433] bg-[#faf6eb] dark:bg-[#141926]
                           text-stone-600 dark:text-[#8b93a8] hover:text-brand-700 dark:hover:text-[#7aa2ff] hover:border-brand-300 dark:hover:border-[#344060] transition-colors flex-shrink-0 cursor-pointer"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Compact Quick Links + Live Filter (Desktop) */}
          <div className="hidden md:flex items-center gap-1.5">
            <Link
              href="/learn"
              onClick={close}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-1 text-[11px] font-semibold rounded-lg border transition-colors ${
                pathname === '/learn'
                  ? 'bg-brand-50 dark:bg-[#1a2238] text-brand-700 dark:text-[#7aa2ff] border-brand-200 dark:border-[#2c385c]'
                  : 'text-stone-800 dark:text-[#c9d1e6] bg-[#f5eed7] dark:bg-[#141926] hover:bg-[#ded1af] dark:hover:bg-[#1c2334] border-[#d2c49c] dark:border-[#1f2433]'
              }`}
            >
              <Compass className="w-3 h-3 text-brand-600 dark:text-[#7aa2ff]" />
              <span>Directory</span>
            </Link>
            <Link
              href="/resources"
              onClick={close}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-1 text-[11px] font-semibold rounded-lg border transition-colors ${
                pathname === '/resources'
                  ? 'bg-brand-50 dark:bg-[#1a2238] text-brand-700 dark:text-[#7aa2ff] border-brand-200 dark:border-[#2c385c]'
                  : 'text-stone-800 dark:text-[#c9d1e6] bg-[#f5eed7] dark:bg-[#141926] hover:bg-[#ded1af] dark:hover:bg-[#1c2334] border-[#d2c49c] dark:border-[#1f2433]'
              }`}
            >
              <BookOpen className="w-3 h-3 text-brand-600 dark:text-[#7aa2ff]" />
              <span>Resources</span>
            </Link>
            <button
              type="button"
              onClick={() => setLiveOnly((v) => !v)}
              title={`Show only live lessons (${liveTopics})`}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer ${
                liveOnly
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'text-stone-700 dark:text-[#c9d1e6] bg-[#f5eed7] dark:bg-[#141926] hover:bg-[#ded1af] dark:hover:bg-[#1c2334] border-[#d2c49c] dark:border-[#1f2433]'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>Live</span>
            </button>
          </div>

          {/* Mastery Progress Bar */}
          <div>
            <div className="flex justify-between items-center text-[11px] text-stone-700 dark:text-[#8b93a8] mb-1">
              <span className="font-semibold text-stone-900 dark:text-[#e8ebf4]">Progress</span>
              <span className="font-mono text-brand-800 dark:text-[#7aa2ff] font-bold">
                {doneCount}/{totalTopics} ({progressPct}%)
              </span>
            </div>
            <div className="h-1.5 w-full bg-[#d2c49c] dark:bg-[#1f2433] rounded-full overflow-hidden">
              <div
                className="h-full bg-brand-600 dark:bg-[#7aa2ff] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Scrollable Navigation */}
        <nav aria-label="Curriculum navigation" className="p-2.5 flex-1 overflow-y-auto">
          {filteredParts.length === 0 ? (
            <div className="text-center py-8 px-3">
              <p className="text-xs font-semibold text-stone-700 dark:text-[#c9d1e6]">
                No topics matched &ldquo;{search}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setLiveOnly(false);
                }}
                className="mt-2.5 px-3 py-1 rounded-lg text-xs font-semibold bg-[#f5eed7] dark:bg-[#141926] text-brand-700 dark:text-[#7aa2ff] border border-[#d2c49c] dark:border-[#1f2433] hover:bg-[#ded1af] dark:hover:bg-[#1c2334] transition-colors cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredParts.map(({ part, filteredChapters, totalInPart, liveInPart }) => {
                const isPartExpanded = Boolean(query) || liveOnly || Boolean(expandedParts[part.slug]);
                const isPartActive = pathname === `/learn/${part.slug}`;

                return (
                  <div
                    key={part.slug}
                    className="rounded-xl border border-[#d4c6a0]/85 dark:border-[#1f2433] bg-[#f5eed7]/50 dark:bg-[#10131d] overflow-hidden"
                  >
                    {/* Part Accordion Header */}
                    <div className="flex items-center justify-between gap-1 px-2 py-1.5 bg-[#eae1c5]/75 dark:bg-[#141926]">
                      <button
                        type="button"
                        onClick={() => togglePart(part.slug)}
                        aria-expanded={isPartExpanded}
                        className="flex items-center gap-2 text-left flex-1 min-w-0 py-0.5 px-1 rounded hover:bg-[#ded1af]/60 dark:hover:bg-[#1c2334] transition-colors cursor-pointer"
                      >
                        <span className="w-5 h-5 rounded-md bg-[#ded1af] dark:bg-[#1f2638] text-stone-700 dark:text-[#c9d1e6] font-mono text-[10px] font-bold grid place-items-center flex-shrink-0">
                          {part.number}
                        </span>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-stone-800 dark:text-[#e8ebf4] truncate">
                          {part.title}
                        </span>
                      </button>

                      <div className="flex items-center gap-0.5 flex-shrink-0">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold tabular-nums ${
                            liveInPart > 0
                              ? 'bg-emerald-100/85 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                              : 'bg-stone-200/70 dark:bg-[#1c2233] text-stone-500 dark:text-[#8b93a8]'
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
                              ? 'text-brand-700 dark:text-[#7aa2ff] bg-brand-100 dark:bg-[#1d2642]'
                              : 'text-stone-500 dark:text-[#8b93a8] hover:text-brand-700 dark:hover:text-[#7aa2ff] hover:bg-[#ded1af] dark:hover:bg-[#1c2334]'
                          }`}
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => togglePart(part.slug)}
                          aria-label={isPartExpanded ? `Collapse ${part.title}` : `Expand ${part.title}`}
                          className="p-1 rounded text-stone-500 dark:text-[#8b93a8] hover:text-stone-800 dark:hover:text-[#e8ebf4] hover:bg-[#ded1af] dark:hover:bg-[#1c2334] transition-colors cursor-pointer"
                        >
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-200 ${
                              isPartExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Collapsible Chapters */}
                    {isPartExpanded && (
                      <div className="divide-y divide-[#d4c6a0]/50 dark:divide-[#1f2433] border-t border-[#d4c6a0]/60 dark:border-[#1f2433]">
                        {filteredChapters.map((chapter) => {
                          const isChapExpanded =
                            Boolean(query) || liveOnly || Boolean(expandedChapters[chapter.slug]);
                          const isChapActive = pathname === `/learn/${part.slug}/${chapter.slug}`;

                          return (
                            <div key={chapter.slug} className="py-1">
                              <div className="flex items-center justify-between gap-1 px-2">
                                <button
                                  type="button"
                                  onClick={() => toggleChapter(chapter.slug)}
                                  aria-expanded={isChapExpanded}
                                  className={`flex items-center gap-1.5 text-left flex-1 min-w-0 py-1 px-1 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                                    isChapActive
                                      ? 'text-brand-700 dark:text-[#7aa2ff]'
                                      : 'text-stone-700 dark:text-[#c9d1e6] hover:text-brand-700 dark:hover:text-[#7aa2ff]'
                                  }`}
                                >
                                  <ChevronDown
                                    className={`w-3 h-3 text-stone-400 dark:text-[#5c6480] flex-shrink-0 transition-transform duration-150 ${
                                      isChapExpanded ? '' : '-rotate-90'
                                    }`}
                                  />
                                  <span className="truncate">{chapter.title}</span>
                                </button>
                                <Link
                                  href={`/learn/${part.slug}/${chapter.slug}`}
                                  onClick={close}
                                  title={`Open ${chapter.title}`}
                                  className="p-1 text-stone-400 dark:text-[#5c6480] hover:text-brand-700 dark:hover:text-[#7aa2ff] rounded flex-shrink-0"
                                >
                                  <ArrowUpRight className="w-3 h-3" />
                                </Link>
                              </div>

                              {isChapExpanded && (
                                <div className="space-y-0.5 px-2 pb-1.5 pt-0.5">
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
                                            ? 'bg-brand-50 dark:bg-[#1a2238] text-brand-700 dark:text-[#7aa2ff] font-semibold border border-brand-200/90 dark:border-[#2c385c] shadow-2xs'
                                            : isUserDone
                                            ? 'text-stone-900 dark:text-[#e8ebf4] font-medium hover:bg-emerald-100/70 dark:hover:bg-emerald-950/40'
                                            : isLive
                                            ? 'text-stone-800 dark:text-[#c9d1e6] hover:text-brand-700 dark:hover:text-[#7aa2ff] hover:bg-[#e5dcbf] dark:hover:bg-[#171d2c]'
                                            : 'text-stone-500 dark:text-[#6f7891] hover:text-stone-700 dark:hover:text-[#9ba5bf] hover:bg-[#e5dcbf]/60 dark:hover:bg-[#141926]'
                                        }`}
                                      >
                                        {isUserDone ? (
                                          <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                                        ) : (
                                          <span
                                            className={`w-1.5 h-1.5 mt-1.5 rounded-full flex-shrink-0 ml-1 mr-1 ${
                                              isActive
                                                ? 'bg-brand-600 dark:bg-[#7aa2ff]'
                                                : isLive
                                                ? 'bg-emerald-500'
                                                : 'bg-stone-300 dark:bg-[#384159]'
                                            }`}
                                          />
                                        )}

                                        <div className="min-w-0 flex-1">
                                          <div className="flex items-center justify-between gap-1.5">
                                            <span className="truncate">{sub.title}</span>
                                            {isLive ? (
                                              sub.estimatedMinutes ? (
                                                <span className="text-[10px] text-stone-400 dark:text-[#5c6480] tabular-nums flex-shrink-0">
                                                  {sub.estimatedMinutes}m
                                                </span>
                                              ) : null
                                            ) : (
                                              <span className="text-[9px] font-semibold uppercase tracking-wider px-1.5 rounded bg-stone-200/70 dark:bg-[#1a2030] text-stone-500 dark:text-[#6f7891] flex-shrink-0">
                                                Soon
                                              </span>
                                            )}
                                          </div>
                                          {inner && (
                                            <span className="block text-[10px] text-brand-700 dark:text-[#7aa2ff] truncate mt-0.5">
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
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </nav>

        {/* Footer */}
        <div className="px-3 py-2.5 border-t border-[#d4c6a0] dark:border-[#1f2433] bg-[#e5dcbf]/85 dark:bg-[#10131d] flex-shrink-0">
          <div className="flex items-center justify-between px-3 py-1.5 rounded-xl border border-[#d2c49c] dark:border-[#1f2433] bg-[#f5eed7] dark:bg-[#141926] shadow-2xs">
            <Link
              href="/about"
              onClick={close}
              className="text-xs font-bold text-stone-900 dark:text-[#e8ebf4] hover:text-brand-700 dark:hover:text-[#7aa2ff] transition-colors flex items-center gap-2 group"
            >
              <Image
                src="/logo.png"
                alt="MLTheta Logo"
                width={18}
                height={18}
                className="w-4.5 h-4.5 object-contain"
              />
              <span>
                About ML<span className="text-brand-600 dark:text-[#7aa2ff]">Theta</span>
              </span>
              <ArrowRight className="w-3 h-3 text-stone-400 dark:text-[#5c6480] group-hover:text-brand-700 dark:group-hover:text-[#7aa2ff]" />
            </Link>
            <div className="flex items-center gap-1.5">
              <Link
                href="/contribute"
                onClick={close}
                className="text-[11px] font-semibold px-2 py-0.5 rounded-md border border-[#cbbe99] dark:border-[#283044] text-brand-700 dark:text-[#7aa2ff] hover:bg-[#e7dec4] dark:hover:bg-[#1f2638] transition-colors"
              >
                Contribute
              </Link>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#ded1af] dark:bg-[#1f2638] text-stone-900 dark:text-[#c9d1e6] border border-[#cbbe99] dark:border-[#283044] font-mono">
                v{CURRENT_APP_VERSION}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
