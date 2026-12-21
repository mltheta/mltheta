'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { matchesAllTokens, SEARCH_NAVIGATE_EVENT } from '@/lib/searchIndex';

const INLINE_HIGHLIGHT_CLASSES = [
  'bg-amber-300/75',
  'dark:bg-amber-400/30',
  'ring-2',
  'ring-amber-400/80',
  'dark:ring-amber-400/60',
  'rounded',
  'px-1',
  '-mx-1',
  'transition-all',
  'duration-700',
];

const BLOCK_HIGHLIGHT_CLASSES = [
  'bg-amber-200/65',
  'dark:bg-amber-400/15',
  'ring-2',
  'ring-amber-400/70',
  'dark:ring-amber-400/50',
  'rounded-lg',
  'transition-all',
  'duration-700',
];

const HEADING_TAGS = new Set(['H2', 'H3', 'H4']);
const INLINE_CONCEPT_TAGS = new Set(['STRONG', 'B']);
const BLOCK_CONCEPT_TAGS = new Set(['TD', 'TH', 'LI', 'P', 'BLOCKQUOTE']);
const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'SVG', 'NOSCRIPT', 'PRE']);

/**
 * Extracts visible text from a DOM subtree while skipping KaTeX's hidden MathML
 * duplicate so inline math like $k$ or $L_2$ reads cleanly as "k" or "L2".
 */
function getVisibleText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? '';
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }
  const el = node as HTMLElement;
  if (SKIP_TAGS.has(el.tagName) || el.classList.contains('katex-mathml')) {
    return '';
  }
  let out = '';
  for (let i = 0; i < el.childNodes.length; i += 1) {
    out += getVisibleText(el.childNodes[i]);
  }
  return out;
}

function getNormalizedVisibleText(el: HTMLElement): string {
  return getVisibleText(el).replace(/\s+/g, ' ').trim();
}

function tokenizeQuery(term: string): string[] {
  const alnum = term
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);
  if (alnum.length > 0) return alnum;
  return term.toLowerCase().split(/\s+/).filter(Boolean);
}

/**
 * Collects elements belonging to the section anchored by `anchorEl`.
 */
function collectSectionScope(container: HTMLElement, anchorEl: HTMLElement): HTMLElement[] {
  if (anchorEl.tagName === 'SECTION') {
    return [anchorEl, ...Array.from(anchorEl.querySelectorAll<HTMLElement>('*'))];
  }

  if (HEADING_TAGS.has(anchorEl.tagName)) {
    const level = Number(anchorEl.tagName[1]);
    const all = Array.from(container.querySelectorAll<HTMLElement>('*'));
    const startIdx = all.indexOf(anchorEl);
    if (startIdx === -1) return [anchorEl];

    const parentSection = anchorEl.closest('section');
    const scoped: HTMLElement[] = [anchorEl];
    for (let i = startIdx + 1; i < all.length; i += 1) {
      const el = all[i];
      if (parentSection && !parentSection.contains(el)) break;
      if (HEADING_TAGS.has(el.tagName) && Number(el.tagName[1]) <= level) break;
      scoped.push(el);
    }
    return scoped;
  }

  return [anchorEl];
}

function isFormulaLabelDiv(el: HTMLElement): boolean {
  if (el.tagName !== 'DIV') return false;
  if (el.children.length > 0) return false;
  const text = (el.textContent ?? '').trim();
  return text.length >= 3 && text.length <= 140;
}

function findBestMatchInScope(scope: HTMLElement[], rawTerm: string): HTMLElement | null {
  const normTerm = rawTerm.toLowerCase().replace(/\s+/g, ' ').trim();
  if (!normTerm) return null;
  const tokens = tokenizeQuery(normTerm);

  const priority1: { el: HTMLElement; text: string; lower: string }[] = [];
  const priority2: { el: HTMLElement; text: string; lower: string }[] = [];

  for (const el of scope) {
    if (SKIP_TAGS.has(el.tagName) || el.closest('pre, svg, .katex-mathml')) continue;

    if (
      HEADING_TAGS.has(el.tagName) ||
      INLINE_CONCEPT_TAGS.has(el.tagName) ||
      isFormulaLabelDiv(el)
    ) {
      const text = getNormalizedVisibleText(el);
      if (text) priority1.push({ el, text, lower: text.toLowerCase() });
    } else if (BLOCK_CONCEPT_TAGS.has(el.tagName)) {
      const text = getNormalizedVisibleText(el);
      if (text) priority2.push({ el, text, lower: text.toLowerCase() });
    }
  }

  // Tier 1: exact phrase match on headings / bold concepts / formula labels
  const p1Exact = priority1.find((c) => c.lower.includes(normTerm));
  if (p1Exact) return p1Exact.el;

  // Tier 2: all-tokens match on headings / bold concepts / formula labels
  const p1Tokens = priority1.find((c) => matchesAllTokens(c.text, tokens));
  if (p1Tokens) return p1Tokens.el;

  // Tier 3: exact phrase match on deepest matching block element (td/th/li/p)
  const p2ExactMatches = priority2.filter((c) => c.lower.includes(normTerm));
  if (p2ExactMatches.length > 0) {
    const deepest = p2ExactMatches.find(
      (c) => !p2ExactMatches.some((other) => other.el !== c.el && c.el.contains(other.el)),
    );
    return (deepest ?? p2ExactMatches[0]).el;
  }

  // Tier 4: all-tokens match on deepest matching block element
  const p2TokenMatches = priority2.filter((c) => matchesAllTokens(c.text, tokens));
  if (p2TokenMatches.length > 0) {
    const deepest = p2TokenMatches.find(
      (c) => !p2TokenMatches.some((other) => other.el !== c.el && c.el.contains(other.el)),
    );
    return (deepest ?? p2TokenMatches[0]).el;
  }

  return null;
}

