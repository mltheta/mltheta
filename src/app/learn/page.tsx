import Link from 'next/link';
import { CurriculumView } from './CurriculumView';

export const metadata = {
  title: 'Curriculum Directory — MLTheta',
  description: 'Explore all machine learning topics organized by the ML Learning Checklist.',
};

export default function LearnIndexPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
      {/* Header */}
      <div className="mb-7">
        <nav className="text-xs text-stone-500 dark:text-[#8b93a8] mb-3 flex items-center gap-1.5">
          <Link href="/" className="hover:text-brand-700 dark:hover:text-[#7aa2ff] transition-colors">Home</Link>
          <span>/</span>
          <span className="text-stone-800 dark:text-[#e8ebf4] font-semibold">Curriculum</span>
        </nav>
        <h1 className="text-3xl font-extrabold text-stone-900 dark:text-[#e8ebf4] mb-2 tracking-tight">
          Machine Learning Curriculum
        </h1>
        <p className="text-stone-600 dark:text-[#8b93a8] text-sm max-w-2xl leading-relaxed">
          Explore structured parts, jump into interactive 3D lessons, or filter to live chapters.
        </p>
      </div>

      {/* Card-based Interactive Curriculum */}
      <CurriculumView />
    </div>
  );
}
