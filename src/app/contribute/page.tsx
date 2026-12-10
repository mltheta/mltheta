import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  ExternalLink,
  FileText,
  FolderGit2,
  GitPullRequest,
  Layers,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CopyCommandBlock } from '@/components/contribute/CopyCommandBlock';
import { CONTRIBUTING_URL, GITHUB_URL, ISSUES_URL } from '@/lib/concepts';

export const metadata: Metadata = {
  title: 'Contribute to MLTheta — Rules & Step-by-Step Guide',
  description:
    'Learn how to contribute new interactive ML lessons, 2D/3D figures, study notes, bug fixes, and UI improvements to MLTheta.',
};

const CONTRIBUTION_WAYS = [
  {
    icon: BookOpen,
    title: 'Author Topic Lessons (MDX)',
    desc: 'Write beginner-friendly explanations, worked examples, mobile-first LaTeX derivations, and 15–25 MCQs for upcoming syllabus topics.',
  },
  {
    icon: Sparkles,
    title: 'Build 2D & 3D Figures',
    desc: 'Create interactive D3 SVG playgrounds and Three.js 3D surfaces with live telemetry sliders and curated presets.',
  },
  {
    icon: FileText,
    title: 'Share PDF Notes & Notebooks',
    desc: 'Upload lecture PDFs, LaTeX sources, and Jupyter notebooks to the companion mltheta/resources repository.',
  },
  {
    icon: Code2,
    title: 'UI, Accessibility & Fixes',
    desc: 'Improve Bangla/English copy, keyboard accessibility, offline Capacitor Android builds, or fix bugs from open issues.',
  },
];

const STEPS = [
  {
    step: 'Step 1',
    title: 'Find & Claim an Issue',
    summary:
      'Browse open issues (especially good first issue or [Topic] issues) on GitHub. Comment "I would like to work on this" and ask to be assigned so two contributors do not build the same topic simultaneously.',
    linkLabel: 'Browse Open Issues',
    linkHref: ISSUES_URL,
  },
  {
    step: 'Step 2',
    title: 'Fork & Clone the Repository',
    summary:
      'Fork mltheta/mltheta to your GitHub account, clone your fork locally, and add upstream so you can pull the latest main branch anytime.',
    label: 'Fork & Clone',
    command: `git clone https://github.com/<your-username>/mltheta.git
cd mltheta
git remote add upstream https://github.com/mltheta/mltheta.git`,
  },
  {
    step: 'Step 3',
    title: 'Set Up Your Local Environment',
    summary:
      'Install Node.js dependencies (Node 20+ recommended) and launch the Next.js development server at http://localhost:3000.',
    label: 'Install & Run Dev Server',
    command: `npm install
npm run dev`,
  },
  {
    step: 'Step 4',
    title: 'Create a Dedicated Topic or Feature Branch',
    summary:
      'Follow the 1 Contributor = 1 Branch = 1 Topic rule. Always branch from an up-to-date main using content/<part>/<slug>, feat/<name>, or fix/<name>.',
    label: 'Create Branch',
    command: `git checkout main
git pull upstream main
git checkout -b content/classical-ml/your-topic-slug`,
  },
  {
    step: 'Step 5',
    title: 'Make & Verify Your Changes',
    summary:
      'Author your .mdx lesson under src/content/<part>/<chapter>/, wire your figure in src/lib/contentRegistry.ts, check light/sepia/dark themes on mobile and desktop, then run the full verification suite.',
    label: 'Sync, Lint & Build',
    command: `npm run sync:search
npm run lint
npm run build`,
  },
  {
    step: 'Step 6',
    title: 'Commit with Conventional Messages & Push',
    summary:
      'Keep commits focused on only your files using prefixes like feat:, fix:, docs:, refactor:, or chore:, then push your branch to your fork.',
    label: 'Stage, Commit & Push',
    command: `git status
git add src/content/<part>/<chapter>/<slug>.mdx src/components/figures/<Figure>.tsx src/lib/contentRegistry.ts src/data/searchIndex.json
git commit -m "feat(content): add <topic-name> lesson and interactive figure"
git push -u origin content/classical-ml/your-topic-slug`,
  },
  {
    step: 'Step 7',
    title: 'Open a Pull Request',
    summary:
      'Open a Pull Request against mltheta/mltheta main, reference the issue in the description (for example, Closes #123), and respond to review feedback until merged.',
  },
];

