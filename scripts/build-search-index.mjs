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
    .replace(/['"`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function cleanInlineText(raw) {
  return raw
    .replace(/\$([^$]+)\$/g, (_, inner) =>
      inner
        .replace(/\\times/g, '×')
        .replace(/\\to/g, '→')
        .replace(/\\(?:mathbf|boldsymbol|mathrm|text|mathcal|hat|bar|tilde|vec)\{([^}]*)\}/g, '$1')
        .replace(/\\[a-zA-Z]+/g, '')
        .replace(/[{}^_]/g, '')
    )
    .replace(/\\texorpdfstring\{[^}]*\}\{([^}]*)\}/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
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
  // Pre-seed from optional metadata.keywords array
  const keywordSet = new Set(metaKeywords);

  let inFence = false;
  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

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
      }
      continue;
    }

    // Bold concepts (**Term**) — skip quiz/table boilerplate noise
    const boldMatches = line.matchAll(/\*\*([^*]{2,55})\*\*/g);
    for (const m of boldMatches) {
      const term = cleanInlineText(m[1]).replace(/[:.,;!?]+$/, '').trim();
      if (
        term.length >= 3 &&
        !/^(step \d|example|note|tip|warning|answer|option)/i.test(term)
      ) {
        keywordSet.add(term);
      }
    }
  }

  // <Formula label="..."> and <Analogy title="...">
  for (const m of src.matchAll(/<(?:Formula|Analogy)\s+(?:label|title)=['"]([^'"]+)['"]/g)) {
    const label = cleanInlineText(m[1]);
    if (label.length >= 3) keywordSet.add(label);
  }

  // <SymbolTable> meanings
  for (const m of src.matchAll(/meaning\s*:\s*['"]([^'"]{3,80})['"]/g)) {
    const meaning = cleanInlineText(m[1]);
    if (meaning.length >= 3) keywordSet.add(meaning);
  }

  // Remove exact duplicates of heading texts from keywords
  const headingLower = new Set(headings.map((h) => h.text.toLowerCase()));
  const keywords = Array.from(keywordSet)
    .filter((k) => !headingLower.has(k.toLowerCase()))
    .slice(0, 40);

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
