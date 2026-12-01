import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  Clock,
  Puzzle,
  Sigma,
  SlidersHorizontal,
  Smartphone,
} from 'lucide-react';
import { toc } from '@/lib/toc';
import { HomeHeroActions } from '@/components/home/HomeHeroActions';
import { HomeDownloadBanner } from '@/components/home/HomeDownloadBanner';
import { HomeCurriculum } from '@/components/home/HomeCurriculum';

const FEATURED_LESSONS = [
  {
    title: 'Gradient Descent',
    subtitle: 'Math Foundations · Calculus',
    minutes: 8,
    href: '/learn/math-foundations/calculus/gradient-descent',
    blurb: 'Watch step size and loss contours guide parameters to a minimum.',
  },
  {
    title: 'Eigenvalues & Eigenvectors',
    subtitle: 'Math Foundations · Linear Algebra',
    minutes: 8,
    href: '/learn/math-foundations/linear-algebra/eigenvalues-eigenvectors',
    blurb: 'See which directions stay invariant under a 2D linear transformation.',
  },
  {
    title: 'Logistic Regression',
    subtitle: 'Classical ML · Classification',
    minutes: 8,
    href: '/learn/classical-ml/supervised-classification/logistic-regression',
    blurb: 'Drag decision boundaries and explore sigmoid probabilities live.',
  },
  {
    title: 'k-Nearest Neighbors',
    subtitle: 'Classical ML · Classification',
    minutes: 7,
    href: '/learn/classical-ml/supervised-classification/knn',
    blurb: 'Adjust k and distance metrics to see classification regions shift.',
  },
];

const CAPABILITIES = [
  { icon: SlidersHorizontal, label: 'Interactive figures' },
  { icon: Puzzle, label: 'Step-by-step quizzes' },
  { icon: Sigma, label: 'Visual math' },
  { icon: Smartphone, label: 'Mobile friendly' },
];

export default function HomePage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      {/* Hero */}
      <section className="text-center mb-10 sm:mb-12">
        <div className="flex justify-center mb-4">
          <Image
            src="/logo.png"
            alt="MLTheta Logo"
            width={80}
            height={80}
            className="w-18 h-18 sm:w-20 sm:h-20 object-contain drop-shadow-sm transition-transform hover:scale-105 duration-300"
            priority
          />
        </div>
        <span className="inline-block px-3 py-1 text-xs font-semibold text-brand-700 bg-brand-50 rounded-full border border-brand-200 mb-4">
          Free · Visual · Interactive
        </span>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-stone-900 mb-4 leading-tight tracking-tight">
          Machine Learning,{' '}
          <span className="text-brand-600">explained visually</span>
        </h1>
        <p className="text-base sm:text-lg text-stone-600 max-w-2xl mx-auto leading-relaxed">
          Drag a point. Move a slider. Watch the idea come alive. A free interactive
          textbook for college and undergraduate students — no coding required.
        </p>
        <HomeHeroActions />
      </section>

      {/* Capability strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-12">
        {CAPABILITIES.map(({ icon: Icon, label }) => (
          <div
            key={label}
            className="flex items-center justify-center sm:justify-start gap-2.5 px-3.5 py-2.5 bg-[#fcfaf2] rounded-xl border border-[#ded5bd] text-xs sm:text-sm font-medium text-stone-800 shadow-2xs"
          >
            <Icon className="w-4 h-4 text-brand-600 flex-shrink-0" />
            <span>{label}</span>
          </div>
        ))}
      </section>

      {/* Featured live interactive lessons */}
      <section className="mb-12">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl sm:text-2xl font-bold text-stone-900">
            Start with a Live Lesson
          </h2>
          <Link
            href="/learn"
            className="text-xs sm:text-sm font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
          >
            <span>All lessons</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {FEATURED_LESSONS.map((lesson) => (
            <Link
              key={lesson.href}
              href={lesson.href}
              className="group p-4 sm:p-5 bg-[#fcfaf2] rounded-2xl border border-[#ded5bd] hover:border-brand-300 hover:bg-white transition-all shadow-2xs hover:shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                    {lesson.subtitle}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500">
                    <Clock className="w-3 h-3" />
                    {lesson.minutes}m
                  </span>
                </div>
                <h3 className="font-bold text-stone-900 group-hover:text-brand-700 transition-colors text-base">
                  {lesson.title}
                </h3>
                <p className="text-xs sm:text-sm text-stone-600 mt-1 leading-relaxed">
                  {lesson.blurb}
                </p>
              </div>
              <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 group-hover:translate-x-0.5 transition-transform">
                <span>Open interactive lesson</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Mobile App Banner (hidden inside native app) */}
      <HomeDownloadBanner />

      {/* Collapsible Curriculum */}
      <HomeCurriculum parts={toc} />
    </div>
  );
}
