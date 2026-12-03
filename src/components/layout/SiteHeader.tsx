'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Github,
  GraduationCap,
  Info,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { useMobileNav } from '@/components/layout/MobileNavContext';
import { useCompletedSlugs } from '@/lib/progress';
import { toc } from '@/lib/toc';

const NAV_ITEMS = [
  { href: '/learn', label: 'Curriculum', icon: GraduationCap, matchPrefix: '/learn' },
  { href: '/resources', label: 'Resources', icon: BookOpen, matchPrefix: '/resources' },
  { href: '/about', label: 'About', icon: Info, matchPrefix: '/about' },
];

const TOTAL_TOPICS = toc.reduce(
  (acc, part) => acc + part.chapters.reduce((cAcc, ch) => cAcc + ch.subchapters.length, 0),
  0
);

export function SiteHeader() {
  const { toggle, isOpen, isDesktopCollapsed, toggleDesktopCollapsed } = useMobileNav();
  const completed = useCompletedSlugs();
  const pathname = usePathname();
  const isHome = pathname === '/';
  const isLearningRoute = pathname.startsWith('/learn');

  return (
    <header
      className="fixed top-0 left-0 right-0 z-30 h-[var(--header-height)]
                 flex items-center px-4 md:px-6
                 bg-[#fcfaf3]/95 backdrop-blur-md border-b border-[#dbd1b5]
                 shadow-[0_1px_3px_0_rgba(70,60,40,0.05)]"
    >
      {/* Brand Logo */}
      <Link href="/" className="flex items-center gap-2.5 font-bold text-stone-900 mr-6 md:mr-8 group">
        <Image
          src="/logo.png"
          alt="MLTheta Logo"
          width={28}
          height={28}
          className="w-7 h-7 object-contain drop-shadow-xs transition-transform group-hover:scale-105"
        />
        <span className="text-lg tracking-tight">
          ML<span className="text-brand-600">Theta</span>
        </span>
      </Link>

      {/* Desktop Navigation */}
      <nav aria-label="Primary" className="hidden md:flex items-center gap-1.5 text-sm font-medium">
        {NAV_ITEMS.map(({ href, label, icon: Icon, matchPrefix }) => {
          const isActive = pathname === href || pathname.startsWith(`${matchPrefix}/`);
          return (
            <Link
              key={href}
              href={href}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                isActive
                  ? 'bg-brand-50 text-brand-700 font-semibold border border-brand-200/80'
                  : 'text-stone-700 hover:text-stone-900 hover:bg-[#f2ecda]'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-brand-600' : 'text-stone-500'}`} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Right Utility Actions */}
      <div className="ml-auto flex items-center gap-2">
        {!isHome && (
          <button
            type="button"
            onClick={toggleDesktopCollapsed}
            title={isDesktopCollapsed ? 'Show sidebar' : 'Hide sidebar'}
            aria-label={isDesktopCollapsed ? 'Show sidebar' : 'Hide sidebar'}
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                       text-stone-700 border border-[#dbd1b5] bg-[#faf6eb] hover:bg-[#efe7d2] transition-colors cursor-pointer"
          >
            {isDesktopCollapsed ? (
              <PanelLeftOpen className="w-3.5 h-3.5 text-brand-600" />
            ) : (
              <PanelLeftClose className="w-3.5 h-3.5 text-stone-500" />
            )}
            <span className="hidden lg:inline">{isDesktopCollapsed ? 'Sidebar' : 'Focus'}</span>
          </button>
        )}

        {isLearningRoute ? (
          <Link
            href="/learn"
            title="Topics completed"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold
                       bg-[#faf6eb] text-stone-800 border border-[#dbd1b5] hover:border-brand-300 transition-colors"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span className="tabular-nums">
              {completed.size}/{TOTAL_TOPICS}
            </span>
          </Link>
        ) : (
          <Link
            href="/learn"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold
                       bg-brand-600 text-white hover:bg-brand-700 transition-colors shadow-2xs"
          >
            <span>Start Learning</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}

        <a
          href="https://github.com/mltheta/mltheta"
          target="_blank"
          rel="noopener noreferrer"
          title="View on GitHub"
          aria-label="View MLTheta on GitHub"
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium
                     text-stone-700 border border-[#dbd1b5] bg-[#faf6eb] hover:bg-[#efe7d2] transition-colors"
        >
          <Github className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">GitHub</span>
        </a>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={toggle}
          className="md:hidden p-2 -mr-1.5 rounded-lg text-stone-700 hover:text-stone-900 hover:bg-[#f2ecda] transition-colors"
          aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isOpen}
        >
          {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>
    </header>
  );
}
