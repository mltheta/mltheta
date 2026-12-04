'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAppState } from '@/components/layout/AppStateContext';
import { CONTRIBUTING_URL, GITHUB_URL, ISSUES_URL } from '@/lib/concepts';

interface GhContributor {
  login: string;
  avatar_url: string;
  html_url: string;
}

interface GhIssue {
  title: string;
  html_url: string;
  tag: string;
}

const AVATAR_COLS = ['#7aa2ff', '#ff8fb1', '#9ee6b8', '#ffc86b', '#b79cff', '#6fe0e0'];
const AVATAR_INITIALS = 'SAKRMTNFHJLP'.split('');

const SAMPLE_ISSUES: GhIssue[] = [
  { title: 'Add "Eigenvectors" scene', html_url: ISSUES_URL, tag: 'good first scene' },
  { title: 'Bangla text for "Big-O"', html_url: ISSUES_URL, tag: 'translation' },
  { title: 'Keyboard controls for sliders', html_url: ISSUES_URL, tag: 'accessibility' },
];

const CACHE_KEY = 'mltheta_gh_community_v1';

export function CommunityAndFooter() {
  const { t } = useAppState();
  const [contributors, setContributors] = useState<GhContributor[] | null>(null);
  const [issues, setIssues] = useState<GhIssue[]>(SAMPLE_ISSUES);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    let cancelled = false;
    try {
      const cached = sessionStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Date.now() - parsed.ts < 10 * 60 * 1000) {
          if (Array.isArray(parsed.contributors) && parsed.contributors.length) {
            setContributors(parsed.contributors);
          }
          if (Array.isArray(parsed.issues) && parsed.issues.length) {
            setIssues(parsed.issues);
          }
          setIsLive(true);
          return;
        }
      }
    } catch {
      // ignore storage errors
    }

    Promise.all([
      fetch('https://api.github.com/repos/mltheta/mltheta/contributors?per_page=12').then((r) =>
        r.ok ? r.json() : null
      ),
      fetch('https://api.github.com/repos/mltheta/mltheta/issues?state=open&per_page=5').then((r) =>
        r.ok ? r.json() : null
      ),
    ])
      .then(([contribsData, issuesData]) => {
        if (cancelled) return;
        const nextContribs: GhContributor[] = Array.isArray(contribsData)
          ? contribsData
              .filter((c: { login?: string; avatar_url?: string; html_url?: string }) => c.login && c.avatar_url)
              .slice(0, 12)
          : [];
        const nextIssues: GhIssue[] = Array.isArray(issuesData)
          ? issuesData
              .filter((it: { pull_request?: unknown }) => !it.pull_request)
              .slice(0, 3)
              .map((it: { title: string; html_url: string; labels?: { name: string }[] }) => ({
                title: it.title,
                html_url: it.html_url,
                tag: it.labels?.[0]?.name || 'issue',
              }))
          : [];

        if (nextContribs.length) setContributors(nextContribs);
        if (nextIssues.length) setIssues(nextIssues);
        if (nextContribs.length || nextIssues.length) {
          setIsLive(true);
          try {
            sessionStorage.setItem(
              CACHE_KEY,
              JSON.stringify({ ts: Date.now(), contributors: nextContribs, issues: nextIssues })
            );
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {
        // graceful fallback to static sample data
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      {/* Open Source */}
      <section id="open" className="py-14 sm:py-20 scroll-mt-[var(--header-height)]">
        <div className="w-full max-w-[1180px] mx-auto px-5">
          <h2 className="text-[clamp(26px,4vw,38px)] font-bold leading-tight tracking-tight mb-2.5 text-[#e8ebf4]">
            {t('os_h')}
          </h2>
          <p className="text-[#8b93a8] mb-8 max-w-[620px]">{t('os_p')}</p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 items-center">
            <ul className="divide-y divide-[#1f2433]">
              {[t('os1'), t('os2'), t('os3')].map((item) => (
                <li key={item} className="py-3.5 flex gap-3 text-sm sm:text-base text-[#e8ebf4]">
                  <span className="text-[#7aa2ff]">◆</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <pre className="bg-[#0b0e17] border border-[#1f2433] rounded-2xl p-4 overflow-x-auto text-xs sm:text-[13px] leading-relaxed font-mono text-[#c9d1e6]">
              <span className="text-[#5c6480]">{'// scenes/math/dot-product/scene.js'}</span>
              {'\n'}
              <span className="text-[#7aa2ff]">export default</span> {'{\n'}
              {'  id: '}
              <span className="text-[#9ee6b8]">&quot;dot-product&quot;</span>
              {',\n  title: { en: '}
              <span className="text-[#9ee6b8]">&quot;Dot product&quot;</span>
              {', bn: '}
              <span className="text-[#9ee6b8]">&quot;ডট প্রোডাক্ট&quot;</span>
              {' },\n  needs: ['}
              <span className="text-[#9ee6b8]">&quot;vectors&quot;</span>
              {'],\n  params: { angle: { min: 0, max: 180, value: 45 } },\n  '}
              <span className="text-[#7aa2ff]">build</span>
              {'({ THREE, scene, params }) {\n    '}
              <span className="text-[#5c6480]">{'// add meshes here'}</span>
              {'\n  },\n  '}
              <span className="text-[#7aa2ff]">update</span>
              {'({ params }) { '}
              <span className="text-[#5c6480]">{'/* per frame */'}</span>
              {' },\n  predict: '}
              <span className="text-[#9ee6b8]">&quot;What happens at 90°?&quot;</span>
              {',\n}'}
            </pre>
          </div>
        </div>
      </section>

      {/* Community */}
      <section className="py-16 sm:py-20">
        <div className="w-full max-w-[1180px] mx-auto px-5">
          <h2 className="text-[clamp(26px,4vw,38px)] font-bold leading-tight tracking-tight mb-2.5 text-[#e8ebf4]">
            {t('com_h')}
          </h2>
          <p className="text-[#8b93a8] mb-8 max-w-[620px]">{t('com_p')}</p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
            <div>
              <div className="flex flex-wrap gap-2 mb-3.5">
                {contributors && contributors.length > 0
                  ? contributors.map((c) => (
                      <a
                        key={c.login}
                        href={c.html_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={c.login}
                      >
                        <Image
                          src={c.avatar_url}
                          alt={c.login}
                          width={40}
                          height={40}
                          unoptimized
                          className="w-10 h-10 rounded-full object-cover border border-[#1f2433] hover:border-[#7aa2ff] transition-colors"
                        />
                      </a>
                    ))
                  : AVATAR_INITIALS.map((ch, i) => (
                      <div
                        key={`${ch}-${i}`}
                        className="w-10 h-10 rounded-full grid place-items-center font-bold text-sm text-[#0a0c13]"
                        style={{ backgroundColor: AVATAR_COLS[i % 6] }}
                      >
                        {ch}
                      </div>
                    ))}
                <a
                  href={CONTRIBUTING_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Become a contributor"
                  className="w-10 h-10 rounded-full grid place-items-center font-bold text-sm border border-dashed border-[#7aa2ff] text-[#7aa2ff] hover:bg-[#7aa2ff]/10 transition-colors"
                >
                  +
                </a>
              </div>
              <p className="text-xs text-[#8b93a8]">
                {isLive ? 'Live contributors from mltheta/mltheta on GitHub.' : t('av_note')}
              </p>
            </div>

            <div>
              <h3 className="text-base font-bold text-[#e8ebf4] mb-3">{t('good')}</h3>
              {issues.map((issue) => (
                <a
                  key={issue.title}
                  href={issue.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex justify-between items-center gap-3 px-3.5 py-3 bg-[#10131d] border border-[#1f2433] hover:border-[#7aa2ff] rounded-xl mb-2 text-sm text-[#e8ebf4] transition-colors"
                >
                  <span className="truncate">{issue.title}</span>
                  <em className="not-italic text-[#7aa2ff] text-xs whitespace-nowrap">
                    {issue.tag}
                  </em>
                </a>
              ))}
              <p className="text-xs text-[#8b93a8] mt-2">
                {isLive ? 'Live open issues from mltheta/mltheta on GitHub.' : t('iss_note')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Works Everywhere */}
      <section className="py-16 sm:py-20">
        <div className="w-full max-w-[1180px] mx-auto px-5">
          <h2 className="text-[clamp(26px,4vw,38px)] font-bold leading-tight tracking-tight mb-2.5 text-[#e8ebf4]">
            {t('every_h')}
          </h2>
          <p className="text-[#8b93a8] mb-8 max-w-[620px]">{t('every_p')}</p>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              { icon: '</>', text: t('b1') },
              { icon: '📴', text: t('b2') },
              { icon: '💻', text: t('b3') },
              { icon: 'বা / En', text: t('b4') },
            ].map((b) => (
              <div
                key={b.text}
                className="bg-[#10131d] border border-[#1f2433] rounded-2xl p-5 text-center"
              >
                <b className="block text-2xl mb-1 text-[#e8ebf4]">{b.icon}</b>
                <span className="text-sm text-[#8b93a8]">{b.text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-12 sm:py-16">
        <div className="w-full max-w-[1180px] mx-auto px-5">
          <div
            className="text-center border border-[#1f2433] rounded-3xl px-6 py-16"
            style={{
              background: 'linear-gradient(180deg, transparent, rgba(122, 162, 255, 0.09))',
            }}
          >
            <h2 className="text-[clamp(24px,4vw,36px)] font-bold max-w-[700px] mx-auto mb-6 text-[#e8ebf4]">
              {t('cta_h')}
            </h2>
            <div className="flex flex-wrap justify-center gap-3">
              <a
                href="#plan"
                className="px-6 py-3 rounded-full font-semibold text-sm bg-[#7aa2ff] text-[#0a0c13] hover:shadow-[0_0_24px_rgba(122,162,255,0.45)] transition-all"
              >
                {t('explore')}
              </a>
              <a
                href={CONTRIBUTING_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 rounded-full font-semibold text-sm border border-[#1f2433] text-[#e8ebf4] hover:border-[#7aa2ff] transition-all"
              >
                {t('contribute')}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1f2433] py-9 text-sm text-[#8b93a8]">
        <div className="w-full max-w-[1180px] mx-auto px-5 flex flex-wrap gap-4 justify-between items-center">
          <span>© MLTheta · MIT / CC-BY-SA</span>
          <div className="flex flex-wrap gap-5">
            <Link href="/learn" className="hover:text-[#e8ebf4] transition-colors">
              Docs
            </Link>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#e8ebf4] transition-colors"
            >
              GitHub
            </a>
            <a
              href={CONTRIBUTING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#e8ebf4] transition-colors"
            >
              Contributor guide
            </a>
            <Link href="/about" className="hover:text-[#e8ebf4] transition-colors">
              License
            </Link>
            <a
              href={ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#e8ebf4] transition-colors"
            >
              Roadmap
            </a>
            <Link href="/credits" className="hover:text-[#e8ebf4] transition-colors">
              Community
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}
