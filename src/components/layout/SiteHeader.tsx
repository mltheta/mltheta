'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CheckCircle2, Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun, X } from 'lucide-react';
import { useMobileNav } from '@/components/layout/MobileNavContext';
import { useAppState } from '@/components/layout/AppStateContext';
import { GITHUB_URL } from '@/lib/concepts';
import { useCompletedSlugs } from '@/lib/progress';
import { toc } from '@/lib/toc';

const TOTAL_TOPICS = toc.reduce(
  (acc, part) => acc + part.chapters.reduce((cAcc, ch) => cAcc + ch.subchapters.length, 0),
  0
);

export function SiteHeader() {
  const { toggle, isOpen, isDesktopCollapsed, toggleDesktopCollapsed } = useMobileNav();
  const { lang, toggleLang, theme, toggleTheme, t, isSignedIn, toggleViewMode } = useAppState();
  const completed = useCompletedSlugs();
  const pathname = usePathname();
  const isDark = theme === 'dark';
  const isLearningRoute = pathname.startsWith('/learn');

  const planHref = pathname === '/' ? '#plan' : '/plan';
  const simHref = pathname === '/' ? '#simulate' : '/simulate';
  const learnHref = pathname === '/' ? '#learn' : '/learn';

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-30 h-[var(--header-height)] flex items-center px-4 md:px-6 backdrop-blur-md border-b transition-colors ${
        isDark
          ? 'bg-[#0a0c13]/95 border-[#1f2433] text-[#e8ebf4]'
          : 'bg-[#fcfaf3]/95 border-[#dbd1b5] text-stone-900 shadow-[0_1px_3px_0_rgba(70,60,40,0.05)]'
      }`}
    >
      <div className="w-full max-w-[1180px] mx-auto flex items-center justify-between gap-3">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2 sm:gap-2.5 font-extrabold tracking-tight group shrink-0">
          <span
            className={`w-3 h-3 rounded-full shrink-0 ${
              isDark
                ? 'bg-[#7aa2ff] shadow-[0_0_14px_#7aa2ff]'
                : 'bg-brand-600 shadow-[0_0_10px_rgba(79,70,229,0.5)]'
            }`}
          />
          <span className="text-base sm:text-lg">
            ML<span className={isDark ? 'text-[#7aa2ff]' : 'text-brand-600'}>Theta</span>
          </span>
        </Link>

        {/* Right Nav & Controls */}
        <div className="flex items-center gap-1.5 sm:gap-3.5 text-sm min-w-0">
          <nav aria-label="Primary" className="hidden md:flex items-center gap-4 mr-1">
            <Link
              href={planHref}
              className={`transition-colors ${
                pathname === '/plan'
                  ? isDark
                    ? 'text-[#7aa2ff] font-semibold'
                    : 'text-brand-700 font-semibold'
                  : isDark
                  ? 'text-[#8b93a8] hover:text-[#e8ebf4]'
                  : 'text-stone-700 hover:text-brand-700'
              }`}
            >
              {t('nav_plan')}
            </Link>
            <Link
              href={simHref}
              className={`transition-colors ${
                pathname === '/simulate'
                  ? isDark
                    ? 'text-[#7aa2ff] font-semibold'
                    : 'text-brand-700 font-semibold'
                  : isDark
                  ? 'text-[#8b93a8] hover:text-[#e8ebf4]'
                  : 'text-stone-700 hover:text-brand-700'
              }`}
            >
              {t('nav_sim')}
            </Link>
            <Link
              href={learnHref}
              className={`transition-colors ${
                isLearningRoute
                  ? isDark
                    ? 'text-[#7aa2ff] font-semibold'
                    : 'text-brand-700 font-semibold'
                  : isDark
                  ? 'text-[#8b93a8] hover:text-[#e8ebf4]'
                  : 'text-stone-700 hover:text-brand-700'
              }`}
            >
              {t('nav_learn')}
            </Link>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`transition-colors ${
                isDark ? 'text-[#8b93a8] hover:text-[#e8ebf4]' : 'text-stone-700 hover:text-brand-700'
              }`}
            >
              GitHub ★
            </a>
          </nav>

          {/* Sidebar Focus Toggle on pages with desktop sidebar */}
          <button
            type="button"
            onClick={toggleDesktopCollapsed}
            title={isDesktopCollapsed ? 'Show sidebar' : 'Hide sidebar'}
            aria-label={isDesktopCollapsed ? 'Show sidebar' : 'Hide sidebar'}
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
              isDark
                ? 'text-[#c9d1e6] border-[#1f2433] bg-[#10131d] hover:border-[#7aa2ff] hover:text-[#e8ebf4]'
                : 'text-stone-700 border-[#dbd1b5] bg-[#faf6eb] hover:bg-[#efe7d2]'
            }`}
          >
            {isDesktopCollapsed ? (
              <PanelLeftOpen className={`w-3.5 h-3.5 ${isDark ? 'text-[#7aa2ff]' : 'text-brand-600'}`} />
            ) : (
              <PanelLeftClose className={`w-3.5 h-3.5 ${isDark ? 'text-[#8b93a8]' : 'text-stone-500'}`} />
            )}
            <span className="hidden lg:inline">{isDesktopCollapsed ? 'Sidebar' : 'Focus'}</span>
          </button>

          {/* Completion Progress Pill on /learn* */}
          {isLearningRoute && (
            <Link
              href="/learn"
              title="Topics completed"
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${
                isDark
                  ? 'bg-[#10131d] text-[#e8ebf4] border-[#1f2433] hover:border-[#7aa2ff]'
                  : 'bg-[#faf6eb] text-stone-800 border-[#dbd1b5] hover:border-brand-300'
              }`}
            >
              <CheckCircle2 className={`w-3.5 h-3.5 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
              <span className="tabular-nums">
                {completed.size}/{TOTAL_TOPICS}
              </span>
            </Link>
          )}

          {/* Theme Switcher */}
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className={`p-1.5 rounded-full border transition-colors cursor-pointer shrink-0 ${
              isDark
                ? 'border-[#1f2433] bg-[#10131d] text-[#ffc86b] hover:border-[#7aa2ff]'
                : 'border-[#dbd1b5] bg-[#faf6eb] text-stone-700 hover:bg-[#efe7d2]'
            }`}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Demo switcher: Guest Login vs Signed-in */}
          <button
            type="button"
            onClick={toggleViewMode}
            title="Switch between guest view and signed-in demo view"
            className={`px-2.5 sm:px-3 py-1 rounded-full text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
              isDark
                ? 'border-[#1f2433] text-[#e8ebf4] hover:border-[#7aa2ff]'
                : 'border-[#dbd1b5] bg-[#faf6eb] text-stone-700 hover:bg-[#efe7d2]'
            }`}
          >
            {isSignedIn ? (
              <>
                Signed in<span className="hidden sm:inline"> (Demo)</span>
              </>
            ) : (
              <>
                Guest<span className="hidden sm:inline"> Login</span>
              </>
            )}
          </button>

          {/* Language Toggle */}
          <button
            type="button"
            onClick={toggleLang}
            className={`px-2.5 sm:px-3 py-1 rounded-full text-xs font-medium border whitespace-nowrap shrink-0 transition-colors ${
              isDark
                ? 'border-[#1f2433] text-[#e8ebf4] hover:border-[#7aa2ff]'
                : 'border-[#dbd1b5] bg-[#faf6eb] text-stone-700 hover:bg-[#efe7d2]'
            }`}
          >
            {lang === 'en' ? 'বাংলা' : 'English'}
          </button>

          {/* Signed-in Avatar */}
          {isSignedIn && (
            <span
              className={`w-7 h-7 rounded-full grid place-items-center font-bold text-xs flex-shrink-0 ${
                isDark ? 'bg-[#7aa2ff] text-[#0a0c13]' : 'bg-brand-600 text-white'
              }`}
              title="Saikat (demo signed-in user)"
            >
              S
            </span>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={toggle}
            className={`md:hidden p-1.5 rounded-lg transition-colors ${
              isDark
                ? 'text-[#e8ebf4] hover:bg-[#1f2433]'
                : 'text-stone-700 hover:text-stone-900 hover:bg-[#f2ecda]'
            }`}
            aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isOpen}
          >
            {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
