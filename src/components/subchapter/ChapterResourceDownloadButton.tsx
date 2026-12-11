'use client';

import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { downloadStudyResource } from '@/lib/resourceDownload';
import { openExternalUrl } from '@/lib/externalLinks';
import { OfflineModal } from '@/components/common/OfflineModal';

interface ChapterResourceActionsProps {
  topicSlug: string;
  fileName: string;
  href: string;
  githubUrl: string;
}

/**
 * Client-side download and GitHub link actions for chapter resource listings,
 * ensuring cross-origin blob downloads and offline modal handling match TopicResourceFiles.
 */
export function ChapterResourceActions({
  topicSlug,
  fileName,
  href,
  githubUrl,
}: ChapterResourceActionsProps) {
  const [offlineOpen, setOfflineOpen] = useState(false);

  async function handleDownload(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault();
    await downloadStudyResource(
      { name: fileName, href, githubUrl },
      topicSlug,
      () => setOfflineOpen(true)
    );
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1 sm:gap-2 flex-shrink-0 ml-2">
        <a
          href={href}
          download={fileName}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleDownload}
          className="px-2.5 py-1 rounded bg-brand-600 text-white font-semibold hover:bg-brand-700 transition-colors text-[11px] text-center cursor-pointer"
        >
          Download
        </a>
        <a
          href={githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            if (Capacitor.isNativePlatform()) {
              e.preventDefault();
              openExternalUrl(githubUrl);
            }
          }}
          className="inline-flex items-center justify-center px-2 py-1 rounded border border-slate-200 dark:border-[#283044] text-slate-600 dark:text-[#c9d1e6] hover:bg-slate-50 dark:hover:bg-[#1d2436] transition-colors text-[11px] text-center"
        >
          GitHub ↗
        </a>
      </div>

      <OfflineModal
        isOpen={offlineOpen}
        onClose={() => setOfflineOpen(false)}
        fileName={fileName}
      />
    </>
  );
}