const COMMIT_CONVENTIONS = [
  { prefix: 'feat(content):', usage: 'New interactive topic lesson, 2D/3D figure, or quiz bank' },
  { prefix: 'feat:', usage: 'New app feature (planner, search, accessibility, PWA)' },
  { prefix: 'fix:', usage: 'Bug fix, layout/theme fix, or broken math/link repair' },
  { prefix: 'docs:', usage: 'Documentation updates in README, CONTRIBUTING, or /contribute' },
  { prefix: 'chore:', usage: 'Build scripts, CI workflows, or tooling maintenance' },
];

const TOPIC_SECTIONS = [
  {
    num: '1',
    label: '<Section label="What is it?">',
    detail: 'Beginner-friendly definition plus a motivating real-world table or everyday analogy.',
  },
  {
    num: '2',
    label: '<Section label="Why we need it">',
    detail: '3–4 concrete applications and why simpler baselines fail without this method.',
  },
  {
    num: '3',
    label: '<Section label="Explained in detail">',
    detail: 'Embed <YourTopicFigure />, build geometric intuition first, add <Analogy>, <Callout>, diagrams, and derivations.',
  },
  {
    num: '4',
    label: '<Section label="What to try">',
    detail: '4–5 hands-on experiments referencing your figure presets, sliders, toggles, or draggable points.',
  },
  {
    num: '5',
    label: '<Section label="Notes & Formula">',
    detail: 'Summarize equations in <Formula label="..."> (using \\begin{aligned} for multi-line math) + <SymbolTable>.',
  },
  {
    num: '6',
    label: '<Section label="Quiz">',
    detail: '15–25 interactive MCQs via <Quiz questions={[...]} /> with explanations and optional figureHint.',
  },
  {
    num: '7',
    label: '<Section label="Teach & Solidify">',
    detail: '<TeachThisCard ... /> and <ExplainInOwnWords subchapterSlug="<topic-slug>" ... />.',
  },
  {
    num: '8',
    label: '<Section label="Resources & GitHub">',
    detail: '<ResourcesSection githubPath="mltheta/resources/<part>/<chapter>/<topic-slug>" items={[...]} />.',
  },
];

const TOPIC_MDX_STARTER = `import { Quiz } from '@/components/quiz/Quiz';
import {
  Section, Callout, Analogy, Formula, SymbolTable, Divider
} from '@/components/subchapter/SubchapterBlocks';
import { YourTopicFigure } from '@/components/figures/YourTopicFigure';
import { TeachThisCard } from '@/components/subchapter/TeachThisCard';
import { ExplainInOwnWords } from '@/components/subchapter/ExplainInOwnWords';
import { ResourcesSection } from '@/components/subchapter/ResourcesSection';

export const metadata = {
  title: 'Your Topic Title',
  description: 'One-sentence summary of what the learner will master.',
  keywords: ['alias 1', 'alias 2', 'abbreviation'],
};`;

const REGISTRY_SNIPPET = `// src/lib/contentRegistry.ts
'<part-slug>/<chapter-slug>/<topic-slug>': () =>
  import('@/content/<part-slug>/<chapter-slug>/<topic-slug>.mdx'),`;