function applyTemporaryHighlight(el: HTMLElement): () => void {
  const isInline = INLINE_CONCEPT_TAGS.has(el.tagName);
  const classes = isInline ? INLINE_HIGHLIGHT_CLASSES : BLOCK_HIGHLIGHT_CLASSES;
  const activeClasses = classes.slice(0, -2); // everything except transition-all duration-700
  const transitionClasses = classes.slice(-2);

  el.classList.add(...classes);

  const fadeTimer = window.setTimeout(() => {
    el.classList.remove(...activeClasses);
  }, 2600);

  const cleanupTimer = window.setTimeout(() => {
    el.classList.remove(...transitionClasses);
  }, 3400);

  return () => {
    window.clearTimeout(fadeTimer);
    window.clearTimeout(cleanupTimer);
    el.classList.remove(...classes);
  };
}

function scrollToTarget(target: HTMLElement): void {
  const isHeadingOrSection = HEADING_TAGS.has(target.tagName) || target.tagName === 'SECTION';
  target.scrollIntoView({
    behavior: 'smooth',
    block: isHeadingOrSection ? 'start' : 'center',
  });
}

export function LessonSearchNavigator() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const findParam = searchParams.get('find')?.trim() ?? '';

  useEffect(() => {
    let cleanupHighlight: (() => void) | null = null;
    let rafId = 0;
    let imageCleanup: (() => void) | null = null;

    const runNavigation = (overrideFind?: string, overrideHash?: string) => {
      cleanupHighlight?.();
      cleanupHighlight = null;
      imageCleanup?.();
      imageCleanup = null;
      if (rafId) window.cancelAnimationFrame(rafId);

      const findTerm = (overrideFind ?? findParam).trim();
      const rawHash =
        overrideHash !== undefined
          ? overrideHash
          : typeof window !== 'undefined'
            ? window.location.hash.replace(/^#/, '')
            : '';
      let hashId = rawHash;
      try {
        hashId = decodeURIComponent(rawHash);
      } catch {
        // Keep raw hash if malformed
      }

      if (!findTerm && !hashId) return;

      rafId = window.requestAnimationFrame(() => {
        const container = document.querySelector<HTMLElement>('[data-lesson-content="true"]');
        if (!container) return;

        const rawAnchor = hashId ? document.getElementById(hashId) : null;
        const anchorEl = rawAnchor && container.contains(rawAnchor) ? rawAnchor : null;

        let target: HTMLElement | null = null;

        if (findTerm) {
          if (anchorEl) {
            const sectionScope = collectSectionScope(container, anchorEl);
            target = findBestMatchInScope(sectionScope, findTerm);
          }
          if (!target) {
            const fullScope = Array.from(container.querySelectorAll<HTMLElement>('*'));
            target = findBestMatchInScope(fullScope, findTerm);
          }
        }

        if (!target && anchorEl) {
          target = anchorEl;
        }

        if (!target) return;

        scrollToTarget(target);
        cleanupHighlight = applyTemporaryHighlight(target);

        // If images above the target finish loading shortly after navigation, re-align
        // unless the user has already started scrolling manually.
        const pendingImgs = Array.from(container.querySelectorAll<HTMLImageElement>('img')).filter(
          (img) => !img.complete,
        );
        if (pendingImgs.length > 0) {
          let userInteracted = false;
          const settledTarget = target;
          const onUserInteract = () => {
            userInteracted = true;
          };
          const onImgLoad = () => {
            if (!userInteracted) {
              scrollToTarget(settledTarget);
            }
          };

          window.addEventListener('wheel', onUserInteract, { passive: true, once: true });
          window.addEventListener('touchstart', onUserInteract, { passive: true, once: true });
          pendingImgs.forEach((img) => img.addEventListener('load', onImgLoad, { once: true }));

          const stopTimer = window.setTimeout(() => {
            userInteracted = true;
            window.removeEventListener('wheel', onUserInteract);
            window.removeEventListener('touchstart', onUserInteract);
            pendingImgs.forEach((img) => img.removeEventListener('load', onImgLoad));
          }, 1600);

          imageCleanup = () => {
            window.clearTimeout(stopTimer);
            window.removeEventListener('wheel', onUserInteract);
            window.removeEventListener('touchstart', onUserInteract);
            pendingImgs.forEach((img) => img.removeEventListener('load', onImgLoad));
          };
        }
      });
    };

    runNavigation();

    const onHashChange = () => {
      const currentFind = new URLSearchParams(window.location.search).get('find')?.trim() ?? '';
      runNavigation(currentFind, window.location.hash.replace(/^#/, ''));
    };

    const onSearchNavigate = (event: Event) => {
      const detail = (event as CustomEvent<{ href?: string }>).detail;
      if (!detail?.href) return;
      try {
        const url = new URL(detail.href, window.location.origin);
        if (url.pathname === pathname) {
          const nextFind = url.searchParams.get('find')?.trim() ?? '';
          const nextHash = url.hash.replace(/^#/, '');
          runNavigation(nextFind, nextHash);
        }
      } catch {
        // Ignore malformed URLs
      }
    };

    window.addEventListener('hashchange', onHashChange);
    window.addEventListener(SEARCH_NAVIGATE_EVENT, onSearchNavigate);

    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener(SEARCH_NAVIGATE_EVENT, onSearchNavigate);
      if (rafId) window.cancelAnimationFrame(rafId);
      cleanupHighlight?.();
      imageCleanup?.();
    };
  }, [pathname, findParam]);

  return null;
}
