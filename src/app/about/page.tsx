import Link from 'next/link';
import Image from 'next/image';
import { AboutAppCard } from '@/components/about/AboutAppCard';

export const metadata = {
  title: 'About MLTheta — Free Interactive Machine Learning Book',
  description: 'Learn machine learning visually without code prerequisites. Download the offline Android APK app.',
};

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-slate-400 dark:text-[#8b93a8] mb-6">
        <Link href="/" className="hover:text-brand-600 dark:hover:text-[#7aa2ff] transition-colors">Home</Link>
        <span>/</span>
        <span className="text-slate-700 dark:text-[#e8ebf4] font-medium">About</span>
      </nav>

      {/* Header */}
      <div className="mb-12 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <span className="inline-block px-3 py-1 text-xs font-semibold text-brand-600 dark:text-[#7aa2ff] bg-brand-50 dark:bg-[#1a2238] rounded-full border border-brand-200 dark:border-[#2c385c] mb-3">
            Mission & Technology
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-[#e8ebf4] mb-4 leading-tight">
            About ML<span className="text-brand-600 dark:text-[#7aa2ff]">Theta</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-[#b3bdd6] leading-relaxed max-w-2xl">
            MLTheta is a free, visual, and interactive machine learning textbook engineered
            for college and undergraduate students. It strips away dense code boilerplate
            to focus purely on geometric intuition, mathematical rigor, and visual discovery.
          </p>
        </div>
        <div className="flex-shrink-0 flex items-center justify-center p-4 rounded-2xl bg-[#faf5e4] dark:bg-[#10131d] border border-[#dcd1b3] dark:border-[#1f2433] shadow-xs self-start sm:self-center">
          <Image
            src="/logo.png"
            alt="MLTheta Logo"
            width={96}
            height={96}
            className="w-20 h-20 sm:w-24 sm:h-24 object-contain drop-shadow-sm"
          />
        </div>
      </div>

      {/* App Highlight Card: Share in App, Download on Web */}
      <AboutAppCard />

      {/* Core Principles */}
      <section className="mb-14">
        <h2 className="text-xl font-bold text-stone-900 dark:text-[#e8ebf4] mb-6">Our Educational Approach</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-5 rounded-xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2]/95 dark:bg-[#10131d] shadow-2xs">
            <span className="text-2xl mb-3 block">👁️</span>
            <h3 className="font-bold text-stone-900 dark:text-[#e8ebf4] text-sm mb-2">Visual & Intuitive</h3>
            <p className="text-xs text-stone-700 dark:text-[#8b93a8] leading-relaxed">
              Every theoretical machine learning concept is grounded in interactive geometry,
              drag-and-drop points, and live parameter sliders.
            </p>
          </div>
          <div className="p-5 rounded-xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2]/95 dark:bg-[#10131d] shadow-2xs">
            <span className="text-2xl mb-3 block">📐</span>
            <h3 className="font-bold text-stone-900 dark:text-[#e8ebf4] text-sm mb-2">Rigorous Derivations</h3>
            <p className="text-xs text-stone-700 dark:text-[#8b93a8] leading-relaxed">
              Step-by-step matrix calculus and algebraic proofs rendered with responsive LaTeX
              so undergraduate students gain deep mathematical confidence.
            </p>
          </div>
          <div className="p-5 rounded-xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2]/95 dark:bg-[#10131d] shadow-2xs">
            <span className="text-2xl mb-3 block">🧩</span>
            <h3 className="font-bold text-stone-900 dark:text-[#e8ebf4] text-sm mb-2">Test Banks & Pacing</h3>
            <p className="text-xs text-stone-700 dark:text-[#8b93a8] leading-relaxed">
              Up to 25 curated MCQs per topic with detailed explanations and study timers
              to solidify core intuitions and clear common traps.
            </p>
          </div>
        </div>
      </section>

      {/* Open Source & Community */}
      <section className="p-6 rounded-2xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2]/95 dark:bg-[#10131d] flex flex-col sm:flex-row items-center justify-between gap-4 shadow-2xs">
        <div>
          <h2 className="font-bold text-slate-900 dark:text-[#e8ebf4] text-base mb-1">
            Free & Open Source Software
          </h2>
          <p className="text-xs text-slate-500 dark:text-[#8b93a8]">
            MLTheta is built with Next.js, Tailwind CSS, KaTeX, and Capacitor under open educational licenses.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <Link
            href="/credits"
            className="px-4 py-2 bg-white dark:bg-[#161b29] text-slate-700 dark:text-[#c9d1e6] text-xs font-semibold rounded-xl border border-slate-200 dark:border-[#283044] hover:bg-slate-50 dark:hover:bg-[#1d2436] transition-colors"
          >
            ⚖️ Credits & Licenses
          </Link>
          <a
            href="https://github.com/mltheta/mltheta"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-slate-900 dark:bg-[#7aa2ff] text-white dark:text-[#0a0c13] text-xs font-semibold rounded-xl hover:bg-slate-800 dark:hover:opacity-90 transition-colors flex items-center gap-1.5"
          >
            <span>⭐ Star on GitHub</span>
          </a>
        </div>
      </section>
    </div>
  );
}
