#!/usr/bin/env node

/**
 * Scans the local ../resources repository (or fetches from GitHub if not present locally)
 * and updates src/data/resourcesManifest.json automatically.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const resourcesRepo = path.resolve(rootDir, '..', 'resources');
const manifestPath = path.join(rootDir, 'src', 'data', 'resourcesManifest.json');

function formatSize(fsize) {
  if (fsize >= 1024 * 1024) return `${(fsize / (1024 * 1024)).toFixed(1)} MB`;
  if (fsize >= 1024) return `${(fsize / 1024).toFixed(1)} KB`;
  return `${fsize} B`;
}

function syncFromLocalRepo() {
  const manifest = {};

  function scanDir(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        scanDir(fullPath);
      }
    }

    const rel = path.relative(resourcesRepo, dir);
    const parts = rel.split(path.sep);

    if (parts.length === 3) {
      const [part, chapter, sub] = parts;
      const files = fs
        .readdirSync(dir)
        .filter((f) => !f.startsWith('.') && f.toLowerCase() !== 'readme.md');

      if (files.length > 0) {
        const fileEntries = files.sort().map((fname) => {
          const stat = fs.statSync(path.join(dir, fname));
          const ext = path.extname(fname).toLowerCase().replace('.', '') || 'file';
          return {
            name: fname,
            size: formatSize(stat.size),
            extension: ext,
          };
        });

        manifest[sub] = { part, chapter, sub, files: fileEntries };
      }
    }
  }

  scanDir(resourcesRepo);
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(`✅ Synced resources manifest from local repo: ${Object.keys(manifest).length} topics cataloged.`);
}

async function syncFromGitHub() {
  try {
    const res = await fetch(
      'https://api.github.com/repos/mltheta/resources/git/trees/main?recursive=1',
      { headers: { Accept: 'application/vnd.github.v3+json', 'User-Agent': 'mltheta-sync' } }
    );
    if (!res.ok) {
      console.warn(`⚠️  GitHub API returned ${res.status}; keeping existing resourcesManifest.json.`);
      return;
    }

    const data = await res.json();
    if (!Array.isArray(data.tree)) {
      console.warn('⚠️  Unexpected GitHub tree response; keeping existing resourcesManifest.json.');
      return;
    }

    const manifest = {};
    for (const entry of data.tree) {
      if (entry.type !== 'blob') continue;
      const parts = entry.path.split('/');
      if (parts.length !== 4) continue;
      const [part, chapter, sub, fname] = parts;
      if (fname.startsWith('.') || fname.toLowerCase() === 'readme.md') continue;

      if (!manifest[sub]) {
        manifest[sub] = { part, chapter, sub, files: [] };
      }
      const ext = path.extname(fname).toLowerCase().replace('.', '') || 'file';
      manifest[sub].files.push({
        name: fname,
        size: formatSize(entry.size ?? 0),
        extension: ext,
      });
    }

    for (const sub of Object.keys(manifest)) {
      manifest[sub].files.sort((a, b) => a.name.localeCompare(b.name));
    }

    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    console.log(`✅ Synced resources manifest from GitHub: ${Object.keys(manifest).length} topics cataloged.`);
  } catch (err) {
    console.warn(`⚠️  Could not reach GitHub (${err.message}); keeping existing resourcesManifest.json.`);
  }
}

if (fs.existsSync(resourcesRepo)) {
  syncFromLocalRepo();
} else {
  await syncFromGitHub();
}
