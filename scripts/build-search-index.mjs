#!/usr/bin/env node

/**
 * Parses all src/content/**\/*.mdx lessons and builds a lightweight static
 * search index at src/data/searchIndex.json for client-side curriculum search.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const contentDir = path.join(rootDir, 'src', 'content');
const registryPath = path.join(rootDir, 'src', 'lib', 'contentRegistry.ts');
const outPath = path.join(rootDir, 'src', 'data', 'searchIndex.json');

function getRegisteredLessonKeys() {
  if (!fs.existsSync(registryPath)) return null;
  const src = fs.readFileSync(registryPath, 'utf8');
  const keys = new Set();
  for (const m of src.matchAll(/['"]([^'"]+\/[^'"]+\/[^'"]+)['"]\s*:\s*\(\)\s*=>/g)) {
    keys.add(m[1]);
  }
  return keys;
}

export function slugifyHeading(text) {
  return text
    .toLowerCase()
    .replace(/['"`‘’“”]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function cleanMathTex(inner) {
  return inner
    .replace(/\\times/g, '×')
    .replace(/\\to/g, '→')
    .replace(/\\(?:mathbf|boldsymbol|mathrm|text|mathcal|hat|bar|tilde|vec)\{([^}]*)\}/g, '$1')
    .replace(/\\[a-zA-Z]+/g, '')
    .replace(/\\([%$&#_{}|])/g, '$1')
    .replace(/[{}^_]/g, '');
}

function decodeHtmlEntities(raw) {
  return raw
    .replace(/&times;/g, '×')
    .replace(/&amp;/g, '&')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function cleanInlineText(raw) {
  return decodeHtmlEntities(raw)
    .replace(/\$([^$]+)\$/g, (_, inner) => cleanMathTex(inner))
    .replace(/\\texorpdfstring\{[^}]*\}\{([^}]*)\}/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenVariants(token) {
  const variants = [token];
  if (token.length >= 5 && token.endsWith('ies')) {
    variants.push(token.slice(0, -3) + 'y');
  } else if (
    token.length >= 5 &&
    (token.endsWith('ses') || token.endsWith('xes') || token.endsWith('ches') || token.endsWith('shes'))
  ) {
    variants.push(token.slice(0, -2));
  } else if (
    token.length >= 5 &&
    token.endsWith('s') &&
    !token.endsWith('ss') &&
    !token.endsWith('is') &&
    !token.endsWith('us')
  ) {
    variants.push(token.slice(0, -1));
  }
  return variants;
}

function matchesText(haystack, term) {
  const lower = haystack.toLowerCase();
  const norm = term.toLowerCase().trim();
  if (!norm) return false;
  if (lower.includes(norm)) return true;
  const tokens = norm.split(/\s+/).filter(Boolean);
  return tokens.length > 0 && tokens.every((t) => tokenVariants(t).some((v) => lower.includes(v)));
}

function extractMetadata(src) {
  const titleMatch = src.match(/title\s*:\s*['"`]([^'"`]+)['"`]/);
  const descMatch = src.match(/description\s*:\s*\n?\s*['"`]([^'"`]+)['"`]/);
  // Optional keywords array: keywords: ['term 1', 'term 2']
  const kwMatch = src.match(/keywords\s*:\s*\[([^\]]+)\]/);
  const metaKeywords = [];
  if (kwMatch) {
    for (const m of kwMatch[1].matchAll(/['"`]([^'"`]+)['"`]/g)) {
      const kw = m[1].trim();
      if (kw.length >= 2) metaKeywords.push(kw);
    }
  }
  return {
    title: titleMatch ? titleMatch[1].trim() : '',
    description: descMatch ? descMatch[1].trim() : '',
    metaKeywords,
  };
}

function extractFromMdx(src) {
  const { title, description, metaKeywords } = extractMetadata(src);
  const lines = src.split('\n');

  const headings = [];
  const seenHeadingIds = new Set();
  const bodyKeywordMap = new Map();
  const sectionBodies = new Map();

  let inFence = false;
  let currentHeadingId;

  function addBodyKeyword(term, anchor) {
    const key = term.toLowerCase();
    const existing = bodyKeywordMap.get(key);
    if (!existing) {
      bodyKeywordMap.set(key, anchor ? { text: term, anchor } : { text: term });
    } else if (!existing.anchor && anchor) {
      existing.anchor = anchor;
    }
  }

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    // <Section id="..." label="..."> updates the current section anchor
    const sectionMatch = line.match(/<Section\b([^>]*)>/);
    if (sectionMatch) {
      const attrs = sectionMatch[1];
      const explicitIdMatch = attrs.match(/\bid=(?:"([^"]+)"|'([^']+)')/);
      const explicitId = explicitIdMatch?.[1] ?? explicitIdMatch?.[2];
      const labelMatch = attrs.match(/\blabel=(?:"([^"]+)"|'([^']+)')/);
      const labelAttr = labelMatch?.[1] ?? labelMatch?.[2];
      if (explicitId) {
        currentHeadingId = explicitId;
      } else if (labelAttr) {
        const sSlug = slugifyHeading(cleanInlineText(labelAttr));
        if (sSlug) currentHeadingId = `section-${sSlug}`;
      }
      continue;
    }

    // Headings: ##, ###, ####
    const hMatch = line.match(/^(#{2,4})\s+(.+)$/);
    if (hMatch) {
      const text = cleanInlineText(hMatch[2]);
      if (text && text.length > 1) {
        const id = slugifyHeading(text);
        if (id && !seenHeadingIds.has(id)) {
          seenHeadingIds.add(id);
          headings.push({ text, id });
        }
        if (id) currentHeadingId = id;
      }
      continue;
    }

    const sectionKey = currentHeadingId ?? '';
    const cleanedLine = cleanInlineText(line);
    if (cleanedLine) {
      if (!sectionBodies.has(sectionKey)) sectionBodies.set(sectionKey, []);
      sectionBodies.get(sectionKey).push(cleanedLine);
    }

    // Bold concepts (**Term**) — skip quiz/table boilerplate noise
    const boldMatches = line.matchAll(/\*\*([^*]{2,65})\*\*/g);
    for (const m of boldMatches) {
      const term = cleanInlineText(m[1])
        .replace(/^[:.,;!?—–-]+/, '')
        .replace(/[:.,;!?]+$/, '')
        .trim();
      if (
        term.length >= 3 &&
        /[a-zA-Z0-9]/.test(term) &&
        !/^(step \d|example|note|tip|warning|answer|option)\b/i.test(term)
      ) {
        addBodyKeyword(term, currentHeadingId);
      }
    }

    // <Formula label="..."> and <Analogy title="...">
    for (const m of line.matchAll(/<(?:Formula|Analogy)\s+(?:label|title)=(?:"([^"]+)"|'([^']+)')/g)) {
      const label = cleanInlineText(m[1] ?? m[2] ?? '');
      if (label.length >= 3) addBodyKeyword(label, currentHeadingId);
    }

    // <SymbolTable> meanings
    for (const m of line.matchAll(/meaning\s*:\s*(?:"([^"]{3,80})"|'([^']{3,80})')/g)) {
      const meaning = cleanInlineText(m[1] ?? m[2] ?? '');
      if (meaning.length >= 3) addBodyKeyword(meaning, currentHeadingId);
    }
  }

  // Build joined section texts for resolving metadata.keywords anchors
  const sectionTextList = Array.from(sectionBodies.entries())
    .filter(([id]) => Boolean(id))
    .map(([id, parts]) => ({ id, text: parts.join(' ') }));

  function resolveAnchorForMetaKeyword(term) {
    const hExact = headings.find((h) => h.text.toLowerCase().includes(term.toLowerCase()));
    if (hExact) return hExact.id;
    const hTok = headings.find((h) => matchesText(h.text, term));
    if (hTok) return hTok.id;
    const sExact = sectionTextList.find((s) => s.text.toLowerCase().includes(term.toLowerCase()));
    if (sExact) return sExact.id;
    const sTok = sectionTextList.find((s) => matchesText(s.text, term));
    if (sTok) return sTok.id;
    return undefined;
  }

  // Merge metadata.keywords first (preserving curated terms with resolved anchors), then body keywords
  const headingLower = new Set(headings.map((h) => h.text.toLowerCase()));
  const merged = new Map();

  for (const kw of metaKeywords) {
    const key = kw.toLowerCase();
    if (headingLower.has(key)) continue;
    const existingBody = bodyKeywordMap.get(key);
    const anchor = existingBody?.anchor ?? resolveAnchorForMetaKeyword(kw);
    merged.set(key, anchor ? { text: kw, anchor } : { text: kw });
  }

  for (const [key, item] of bodyKeywordMap.entries()) {
    if (headingLower.has(key) || merged.has(key)) continue;
    merged.set(key, item);
  }

  const keywords = Array.from(merged.values()).slice(0, 120);

  return { title, description, headings, keywords };
}

function walkMdx(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkMdx(full, results);
    } else if (entry.isFile() && entry.name.endsWith('.mdx')) {
      results.push(full);
    }
  }
  return results;
}

const files = walkMdx(contentDir).sort();
const registeredKeys = getRegisteredLessonKeys();
const index = {};

for (const file of files) {
  const relKey = path.relative(contentDir, file).split(path.sep).join('/').replace(/\.mdx$/, '');
  if (registeredKeys && !registeredKeys.has(relKey)) {
    console.warn(`⚠️ Skipping unregistered MDX lesson (missing from src/lib/contentRegistry.ts): ${relKey}`);
    continue;
  }
  const slug = path.basename(file, '.mdx');
  const src = fs.readFileSync(file, 'utf8');
  index[slug] = extractFromMdx(src);
}

fs.writeFileSync(outPath, JSON.stringify(index, null, 2) + '\n', 'utf8');
console.log(`✅ Built search index & live lesson registry: ${Object.keys(index).length} lessons -> src/data/searchIndex.json`);