export default function ContributePage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-stone-500 dark:text-[#8b93a8] mb-6">
        <Link href="/" className="hover:text-brand-700 dark:hover:text-[#7aa2ff] transition-colors">
          Home
        </Link>
        <span>/</span>
        <span className="text-stone-800 dark:text-[#e8ebf4] font-medium">Contribute</span>
      </nav>

      {/* Hero / Introduction */}
      <header className="rounded-3xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2] dark:bg-[#10131d] p-6 sm:p-8 mb-10 shadow-2xs">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand-50 dark:bg-[#1a2238] text-brand-700 dark:text-[#7aa2ff] border border-brand-200 dark:border-[#2c385c] mb-4">
          <GitPullRequest className="w-3.5 h-3.5" />
          <span>Open-Source Guide · MIT Code &amp; CC-BY-SA Content</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 dark:text-[#e8ebf4] tracking-tight leading-tight mb-3">
          Contribute to ML<span className="text-brand-600 dark:text-[#7aa2ff]">Theta</span>
        </h1>
        <p className="text-sm sm:text-base text-stone-700 dark:text-[#b3bdd6] leading-relaxed max-w-2xl mb-6">
          MLTheta is built by students, educators, and open-source contributors who believe machine
          learning should be visual, intuitive, and free forever. Whether this is your first pull
          request or your hundredth, this guide walks you from picking an issue to getting merged.
        </p>

        <div className="flex flex-wrap gap-3">
          <a
            href={`${ISSUES_URL}?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-brand-600 hover:bg-brand-700 dark:bg-[#7aa2ff] dark:text-[#0a0c13] text-white transition-colors shadow-2xs"
          >
            <span>Browse Good First Issues</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href={CONTRIBUTING_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold border border-[#dbd1b5] dark:border-[#283044] bg-[#f8f4e6] dark:bg-[#141926] text-stone-800 dark:text-[#e8ebf4] hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-colors"
          >
            <span>Read CONTRIBUTING.md</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <Link
            href="/learn"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-brand-700 dark:text-[#7aa2ff] hover:underline"
          >
            <span>Explore Topics</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      {/* Ways to Contribute */}
      <section className="mb-12">
        <h2 className="text-xl font-bold text-stone-900 dark:text-[#e8ebf4] mb-4">
          Ways You Can Help
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {CONTRIBUTION_WAYS.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="p-5 rounded-2xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2] dark:bg-[#10131d] shadow-2xs"
            >
              <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-[#1a2238] border border-brand-200 dark:border-[#2c385c] text-brand-700 dark:text-[#7aa2ff] flex items-center justify-center mb-3">
                <Icon className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-stone-900 dark:text-[#e8ebf4] mb-1.5">
                {title}
              </h3>
              <p className="text-xs text-stone-700 dark:text-[#8b93a8] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Contribution Rules & Guidelines */}
      <section className="mb-12 space-y-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-brand-600 dark:text-[#7aa2ff]" />
          <h2 className="text-xl font-bold text-stone-900 dark:text-[#e8ebf4]">
            Contribution Rules &amp; Project Standards
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* File Ownership */}
          <div className="p-5 rounded-2xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2] dark:bg-[#10131d] space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-[#e8ebf4]">
              <FolderGit2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>1 Contributor = 1 Branch = 1 Topic</span>
            </div>
            <p className="text-xs text-stone-700 dark:text-[#8b93a8] leading-relaxed">
              Keep every PR focused on one topic or issue so contributors can work in parallel with
              zero merge conflicts.
            </p>
            <ul className="space-y-1.5 text-xs text-stone-700 dark:text-[#c9d1e6]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Create{' '}
                  <code className="px-1 py-0.5 rounded bg-[#efe7d2] dark:bg-[#161b29] font-mono text-[11px]">
                    src/content/&lt;part&gt;/&lt;chapter&gt;/&lt;slug&gt;.mdx
                  </code>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Build figure in{' '}
                  <code className="px-1 py-0.5 rounded bg-[#efe7d2] dark:bg-[#161b29] font-mono text-[11px]">
                    src/components/figures/
                  </code>{' '}
                  &amp; diagrams in{' '}
                  <code className="px-1 py-0.5 rounded bg-[#efe7d2] dark:bg-[#161b29] font-mono text-[11px]">
                    public/images/&lt;slug&gt;/
                  </code>
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Register your lesson in{' '}
                  <code className="px-1 py-0.5 rounded bg-[#efe7d2] dark:bg-[#161b29] font-mono text-[11px]">
                    src/lib/contentRegistry.ts
                  </code>{' '}
                  (do <strong>not</strong> edit{' '}
                  <code className="px-1 py-0.5 rounded bg-[#efe7d2] dark:bg-[#161b29] font-mono text-[11px]">
                    src/lib/toc.ts
                  </code>{' '}
                  — live counts update automatically)
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Upload PDFs &amp; notebooks to{' '}
                  <a
                    href="https://github.com/mltheta/resources"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand-700 dark:text-[#7aa2ff] underline"
                  >
                    mltheta/resources
                  </a>
                  , never inside <code className="font-mono text-[11px]">mltheta/mltheta</code>
                </span>
              </li>
            </ul>
          </div>

          {/* Quality & Formatting Standards */}
          <div className="p-5 rounded-2xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2] dark:bg-[#10131d] space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-[#e8ebf4]">
              <Layers className="w-4 h-4 text-brand-600 dark:text-[#7aa2ff]" />
              <span>MDX, LaTeX &amp; Code Standards</span>
            </div>
            <ul className="space-y-1.5 text-xs text-stone-700 dark:text-[#c9d1e6] leading-relaxed">
              <li>
                • <strong>Code of Conduct:</strong> Be respectful, constructive in reviews, and test
                changes locally before opening a PR.
              </li>
              <li>
                • <strong>8-Section Lesson Template:</strong> Mirror{' '}
                <code className="px-1 py-0.5 rounded bg-[#efe7d2] dark:bg-[#161b29] font-mono text-[11px]">
                  linear-regression.mdx
                </code>{' '}
                with all 8 <code className="font-mono text-[11px]">&lt;Section label=...&gt;</code>{' '}
                blocks and 15–25 MCQs.
              </li>
              <li>
                • <strong>Mobile-First KaTeX:</strong> Wrap multi-line math in{' '}
                <code className="font-mono text-[11px]">\begin{'{aligned}'}</code>, keep lines short
                (~30–35 chars), and avoid JSX template literals inside{' '}
                <code className="font-mono text-[11px]">&lt;Formula&gt;</code>.
              </li>
              <li>
                • <strong>Theme Compatibility:</strong> Verify both the warm sepia paper theme and
                dark mode (<code className="font-mono text-[11px]">dark:</code> classes), plus clean
                responsive behavior on mobile and Capacitor Android builds.
              </li>
            </ul>
          </div>
        </div>

        {/* Commit Message Conventions */}
        <div className="p-5 rounded-2xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2] dark:bg-[#10131d]">
          <h3 className="text-sm font-bold text-stone-900 dark:text-[#e8ebf4] mb-3">
            Commit Message Conventions
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {COMMIT_CONVENTIONS.map((item) => (
              <div
                key={item.prefix}
                className="p-3 rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6] dark:bg-[#141926]"
              >
                <code className="text-xs font-mono font-bold text-brand-700 dark:text-[#7aa2ff]">
                  {item.prefix}
                </code>
                <p className="text-[11px] text-stone-600 dark:text-[#8b93a8] mt-1">{item.usage}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Step-by-Step Guide */}
      <section className="mb-12">
        <h2 className="text-xl font-bold text-stone-900 dark:text-[#e8ebf4] mb-5">
          Beginner-Friendly Step-by-Step Guide
        </h2>

        <div className="space-y-5">
          {STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2] dark:bg-[#10131d] p-5 sm:p-6 shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2.5">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-brand-600 dark:bg-[#7aa2ff] text-white dark:text-[#0a0c13]">
                    {item.step}
                  </span>
                  <h3 className="text-base font-bold text-stone-900 dark:text-[#e8ebf4]">
                    {item.title}
                  </h3>
                </div>
                {item.linkHref && (
                  <a
                    href={item.linkHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 dark:text-[#7aa2ff] hover:underline"
                  >
                    <span>{item.linkLabel}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>

              <p className="text-xs sm:text-sm text-stone-700 dark:text-[#b3bdd6] leading-relaxed mb-3">
                {item.summary}
              </p>

              {item.command && <CopyCommandBlock label={item.label} command={item.command} />}
            </div>
          ))}
        </div>
      </section>

      {/* Detailed Guide: How to Add a New Topic */}
      <section id="add-topic" className="mb-12 space-y-6 scroll-mt-[calc(var(--header-height)+16px)]">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 mb-2">
            Topic Authoring Blueprint
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-stone-900 dark:text-[#e8ebf4] mb-1.5">
            How to Add a New Topic (Detailed Guide)
          </h2>
          <p className="text-xs sm:text-sm text-stone-700 dark:text-[#8b93a8] leading-relaxed">
            Every syllabus topic is already listed in{' '}
            <code className="px-1 py-0.5 rounded bg-[#efe7d2] dark:bg-[#161b29] font-mono text-[11px]">
              src/lib/toc.ts
            </code>
            . Use{' '}
            <code className="px-1 py-0.5 rounded bg-[#efe7d2] dark:bg-[#161b29] font-mono text-[11px]">
              src/content/classical-ml/supervised-regression/linear-regression.mdx
            </code>{' '}
            and{' '}
            <code className="px-1 py-0.5 rounded bg-[#efe7d2] dark:bg-[#161b29] font-mono text-[11px]">
              LinearRegressionFigure.tsx
            </code>{' '}
            as your canonical reference templates.
          </p>
        </div>

        {/* 1. Find slug & create files */}
        <div className="rounded-2xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2] dark:bg-[#10131d] p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-bold text-stone-900 dark:text-[#e8ebf4]">
            A. Locate Your Topic Slug &amp; Create Your Files
          </h3>
          <p className="text-xs sm:text-sm text-stone-700 dark:text-[#b3bdd6] leading-relaxed">
            Find your exact <code className="font-mono text-[11px]">partSlug</code>,{' '}
            <code className="font-mono text-[11px]">chapterSlug</code>, and{' '}
            <code className="font-mono text-[11px]">topicSlug</code> in{' '}
            <code className="font-mono text-[11px]">src/lib/toc.ts</code>, then create:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6] dark:bg-[#141926]">
              <p className="font-bold text-stone-900 dark:text-[#e8ebf4] mb-1">1. Lesson MDX File</p>
              <code className="font-mono text-[11px] text-brand-700 dark:text-[#7aa2ff] break-all">
                src/content/&lt;part&gt;/&lt;chapter&gt;/&lt;topic-slug&gt;.mdx
              </code>
            </div>
            <div className="p-3.5 rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6] dark:bg-[#141926]">
              <p className="font-bold text-stone-900 dark:text-[#e8ebf4] mb-1">2. Interactive Figure</p>
              <code className="font-mono text-[11px] text-brand-700 dark:text-[#7aa2ff] break-all">
                src/components/figures/&lt;TopicName&gt;Figure.tsx
              </code>
            </div>
            <div className="p-3.5 rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6] dark:bg-[#141926]">
              <p className="font-bold text-stone-900 dark:text-[#e8ebf4] mb-1">3. Static Diagrams</p>
              <code className="font-mono text-[11px] text-brand-700 dark:text-[#7aa2ff] break-all">
                public/images/&lt;topic-slug&gt;/01_diagram.svg
              </code>
            </div>
            <div className="p-3.5 rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6] dark:bg-[#141926]">
              <p className="font-bold text-stone-900 dark:text-[#e8ebf4] mb-1">4. Study Notes (Separate Repo)</p>
              <code className="font-mono text-[11px] text-brand-700 dark:text-[#7aa2ff] break-all">
                mltheta/resources/&lt;part&gt;/&lt;chapter&gt;/&lt;topic-slug&gt;/
              </code>
            </div>
          </div>
        </div>

        {/* 2. Starter MDX & 8-Section Structure */}
        <div className="rounded-2xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2] dark:bg-[#10131d] p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-bold text-stone-900 dark:text-[#e8ebf4]">
            B. Required MDX Header &amp; 8-Section Structure
          </h3>
          <p className="text-xs sm:text-sm text-stone-700 dark:text-[#b3bdd6] leading-relaxed">
            Start your <code className="font-mono text-[11px]">.mdx</code> file with these shared
            component imports and <code className="font-mono text-[11px]">metadata</code> (add 3–10
            lowercase <code className="font-mono text-[11px]">keywords</code> that do not duplicate
            headings or bold terms—they power curriculum search):
          </p>

          <CopyCommandBlock label="Starter MDX Imports & Metadata" command={TOPIC_MDX_STARTER} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {TOPIC_SECTIONS.map((sec) => (
              <div
                key={sec.num}
                className="p-3.5 rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6] dark:bg-[#141926]"
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-5 h-5 rounded-full bg-brand-600 dark:bg-[#7aa2ff] text-white dark:text-[#0a0c13] text-[11px] font-bold flex items-center justify-center shrink-0">
                    {sec.num}
                  </span>
                  <code className="text-[11px] font-mono font-bold text-stone-900 dark:text-[#e8ebf4] truncate">
                    {sec.label}
                  </code>
                </div>
                <p className="text-[11.5px] text-stone-700 dark:text-[#8b93a8] leading-relaxed">
                  {sec.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Interactive Figure, KaTeX & Quiz Rules */}
        <div className="rounded-2xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2] dark:bg-[#10131d] p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-bold text-stone-900 dark:text-[#e8ebf4]">
            C. Interactive Figure, Mobile KaTeX &amp; Quiz Checklist
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-4 rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6] dark:bg-[#141926] space-y-1.5">
              <p className="font-bold text-stone-900 dark:text-[#e8ebf4]">Interactive Figure</p>
              <p className="text-stone-700 dark:text-[#8b93a8] leading-relaxed">
                Wrap in <code className="font-mono text-[11px]">&lt;FigureBox&gt;</code> with{' '}
                <code className="font-mono text-[11px]">title</code>,{' '}
                <code className="font-mono text-[11px]">caption</code>,{' '}
                <code className="font-mono text-[11px]">controls</code> (4{' '}
                <code className="font-mono text-[11px]">Presets</code>,{' '}
                <code className="font-mono text-[11px]">Slider</code>,{' '}
                <code className="font-mono text-[11px]">Toggle</code>, Reset), and dark{' '}
                <code className="font-mono text-[11px]">liveValues</code> telemetry. Use responsive
                D3 <code className="font-mono text-[11px]">viewBox</code> SVG or{' '}
                <code className="font-mono text-[11px]">ThreeCanvas</code> for 3D.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6] dark:bg-[#141926] space-y-1.5">
              <p className="font-bold text-stone-900 dark:text-[#e8ebf4]">Mobile-First LaTeX</p>
              <p className="text-stone-700 dark:text-[#8b93a8] leading-relaxed">
                Wrap multi-line equations in{' '}
                <code className="font-mono text-[11px]">\begin{'{aligned}'} ... \end{'{aligned}'}</code>,
                keep lines around 30–35 visible chars so they fit mobile screens, and never put JSX
                template literals inside <code className="font-mono text-[11px]">&lt;Formula&gt;</code>.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-[#e5ddc4] dark:border-[#1f2433] bg-[#f8f4e6] dark:bg-[#141926] space-y-1.5">
              <p className="font-bold text-stone-900 dark:text-[#e8ebf4]">Quiz Bank (15–25 MCQs)</p>
              <p className="text-stone-700 dark:text-[#8b93a8] leading-relaxed">
                Provide <code className="font-mono text-[11px]">id</code>,{' '}
                <code className="font-mono text-[11px]">kind: &apos;mcq&apos;</code>,{' '}
                <code className="font-mono text-[11px]">text</code>,{' '}
                <code className="font-mono text-[11px]">options</code>,{' '}
                <code className="font-mono text-[11px]">correctIndex</code>, clear{' '}
                <code className="font-mono text-[11px]">explanation</code>, and optional{' '}
                <code className="font-mono text-[11px]">figureHint</code>.
              </p>
            </div>
          </div>
        </div>

        {/* 4. Wire up & verify */}
        <div className="rounded-2xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2] dark:bg-[#10131d] p-5 sm:p-6 space-y-4">
          <h3 className="text-base font-bold text-stone-900 dark:text-[#e8ebf4]">
            D. Wire Up Your Lesson &amp; Sync Automatic Live Status
          </h3>
          <p className="text-xs sm:text-sm text-stone-700 dark:text-[#b3bdd6] leading-relaxed">
            Creating the <code className="font-mono text-[11px]">.mdx</code> file alone is not
            enough—register it in{' '}
            <code className="font-mono text-[11px]">src/lib/contentRegistry.ts</code> (and if it
            includes a 3D <code className="font-mono text-[11px]">ThreeCanvas</code> figure, add
            your slug to <code className="font-mono text-[11px]">THREE_D_SLUGS</code> in{' '}
            <code className="font-mono text-[11px]">src/app/learn/CurriculumView.tsx</code>). Do
            not edit <code className="font-mono text-[11px]">src/lib/toc.ts</code>—running{' '}
            <code className="font-mono text-[11px]">npm run sync:search</code> or{' '}
            <code className="font-mono text-[11px]">npm run build</code> automatically marks your
            topic as <strong>Live</strong>.
          </p>

          <CopyCommandBlock label="Register in src/lib/contentRegistry.ts" command={REGISTRY_SNIPPET} />
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="rounded-2xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2] dark:bg-[#10131d] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div>
          <h2 className="text-base font-bold text-stone-900 dark:text-[#e8ebf4] mb-1">
            Ready to ship your first contribution?
          </h2>
          <p className="text-xs text-stone-600 dark:text-[#8b93a8]">
            Pick an open issue or open a discussion on GitHub if you have questions before starting.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-stone-900 dark:bg-[#7aa2ff] text-white dark:text-[#0a0c13] hover:opacity-90 transition-opacity"
          >
            <span>Open Repository</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <Link
            href="/about"
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-[#dbd1b5] dark:border-[#283044] bg-[#f8f4e6] dark:bg-[#141926] text-stone-800 dark:text-[#e8ebf4] hover:border-brand-400 dark:hover:border-[#7aa2ff] transition-colors"
          >
            About MLTheta
          </Link>
        </div>
      </section>
    </div>
  );
}
