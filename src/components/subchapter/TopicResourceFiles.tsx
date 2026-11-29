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
    return { icon: '📖', badge: 'Topic Guide', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
  }

  switch (ext) {
    case 'pdf':
      return { icon: '📕', badge: 'PDF Note', color: 'bg-red-50 text-red-700 border-red-200' };
    case 'ipynb':
      return { icon: '🪐', badge: 'Jupyter Notebook', color: 'bg-orange-50 text-orange-700 border-orange-200' };
    case 'py':
      return { icon: '🐍', badge: 'Python Script', color: 'bg-blue-50 text-blue-700 border-blue-200' };
    case 'tex':
      return { icon: '📐', badge: 'LaTeX Source', color: 'bg-cyan-50 text-cyan-700 border-cyan-200' };
    case 'md':
    case 'markdown':
      return { icon: '📝', badge: 'Markdown Note', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'svg':
      return { icon: '🖼️', badge: 'Diagram / Image', color: 'bg-purple-50 text-purple-700 border-purple-200' };
    case 'zip':
    case 'tar':
    case 'gz':
      return { icon: '📦', badge: 'Dataset / Archive', color: 'bg-amber-50 text-amber-700 border-amber-200' };
    default:
      return { icon: '📄', badge: ext.toUpperCase() || 'FILE', color: 'bg-slate-100 text-slate-700 border-slate-200' };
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
      <div className="my-8 rounded-2xl border border-[#ded5bd] bg-[#fcfaf2]/95 p-6 shadow-2xs">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">📁</span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600">
                  Study Notes & Files
                </span>
                <span className="text-[10px] px-2 py-0.2 rounded-full font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                  {liveFiles.length} {liveFiles.length === 1 ? 'file' : 'files'}
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900">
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
            className="text-xs font-semibold text-slate-600 hover:text-brand-600 transition-colors flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200/80 bg-white hover:bg-slate-50 shadow-2xs"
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
                  className="flex items-center justify-between p-3 sm:p-3.5 rounded-xl border border-slate-200/80 hover:border-brand-300 hover:bg-brand-50/20 transition-all gap-2 sm:gap-3"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <span className="text-xl flex-shrink-0">{meta.icon}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <p className="text-xs sm:text-sm font-semibold text-slate-800 truncate">
                          {file.name}
                        </p>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium border ${meta.color}`}>
                          {meta.badge}
                        </span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 font-mono">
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
                      className="inline-flex items-center justify-center px-2 sm:px-2.5 py-1 sm:py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 active:scale-95 transition-all text-center cursor-pointer"
                    >
                      GitHub ↗
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-5 text-center">
            <p className="text-2xl mb-1.5">🗂️</p>
            <p className="text-xs font-semibold text-slate-700 mb-1">
              No notes uploaded for this topic yet
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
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
