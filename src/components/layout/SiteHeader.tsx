'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CheckCircle2, Languages, Menu, Moon, Sun, X } from 'lucide-react';
import { useMobileNav } from '@/components/layout/MobileNavContext';
import { useAppState } from '@/components/layout/AppStateContext';
import { GITHUB_ORG_URL } from '@/lib/concepts';
import { CommandSearch } from '@/components/layout/CommandSearch';
import { useCompletedSlugs } from '@/lib/progress';
import { toc } from '@/lib/toc';

const TOTAL_TOPICS = toc.reduce(
  (acc, part) => acc + part.chapters.reduce((cAcc, ch) => cAcc + ch.subchapters.length, 0),
  0
);

export function SiteHeader() {
  const { toggle, isOpen } = useMobileNav();
  const { lang, toggleLang, theme, toggleTheme, t } = useAppState();
  const completed = useCompletedSlugs();
  const pathname = usePathname();
  const isDark = theme === 'dark';
  const isLearningRoute = pathname.startsWith('/learn');

  const navItems = [
    { href: '/plan', label: t('nav_plan'), active: pathname.startsWith('/plan') },
    { href: '/simulate', label: t('nav_sim'), active: pathname.startsWith('/simulate') },
    { href: '/learn', label: t('nav_learn'), active: isLearningRoute },
    { href: '/resources', label: 'Resources', active: pathname.startsWith('/resources') },
    { href: '/contribute', label: t('contribute'), active: pathname.startsWith('/contribute') },
  ];

  const pillBtnClass = isDark
    ? 'border-[#1f2433] bg-[#10131d] text-[#c9d1e6] hover:text-[#e8ebf4] hover:border-[#7aa2ff]'
    : 'border-[#dbd1b5] bg-[#faf6eb] text-stone-700 hover:text-stone-900 hover:bg-[#efe7d2]';

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-30 h-[var(--header-height)] flex items-center px-3.5 sm:px-5 backdrop-blur-md border-b transition-colors ${
        isDark
          ? 'bg-[#0a0c13]/95 border-[#1f2433] text-[#e8ebf4]'
          : 'bg-[#fcfaf3]/95 border-[#dbd1b5] text-stone-900 shadow-[0_1px_3px_0_rgba(70,60,40,0.05)]'
      }`}
    >
      <div className="w-full max-w-[1180px] mx-auto flex items-center justify-between gap-3">
        {/* Left: Brand Logo + Desktop Primary Nav */}
        <div className="flex items-center gap-5 min-w-0">
          <Link href="/" className="flex items-center gap-2 font-extrabold tracking-tight group shrink-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                isDark
                  ? 'bg-[#7aa2ff] shadow-[0_0_14px_#7aa2ff]'
                  : 'bg-brand-600 shadow-[0_0_10px_rgba(79,70,229,0.5)]'
              }`}
            />
            <span className="text-base sm:text-lg">
              ML<span className={isDark ? 'text-[#7aa2ff]' : 'text-brand-600'}>Theta</span>
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-1 text-[13px]">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`px-2.5 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                  item.active
                    ? isDark
                      ? 'bg-[#171e31] text-[#7aa2ff] font-semibold'
                      : 'bg-[#efe7d2] text-brand-700 font-semibold'
                    : isDark
                    ? 'text-[#8b93a8] hover:text-[#e8ebf4] hover:bg-[#141926]'
                    : 'text-stone-700 hover:text-brand-700 hover:bg-[#f5eed7]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Quick Search (⌘K / /) */}
          <CommandSearch isDark={isDark} />

          {/* Completion Progress Pill on /learn* (desktop) */}
          {isLearningRoute && (
            <Link
              href="/learn"
              title="Topics completed"
              className={`hidden lg:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full text-xs font-semibold border transition-colors ${pillBtnClass}`}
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
            className={`inline-flex items-center justify-center w-8 h-8 rounded-full border transition-colors cursor-pointer shrink-0 ${
              isDark
                ? 'border-[#1f2433] bg-[#10131d] text-[#ffc86b] hover:border-[#7aa2ff]'
                : 'border-[#dbd1b5] bg-[#faf6eb] text-stone-700 hover:bg-[#efe7d2]'
            }`}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Language Toggle (Desktop; moved into drawer on mobile) */}
          <button
            type="button"
            onClick={toggleLang}
            title={lang === 'en' ? 'Switch language to Bengali' : 'Switch language to English'}
            className={`hidden md:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full text-xs font-medium border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${pillBtnClass}`}
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'বাংলা' : 'EN'}</span>
          </button>

          {/* GitHub Organization Icon Link (Desktop; in drawer on mobile) */}
          <a
            href={GITHUB_ORG_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="MLTheta on GitHub"
            aria-label="MLTheta on GitHub"
            className={`hidden md:inline-flex items-center justify-center w-8 h-8 rounded-full border transition-colors shrink-0 ${pillBtnClass}`}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
              />
            </svg>
          </a>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={toggle}
            className={`md:hidden inline-flex items-center justify-center w-8 h-8 rounded-full border transition-colors cursor-pointer ${pillBtnClass}`}
            aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isOpen}
          >
            {isOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
