import rawIndex from '@/data/searchIndex.json';

interface SearchHeading {
  text: string;
  id: string;
}

interface SearchEntry {
  title: string;
  description: string;
  headings: SearchHeading[];
  keywords: string[];
}

export interface InnerSearchMatch {
  type: 'section' | 'keyword' | 'summary';
  label: string;
  anchor?: string;
}

export interface TopicSearchResult {
  matched: boolean;
  innerMatch: InnerSearchMatch | null;
}

const searchIndex = rawIndex as Record<string, SearchEntry>;

function matchesAllTokens(haystack: string, tokens: string[]): boolean {
  const lower = haystack.toLowerCase();
  return tokens.every((t) => lower.includes(t));
}

/**
 * Checks whether a query matches inside a lesson's headings, keywords, or summary.
 */
export function getInnerSearchMatch(
  subSlug: string,
  normalizedQuery: string,
): InnerSearchMatch | null {
  if (!normalizedQuery) return null;
  const entry = searchIndex[subSlug];
  if (!entry) return null;

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);

  // 1. Exact phrase match in headings, then multi-token match in headings
  const headingHit =
    entry.headings.find((h) => h.text.toLowerCase().includes(normalizedQuery)) ??
    entry.headings.find((h) => matchesAllTokens(h.text, tokens));
  if (headingHit) {
    return {
      type: 'section',
      label: headingHit.text,
      anchor: headingHit.id,
    };
  }

  // 2. Exact phrase or multi-token match in keywords
  const keywordHit =
    entry.keywords.find((k) => k.toLowerCase().includes(normalizedQuery)) ??
    entry.keywords.find((k) => matchesAllTokens(k, tokens));
  if (keywordHit) {
    return {
      type: 'keyword',
      label: keywordHit,
    };
  }

  // 3. Description match
  if (matchesAllTokens(entry.description, tokens)) {
    return {
      type: 'summary',
      label: entry.description,
    };
  }

  return null;
}

/**
 * Matches a search query against TOC metadata AND inner lesson headings/keywords.
 */
export function matchesTopicSearch(
  partTitle: string,
  chapterTitle: string,
  subTitle: string,
  subSlug: string,
  normalizedQuery: string,
): TopicSearchResult {
  if (!normalizedQuery) {
    return { matched: true, innerMatch: null };
  }

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const tocText = `${partTitle} ${chapterTitle} ${subTitle}`;
  const tocMatch =
    tocText.toLowerCase().includes(normalizedQuery) ||
    matchesAllTokens(tocText, tokens);

  const innerMatch = getInnerSearchMatch(subSlug, normalizedQuery);

  return {
    matched: tocMatch || innerMatch !== null,
    innerMatch,
  };
}
