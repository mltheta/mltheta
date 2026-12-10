'use client';

import { Network } from '@capacitor/network';
import { Capacitor } from '@capacitor/core';
import { getTopicLocation } from './toc';

export interface DownloadableFile {
  name: string;
  href: string;
  githubUrl?: string;
  topicSlug?: string;
  size?: string;
}

/**
 * Maps common file extensions to standard MIME types.
 */
function getMimeType(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'pdf':
      return 'application/pdf';
    case 'md':
    case 'markdown':
      return 'text/markdown';
    case 'tex':
      return 'application/x-tex';
    case 'ipynb':
      return 'application/x-ipynb+json';
    case 'py':
      return 'text/x-python';
    case 'sh':
      return 'application/x-sh';
    case 'sql':
      return 'application/sql';
    case 'csv':
      return 'text/csv';
    case 'json':
      return 'application/json';
    case 'txt':
      return 'text/plain';
    case 'png':
      return 'image/png';
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'svg':
      return 'image/svg+xml';
    case 'zip':
      return 'application/zip';
    default:
      return 'application/octet-stream';
  }
}

/**
 * Checks whether the device currently has active network connectivity.
 */
export async function isDeviceOnline(): Promise<boolean> {
  if (typeof window === 'undefined') return true;

  // In native Capacitor on Android/iOS, use @capacitor/network directly.
  // navigator.onLine is unreliable in WebViews serving from local assets.
  if (Capacitor.isNativePlatform()) {
    try {
      const status = await Network.getStatus();
      return Boolean(status.connected);
    } catch {
      return true; // Fail-open so downloads are never blocked by status failure
    }
  }

  // Web fallback:
  if (typeof navigator !== 'undefined') {
    return navigator.onLine;
  }
  return true;
}

/**
 * Computes the canonical online download URL from mltheta/resources repository.
 */
export function getOnlineDownloadUrl(topicSlug: string, filename: string): string {
  const encFile = encodeURIComponent(filename);
  const loc = getTopicLocation(topicSlug);
  if (loc) {
    return `https://raw.githubusercontent.com/mltheta/resources/main/${loc.partSlug}/${loc.chapterSlug}/${topicSlug}/${encFile}`;
  }
  return `https://raw.githubusercontent.com/mltheta/resources/main/${topicSlug}/${encFile}`;
}

/**
 * Handles downloading a study resource with native Android DownloadManager support.
 * - In offline mode: invokes `onOffline()` and returns false.
 * - In native Android app: delegates to Android's system DownloadManager with system notifications.
 * - On web: triggers on-demand browser download.
 */
export async function downloadStudyResource(
  file: DownloadableFile,
  topicSlug: string,
  onOffline: () => void
): Promise<boolean> {
  const online = await isDeviceOnline();
  if (!online) {
    onOffline();
    return false;
  }

  const isNative = Capacitor.isNativePlatform();
  const remoteDownloadUrl = getOnlineDownloadUrl(topicSlug, file.name);

  // In native Android/iOS app:
  if (isNative) {
    // 1. Android Native Downloader via system DownloadManager
    if (typeof window !== 'undefined' && (window as unknown as { AndroidDownloader?: { downloadFile: (url: string, filename: string, mime: string) => void } }).AndroidDownloader?.downloadFile) {
      try {
        const mime = getMimeType(file.name);
        (window as unknown as { AndroidDownloader: { downloadFile: (url: string, filename: string, mime: string) => void } }).AndroidDownloader.downloadFile(remoteDownloadUrl, file.name, mime);
        return true;
      } catch (err) {
        console.warn('[ResourceDownload] AndroidDownloader invocation error, falling back:', err);
      }
    }

    // 2. Fallback: Open in external system browser so browser handles the download
    try {
      if (typeof window !== 'undefined') {
        window.open(remoteDownloadUrl, '_system');
      }
      return true;
    } catch (err) {
      console.warn('[ResourceDownload] Fallback window.open failed:', err);
      return false;
    }
  }

  // Web platform: raw.githubusercontent.com is cross-origin, so browsers ignore the
  // `download` attribute and serve text files (.md, .ipynb, .py, .sh, .sql …) as
  // text/plain, which opens them in a tab instead of downloading. Fetch the file
  // as a blob (GitHub sends CORS `*`) and save it via a same-origin object URL.
  if (typeof window !== 'undefined') {
    const targetUrl = file.href || remoteDownloadUrl;

    try {
      const res = await fetch(targetUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.arrayBuffer();
      const blob = new Blob([data], { type: getMimeType(file.name) });
      const objectUrl = URL.createObjectURL(blob);
      triggerAnchorDownload(objectUrl, file.name);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
      return true;
    } catch (err) {
      console.warn('[ResourceDownload] Blob download failed, opening URL directly:', err);
      triggerAnchorDownload(targetUrl, file.name, true);
      return true;
    }
  }

  return false;
}

function triggerAnchorDownload(url: string, filename: string, newTab = false): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  if (newTab) {
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
  }
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}
