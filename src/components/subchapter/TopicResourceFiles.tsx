'use client';

import { useState, useEffect } from 'react';
import type { TopicFile } from '@/lib/topicFiles';
import { fetchLiveTopicFiles } from '@/lib/liveTopicFiles';
import { downloadStudyResource } from '@/lib/resourceDownload';
import { openExternalUrl } from '@/lib/externalLinks';
import { OfflineModal } from '@/components/common/OfflineModal';
import { getTopicLocation } from '@/lib/toc';
import { Capacitor } from '@capacitor/core';

interface TopicResourceFilesProps {
  topicSlug: string;
  topicTitle: string;
  files: TopicFile[];
}

function getFileMeta(name: string, ext: string) {
  if (name.toLowerCase() === 'readme.md') {
    return { icon: '📖', badge: 'Topic Guide', color: 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/60' };
  }

  switch (ext) {
    case 'pdf':
      return { icon: '📕', badge: 'PDF Note', color: 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800/60' };
    case 'ipynb':
      return { icon: '🪐', badge: 'Jupyter Notebook', color: 'bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-800/60' };
    case 'py':
      return { icon: '🐍', badge: 'Python Script', color: 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/60' };
    case 'tex':
      return { icon: '📐', badge: 'LaTeX Source', color: 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800/60' };
    case 'md':
    case 'markdown':
      return { icon: '📝', badge: 'Markdown Note', color: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60' };
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'svg':
      return { icon: '🖼️', badge: 'Diagram / Image', color: 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800/60' };
    case 'zip':
    case 'tar':
    case 'gz':
      return { icon: '📦', badge: 'Dataset / Archive', color: 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60' };
    default:
      return { icon: '📄', badge: ext.toUpperCase() || 'FILE', color: 'bg-slate-100 dark:bg-[#161b29] text-slate-700 dark:text-[#c9d1e6] border-slate-200 dark:border-[#283044]' };
  }
}

export function TopicResourceFiles({ topicSlug, topicTitle, files }: TopicResourceFilesProps) {
  const [liveFiles, setLiveFiles] = useState<TopicFile[]>(files);
  const [offlineModalOpen, setOfflineModalOpen] = useState(false);
  const [activeFileName, setActiveFileName] = useState<string>('');
  const loc = getTopicLocation(topicSlug);
  const relPath = loc ? `${loc.partSlug}/${loc.chapterSlug}/${topicSlug}` : topicSlug;
  const githubFolderUrl = `https://github.com/mltheta/resources/tree/main/${relPath}`;

  useEffect(() => {
    setLiveFiles(files);
    let cancelled = false;
    fetchLiveTopicFiles(topicSlug).then((fetched) => {
      if (!cancelled && fetched !== null) {
        setLiveFiles(fetched);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [topicSlug, files]);

  async function handleDownload(file: TopicFile) {
    setActiveFileName(file.name);
    await downloadStudyResource(
      {
        name: file.name,
        href: file.href,
        githubUrl: file.githubUrl,
      },
      topicSlug,
      () => setOfflineModalOpen(true)
    );
  }

  return (
    <>
      <div className="my-8 rounded-2xl border border-[#ded5bd] dark:border-[#1f2433] bg-[#fcfaf2]/95 dark:bg-[#10131d] p-6 shadow-2xs">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">📁</span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-[#7aa2ff]">
                  Study Notes & Files
                </span>
                <span className="text-[10px] px-2 py-0.2 rounded-full font-semibold bg-slate-100 dark:bg-[#161b29] text-slate-600 dark:text-[#c9d1e6] border border-slate-200 dark:border-[#283044]">
                  {liveFiles.length} {liveFiles.length === 1 ? 'file' : 'files'}
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-[#e8ebf4]">
                Topic Resources
              </h3>
            </div>
          </div>

          <a
            href={githubFolderUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (Capacitor.isNativePlatform()) {
                e.preventDefault();
                openExternalUrl(githubFolderUrl);
              }
            }}
            className="text-xs font-semibold text-slate-600 dark:text-[#c9d1e6] hover:text-brand-600 dark:hover:text-[#7aa2ff] transition-colors flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200/80 dark:border-[#283044] bg-white dark:bg-[#161b29] hover:bg-slate-50 dark:hover:bg-[#1d2436] shadow-2xs"
          >
            <span>GitHub</span>
            <span className="text-[10px]">↗</span>
          </a>
        </div>

        {liveFiles.length > 0 ? (
          <div className="space-y-2.5">
            {liveFiles.map((file) => {
              const meta = getFileMeta(file.name, file.extension);

              return (
                <div
                  key={file.name}
                  className="flex items-center justify-between p-3 sm:p-3.5 rounded-xl border border-slate-200/80 dark:border-[#1f2433] dark:bg-[#141926] hover:border-brand-300 dark:hover:border-[#344060] hover:bg-brand-50/20 dark:hover:bg-[#182032] transition-all gap-2 sm:gap-3"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <span className="text-xl flex-shrink-0">{meta.icon}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-[#e8ebf4] truncate">
                          {file.name}
                        </p>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium border ${meta.color}`}>
                          {meta.badge}
                        </span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-400 dark:text-[#8b93a8] mt-0.5 font-mono">
                        {file.size} · Modified {file.updatedAt}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 sm:gap-2 flex-shrink-0">
                    <a
                      href={file.href}
                      download={file.name}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (Capacitor.isNativePlatform()) {
                          e.preventDefault();
                          handleDownload(file);
                        }
                      }}
                      className="px-2.5 sm:px-3 py-1 sm:py-1.5 text-xs font-semibold rounded-lg bg-brand-600 text-white hover:bg-brand-700 active:scale-95 transition-all shadow-2xs text-center flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>⬇</span>
                      <span>Download</span>
                    </a>
                    <a
                      href={file.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (Capacitor.isNativePlatform()) {
                          e.preventDefault();
                          openExternalUrl(file.githubUrl);
                        }
                      }}
                      className="inline-flex items-center justify-center px-2 sm:px-2.5 py-1 sm:py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#283044] text-slate-600 dark:text-[#c9d1e6] hover:bg-slate-50 dark:hover:bg-[#1d2436] active:scale-95 transition-all text-center cursor-pointer"
                    >
                      GitHub ↗
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-[#283044] bg-slate-50/60 dark:bg-[#0d1018] p-5 text-center">
            <p className="text-2xl mb-1.5">🗂️</p>
            <p className="text-xs font-semibold text-slate-700 dark:text-[#e8ebf4] mb-1">
              No notes uploaded for this topic yet
            </p>
            <p className="text-xs text-slate-500 dark:text-[#8b93a8] max-w-md mx-auto leading-relaxed">
              Lecture notes, summaries, and notebook exercises will be added here. You can also view or contribute notes on GitHub.
            </p>
          </div>
        )}
      </div>

      <OfflineModal
        isOpen={offlineModalOpen}
        onClose={() => setOfflineModalOpen(false)}
        fileName={activeFileName}
      />
    </>
  );
}
