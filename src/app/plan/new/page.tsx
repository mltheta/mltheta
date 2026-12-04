'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAppState } from '@/components/layout/AppStateContext';
import { CONCEPTS, SUBJECTS } from '@/lib/concepts';

const PRESET_TEMPLATES = [
  { name: 'Neural nets', ids: ['gd', 'neu', 'bp', 'cnn'] },
  { name: 'Linear algebra', ids: ['vec', 'dot', 'mat', 'eig'] },
  { name: 'Algorithms', ids: ['bo', 'gr', 'rec', 'sort'] },
];

export default function NewPlanPage() {
  const router = useRouter();
  const { createPlan } = useAppState();
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<string[]>(['gd']);

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createPlan(name || 'Custom Study Plan', selected.length ? selected : ['gd']);
    router.push('/plan');
  };

  return (
    <div className="bg-[#0a0c13] text-[#e8ebf4] min-h-[calc(100vh-var(--header-height))] py-12 sm:py-16">
      <div className="w-full max-w-[820px] mx-auto px-5">
        <Link href="/plan" className="text-xs text-[#8b93a8] hover:text-[#7aa2ff]">
          ← Back to plans
        </Link>
        <h1 className="text-[clamp(26px,4vw,38px)] font-extrabold text-[#e8ebf4] mt-2 mb-2">
          Create a New Study Plan
        </h1>
        <p className="text-sm text-[#8b93a8] mb-7">
          Name your goal and pick target concepts. Prerequisites will be scheduled automatically.
        </p>

        <form
          onSubmit={handleCreate}
          className="bg-[#10131d] border border-[#1f2433] rounded-2xl p-6 space-y-6"
        >
          <label className="block text-xs text-[#8b93a8]">
            <span className="font-semibold text-[#e8ebf4] block mb-1.5">Plan name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Exam Prep: Neural Networks"
              className="w-full bg-[#0b0e17] text-[#e8ebf4] border border-[#1f2433] rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#7aa2ff]"
            />
          </label>

          <div>
            <span className="text-xs font-semibold text-[#e8ebf4] block mb-2">
              Quick templates
            </span>
            <div className="flex flex-wrap gap-2">
              {PRESET_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.name}
                  type="button"
                  onClick={() => {
                    setName(tpl.name);
                    setSelected(tpl.ids);
                  }}
                  className="px-3.5 py-1.5 rounded-full text-xs border border-[#1f2433] text-[#8b93a8] hover:text-[#e8ebf4] hover:border-[#7aa2ff] cursor-pointer transition-colors"
                >
                  {tpl.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-[#e8ebf4] block mb-2">
              Select target concepts ({selected.length} selected)
            </span>
            <div className="flex flex-wrap gap-2">
              {CONCEPTS.map((c) => {
                const active = selected.includes(c.id);
                const color = SUBJECTS[c.subject].css;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggle(c.id)}
                    style={{
                      borderColor: active ? color : '#1f2433',
                      backgroundColor: active ? color : 'transparent',
                      color: active ? '#0a0c13' : '#e8ebf4',
                    }}
                    className={`px-3 py-1 rounded-full border text-xs cursor-pointer transition-all ${
                      active ? 'font-semibold' : ''
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full font-semibold text-sm bg-[#7aa2ff] text-[#0a0c13] cursor-pointer"
            >
              Create plan →
            </button>
            <Link
              href="/plan"
              className="px-5 py-2.5 rounded-full font-semibold text-sm border border-[#1f2433] text-[#8b93a8] hover:text-[#e8ebf4]"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
