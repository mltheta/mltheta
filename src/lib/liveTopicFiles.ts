'use client';

import type { TopicFile } from './topicFiles';
import { getTopicLocation } from './toc';

const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const TOPIC_CACHE_PREFIX = 'mltheta_live_topic_files_v1:';
const TREE_CACHE_KEY = 'mltheta_live_resources_tree_v1';

interface CachedValue<T> {
  timestamp: number;
  data: T;
}

const memoryTopicCache = new Map<string, CachedValue<TopicFile[]>>();
let memoryTreeCache: CachedValue<Record<string, TopicFile[]>> | null = null;

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

function readSessionCache<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedValue<T>;
    if (Date.now() - parsed.timestamp > CACHE_TTL_MS) {
      window.sessionStorage.removeItem(key);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeSessionCache<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: CachedValue<T> = { timestamp: Date.now(), data };
    window.sessionStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function buildTopicFile(relPath: string, name: string, sizeBytes: number): TopicFile {
  const encFile = encodeURIComponent(name);
  const dotIdx = name.lastIndexOf('.');
  const extension = dotIdx > 0 ? name.slice(dotIdx + 1).toLowerCase() : 'file';

  return {
    name,
    size: formatFileSize(sizeBytes),
    extension,
    href: `https://raw.githubusercontent.com/mltheta/resources/main/${relPath}/${encFile}`,
    githubUrl: `https://github.com/mltheta/resources/blob/main/${relPath}/${encFile}`,
    updatedAt: 'Latest',
  };
}

interface GitHubContentItem {
  name: string;
  size: number;
  type: string;
}

/**
 * Fetches live file listings for a single topic directory from mltheta/resources on GitHub.
 * Returns null if offline, rate-limited, or request fails (so caller keeps static fallback).
 */
export async function fetchLiveTopicFiles(topicSlug: string): Promise<TopicFile[] | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  const memHit = memoryTopicCache.get(topicSlug);
  if (memHit && Date.now() - memHit.timestamp <= CACHE_TTL_MS) {
    return memHit.data;
  }

  const sessionHit = readSessionCache<TopicFile[]>(`${TOPIC_CACHE_PREFIX}${topicSlug}`);
  if (sessionHit) {
    memoryTopicCache.set(topicSlug, { timestamp: Date.now(), data: sessionHit });
    return sessionHit;
  }

  const loc = getTopicLocation(topicSlug);
  if (!loc) return null;

  const relPath = `${loc.partSlug}/${loc.chapterSlug}/${topicSlug}`;
  const apiUrl = `https://api.github.com/repos/mltheta/resources/contents/${relPath}?ref=main`;

  try {
    const res = await fetch(apiUrl, {
      headers: { Accept: 'application/vnd.github.v3+json' },
    });

    if (res.status === 404) {
      const empty: TopicFile[] = [];
      memoryTopicCache.set(topicSlug, { timestamp: Date.now(), data: empty });
      writeSessionCache(`${TOPIC_CACHE_PREFIX}${topicSlug}`, empty);
      return empty;
    }

    if (!res.ok) return null;

    const items = (await res.json()) as GitHubContentItem[];
    if (!Array.isArray(items)) return null;

    const files = items
      .filter(
        (item) =>
          item.type === 'file' &&
          !item.name.startsWith('.') &&
          item.name.toLowerCase() !== 'readme.md'
      )
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((item) => buildTopicFile(relPath, item.name, item.size));

    memoryTopicCache.set(topicSlug, { timestamp: Date.now(), data: files });
    writeSessionCache(`${TOPIC_CACHE_PREFIX}${topicSlug}`, files);
    return files;
  } catch {
    return null;
  }
}

interface GitHubTreeItem {
  path: string;
  type: string;
  size?: number;
}

/**
 * Fetches the full mltheta/resources git tree from GitHub so the /resources
 * explorer reflects newly added files without needing a web redeploy.
 */
export async function fetchLiveResourceTree(): Promise<Record<string, TopicFile[]> | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }

  if (memoryTreeCache && Date.now() - memoryTreeCache.timestamp <= CACHE_TTL_MS) {
    return memoryTreeCache.data;
  }

  const sessionHit = readSessionCache<Record<string, TopicFile[]>>(TREE_CACHE_KEY);
  if (sessionHit) {
    memoryTreeCache = { timestamp: Date.now(), data: sessionHit };
    return sessionHit;
  }

  try {
    const res = await fetch(
      'https://api.github.com/repos/mltheta/resources/git/trees/main?recursive=1',
      { headers: { Accept: 'application/vnd.github.v3+json' } }
    );

    if (!res.ok) return null;

    const payload = (await res.json()) as { tree?: GitHubTreeItem[] };
    if (!Array.isArray(payload.tree)) return null;

    const byTopic: Record<string, TopicFile[]> = {};

    for (const entry of payload.tree) {
      if (entry.type !== 'blob') continue;
      const parts = entry.path.split('/');
      if (parts.length !== 4) continue;

      const [part, chapter, sub, fileName] = parts;
      if (fileName.startsWith('.') || fileName.toLowerCase() === 'readme.md') continue;

      const relPath = `${part}/${chapter}/${sub}`;
      if (!byTopic[sub]) byTopic[sub] = [];
      byTopic[sub].push(buildTopicFile(relPath, fileName, entry.size ?? 0));
    }

    for (const sub of Object.keys(byTopic)) {
      byTopic[sub].sort((a, b) => a.name.localeCompare(b.name));
    }

    memoryTreeCache = { timestamp: Date.now(), data: byTopic };
    writeSessionCache(TREE_CACHE_KEY, byTopic);
    return byTopic;
  } catch {
    return null;
  }
}
