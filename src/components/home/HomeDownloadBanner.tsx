'use client';

import Link from 'next/link';
import { Download, Smartphone } from 'lucide-react';
import { useIsNative } from '@/lib/useNative';
import { CURRENT_APP_VERSION } from '@/lib/appUpdater';

export function HomeDownloadBanner() {
  const isNative = useIsNative();

  // Do not show download banner inside the downloaded native app
  if (isNative) {
    return null;
  }

  return (
    <div className="mb-12 p-4 sm:p-5 rounded-2xl border border-[#ded5bd] bg-[#fcfaf2] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs">
      <div className="flex items-start sm:items-center gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-600 flex-shrink-0">
          <Smartphone className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-stone-900 text-sm sm:text-base">
              MLTheta for Android — 100% Offline
            </h3>
            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-brand-50 text-brand-700 border border-brand-200">
              v{CURRENT_APP_VERSION}
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-0.5">
            Read lessons, interact with live figures, and take quizzes without internet.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0 w-full sm:w-auto">
        <a
          href="https://github.com/mltheta/mltheta-mobile/releases/latest/download/app-release.apk"
          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-stone-900 text-white text-xs font-semibold rounded-xl hover:bg-stone-800 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download APK (10.7 MB)</span>
        </a>
        <Link
          href="/about"
          className="px-3 py-2 bg-[#f8f4e6] text-stone-700 text-xs font-semibold rounded-xl border border-[#ded5bd] hover:bg-[#f0ead6] transition-colors text-center"
        >
          Details
        </Link>
      </div>
    </div>
  );
}
