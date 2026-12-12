# AGENTS.md

Guidance for AI coding agents (Claude Code, Cursor, Codex, etc.) working in this repository.
Keep changes minimal, verifiable, and aligned with existing project conventions.

## Project snapshot

- Name: `mltheta` (MLTheta), a free interactive ML textbook.
- Stack: Next.js 15 (App Router, static export), React 19, TypeScript (strict), Tailwind CSS, MDX + KaTeX, D3, Three.js.
- Package manager: npm (`package-lock.json` committed). Use `npm ci` for clean installs.
- No backend service, API server, or database lives in this repo. Downloadable resources (PDFs/notes/notebooks) live in the separate `mltheta/resources` repo, not here.
- Deploy target: static web bundle (`out/`) consumed by the web app and Capacitor Android builds (Android packaging lives in `mltheta/mltheta-mobile`).

## Repository layout

- `src/app/`: Next.js App Router routes and layouts (`learn/`, `plan/`, `simulate/`, `resources/`, `about/`, `contribute/`, `embed/`).
- `src/content/<part>/<chapter>/<topic>.mdx`: lesson content (one topic per file).
- `src/components/`: UI and feature components (`figures/`, `quiz/`, `subchapter/`, `layout/`, `common/`, `home/`, `plan/`, `simulate/`).
- `src/lib/`: shared logic and registries (`toc.ts`, `contentRegistry.ts`, `topicFiles.ts`, `searchIndex.ts`, planner/progress/storage helpers).
- `src/data/`: generated data (`searchIndex.json`, resources manifest).
- `src/i18n/`, `src/locales/`: i18n helpers and locale strings.
- `public/`: static assets and images (`public/images/<topic-slug>/` for lesson diagrams).
- `scripts/`: build/sync utilities (`build-search-index.mjs`, `sync-resources-manifest.mjs`, etc.).
- `.github/workflows/ci.yml`: CI runs lint and production build on Node 22.

## Commands (verified)

Run from repo root.

```bash
# install (CI/clean)
npm ci

# dev server (runs search-index predev)
npm run dev

# lint (ESLint via next lint; CI uses this)
npm run lint

# typecheck (no package script; use TypeScript directly)
npx tsc --noEmit

# production build (runs resource sync + search index prebuild, then next build)
npm run build

# regenerate derived data only
npm run sync:search
npm run sync:resources
```

Notes:
- There is no `npm test` script and no automated test suite in this repo today. For behavior changes, verify with `npx tsc --noEmit`, `npm run lint`, and `npm run build` (or the smallest relevant subset when iterating), and manually sanity-check affected pages when feasible.
- CI (`.github/workflows/ci.yml`) runs on Node 22 with `npm ci`, `npm run lint`, `npm run build`.
- `npm run build` / `npm run dev` invoke pre-scripts that regenerate `src/data/searchIndex.json` (and resources manifest on build). Do not hand-edit generated files.

## Core behavioral rules (Karpathy-inspired)

1. **Think before coding.** State assumptions, edge cases, and tradeoffs before editing. If requirements or expected behavior are ambiguous, ask or surface the ambiguity. Do not guess missing product decisions.
2. **Simplicity first.** Choose the smallest change that solves the task. Prefer plain, readable TypeScript/React over new abstractions, wrapper layers, or speculative generality. No `any` unless justified; keep types explicit at module boundaries.
3. **Surgical changes.** Touch only files and lines required for the task. Do not refactor, reformat, rename, or "clean up" unrelated code/comments. Preserve existing style and content structure.
4. **Goal-driven verification.** Define what "done" means, then verify it. Run the relevant command(s) above, confirm the affected route/content renders or builds, and report exact commands and real outcomes. If something cannot be verified locally, say so plainly.

## Project conventions

### TypeScript and app code
- Strict TypeScript (`tsconfig.json` has `"strict": true`); path alias `@/*` maps to `src/*`.
- Match existing patterns in neighboring files before adding a new component or utility.
- Use existing deps/utilities already in the repo; do not add dependencies without explicit approval.
- Keep components focused; prefer shared primitives in `src/components/` and shared logic in `src/lib/`.

### Content (MDX lessons)
- Follow `CONTRIBUTING.md` and the canonical lesson pattern (`src/content/classical-ml/supervised-regression/linear-regression.mdx`).
- One contributor/topic branch owns its MDX file, its figure component, and its `public/images/<topic-slug>/` assets.
- When adding a new lesson, register it in `src/lib/contentRegistry.ts`. Do not manually edit live status in `src/lib/toc.ts` (derived from registered/indexed content).
- Do not commit resource PDFs/notebooks into this repo; upload them to `mltheta/resources` under `<part>/<chapter>/<topic>/`.
- MDX/LaTeX: use `<Formula>` with KaTeX blocks; for multi-line math use `\begin{aligned}...\end{aligned}`; never pass LaTeX through JS template-literal strings.

### Boundaries and safety
- No secrets, API keys, or credentials in code or commits.
- Do not touch `package.json`/`package-lock.json`, `src/app/layout.tsx`, `src/app/globals.css`, or Android/infra files unless the task requires it and the impact is understood.
- Do not commit unless explicitly asked. Do not revert or overwrite unrelated user changes.

## Working checklist for agents

- Read the issue/request and the relevant existing files first.
- Confirm the behavior is actually missing or broken on current HEAD.
- Make the smallest correct change.
- Run targeted verification, then broader checks when warranted (`npx tsc --noEmit`, `npm run lint`, `npm run build`).
- Report changed files, commands run, real output, and any remaining risk or unverified area.
