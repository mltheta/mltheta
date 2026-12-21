# Contributing to MLTheta 📖

Welcome to **MLTheta**! We are building a free, visual, interactive machine learning textbook for college and undergraduate students.

To support **10 to 20 contributors** working concurrently without stepping on each other's toes or causing merge conflicts, please follow this topic-distribution and formatting guide.

---

## 🎯 Core Philosophy: 1 Contributor = 1 Branch = 1 Topic

Every contributor works on **one specific topic** in **one dedicated branch**.

Because each topic has its own distinct `.mdx` file and figure component, contributors can work in parallel with **zero merge conflicts** as long as everyone sticks to their assigned topic files.

---

## 📋 The 5-Step Contribution Flow

### Step 1: Claim a Topic on GitHub
Before writing any code, claim your topic so other contributors know it is taken:
1. Open the [GitHub Issues](https://github.com/mltheta/mltheta/issues) or **Project Board**.
2. Find the issue for your desired topic (e.g., `[Topic] Logistic Regression`).
3. Comment *"I would like to work on this"* and assign it to yourself.
4. Move the issue to **In Progress**.

### Step 2: Create Your Topic Branch
Always branch from the latest `main` branch using the naming convention:
```bash
git checkout main
git pull origin main
git checkout -b content/<part-slug>/<topic-slug>
```

#### Examples:
```bash
git checkout -b content/math-foundations/eigenvalues-eigenvectors
git checkout -b content/classical-ml/decision-trees
git checkout -b content/classical-ml/logistic-regression
git checkout -b content/deep-learning/backpropagation
```

---

### Step 3: File Ownership

#### Files You OWN (Allowed to Create / Edit):
- ✅ `src/content/<part>/<chapter>/<topic-slug>.mdx` — Your topic lesson and quizzes.
- ✅ `src/components/figures/<TopicName>Figure.tsx` — Your interactive graph editor / figure component.
- ✅ `public/images/<topic-slug>/*` — Your static diagrams and visual charts.
- ✅ `src/lib/contentRegistry.ts` — Register your MDX import if adding a new lesson.

#### Online Study Notes & PDFs (Separate `mltheta/resources` Repo):
- 🌐 **Do NOT commit any resource files (PDFs, LaTeX, notebooks, etc.) into the `mltheta` repo** (`public/resources/` or anywhere else).
- Alongside adding the concept webpage here, upload your topic's downloadable PDFs, LaTeX notes, cheat sheets, and Jupyter notebooks to the separate [`mltheta/resources`](https://github.com/mltheta/resources) repository under:
  ```text
  <part>/<chapter>/<topic>/
  ```
  Example in `mltheta/resources`: `classical-ml/supervised-classification/logistic-regression/logistic_regression.pdf`
- The web app automatically syncs files from `mltheta/resources` on GitHub (both live in the browser and at build time via `npm run sync:resources`), so they immediately appear on your concept webpage's **Topic Resources** panel and in the `/resources` vault.

#### Files NOT to Touch (Unless Coordinated):
- ❌ `src/lib/toc.ts` — Live status and counts are derived automatically from registered `.mdx` lessons via `src/data/searchIndex.json` (`npm run sync:search` / `prebuild`), so you do not need to mark `done: true` manually.
- ❌ `package.json` / `package-lock.json` — Do not install new dependencies without prior approval.
- ❌ `android/*`, `src/app/layout.tsx`, `src/app/globals.css` — Core infrastructure files.

---

### Step 4: Concept Lesson Format & Rules

Use [`src/content/classical-ml/supervised-regression/linear-regression.mdx`](src/content/classical-ml/supervised-regression/linear-regression.mdx) as your **canonical reference template**. Every concept lesson must follow the exact same UI components, section order, interactive graph editor style, and pedagogical standards.

### 1. Required MDX Imports & Metadata
```tsx
import { Quiz } from '@/components/quiz/Quiz';
import {
  Section, Callout, Analogy, Formula, SymbolTable, Divider
} from '@/components/subchapter/SubchapterBlocks';
import { YourTopicFigure } from '@/components/figures/YourTopicFigure';
import { TeachThisCard } from '@/components/subchapter/TeachThisCard';
import { ExplainInOwnWords } from '@/components/subchapter/ExplainInOwnWords';
import { ResourcesSection } from '@/components/subchapter/ResourcesSection';

export const metadata = {
  title: 'Your Topic Title',
  description: 'One-sentence summary of what the student will master.',
  // Optional — add search keywords that are NOT already captured as headings or **Bold** terms.
  // These feed directly into the curriculum search index so students can find your lesson
  // by typing these concepts in the sidebar search or the /learn directory search.
  // Examples: ['frobenius norm', 'unit ball', 'voronoi tessellation', 'lazy learner']
  keywords: ['alias for concept 1', 'alias for concept 2'],
};
```

### 2. Required 8-Section Structure (Same Order as `linear-regression.mdx`)
Every concept page must use `<Section label="...">` (not `title=`) with these exact 8 sections:

1. **`<Section label="What is it?">`**
   - Open in plain everyday language (no jargon wall) and immediately introduce a **concrete motivating real-world example** with a small data table and visual diagram (see **Section 2a** below) before formal notation.
2. **`<Section label="Why we need it">`**
   - 3–4 concrete real-world applications and why simpler baselines fail.
3. **`<Section label="Explained in detail">`**
   - Place your interactive 2D `<YourTopicFigure />` right at the start or core of the explanation (if you also add a 3D Three.js figure, introduce the 2D intuition first).
   - Walk through a **concrete worked numerical example** using the same motivating dataset from `What is it?` before generalizing to formal equations and derivations.
   - Build geometric/visual intuition first before formal math.
   - Use `<Analogy>` for everyday mental models and `<Callout kind="tip" | "warning" | "info">` for key insights and common pitfalls.
   - Embed static diagrams from `public/images/<topic-slug>/`.
4. **`<Section label="What to try">`**
   - Give students 4–5 concrete experiments to try on your interactive graph editor (referencing specific presets, sliders, toggles, or dragging points).
5. **`<Section label="Notes & Formula">`**
   - Summarize all key equations using `<Formula label="...">...</Formula>`.
   - Follow immediately with `<SymbolTable rows={[{ symbol: '...', meaning: '...' }]} />` defining every symbol used.
6. **`<Section label="Quiz">`**
   - 15–25 interactive multiple-choice questions via `<Quiz questions={[...]} />`.
7. **`<Section label="Teach & Solidify">`**
   - `<TeachThisCard topic="Your Topic Title" oneLiner="..." takeaways={[...]} commonTrap="..." />`
   - `<ExplainInOwnWords subchapterSlug="<topic-slug>" topicTitle="..." referenceChecklist={[...]} />`
8. **`<Section label="Resources & GitHub">`**
   - `<ResourcesSection githubPath="mltheta/resources/<part>/<chapter>/<topic-slug>" items={[...]} />`

---

### 2a. Motivating Example Rules (Required for First-Time Readers)

Every concept lesson must be understandable to a **first-time reader** before a single Greek symbol or optimization formula appears. Anchor each lesson around **one relatable, concrete motivating example**:

1. **Start with an everyday question (2–3 sentences, zero jargon):**
   - *Supervised example (`linear-regression.mdx`):* Predicting a student's **Exam Score** from **Study Hours**.
   - *Unsupervised example (`kmeans.mdx`):* Designing **3 standard T-Shirt sizes (S, M, L)** from raw customer **Height (cm)** and **Weight (kg)** when no size labels exist yet.
2. **Include a small concrete data table (6–10 rows) with real units:**
   ```mdx
   ### A Motivating Example: Designing T-Shirt Sizes (S, M, L)

   | Shopper | Height (cm) | Weight (kg) | Size Label? |
   | :--- | :---: | :---: | :---: |
   | Amina | 156 | 52 | ? |
   | Tariq | 170 | 68 | ? |
   | Imran | 184 | 84 | ? |
   ```
3. **Pair with a beginner visual:** Include a clean diagram in `public/images/<topic-slug>/` illustrating the motivating problem and what the algorithm produces (e.g., *Raw Unlabeled Data → Grouped Centers → Actionable Output*).
4. **Carry the exact same dataset through the whole lesson:**
   - **Interactive Figure (Default Preset):** Load the same real-world dataset on initial render with labeled axes (e.g., `Height (cm)` vs. `Weight (kg)`) so readers immediately connect the table to the visualization.
   - **Worked By-Hand Walkthrough:** Do 1–2 concrete arithmetic steps in `<Section label="Explained in detail">` using those exact numbers before writing the general formula.
   - **Quiz Bank:** Reference the motivating dataset in at least 1–2 conceptual or calculation MCQs.

---

### 2b. Search Keywords (Optional but Recommended)

The build script automatically indexes `##`/`###` headings, `<Formula label>`, `<Analogy title>`, `<SymbolTable>` meanings, and `**Bold**` terms for the sidebar and `/learn` directory search.

If your lesson contains important concepts that **do not appear** as headings or bold terms, add them to the `keywords` array in your metadata export:

```tsx
export const metadata = {
  title: 'K-Nearest Neighbors',
  description: 'A non-parametric algorithm that classifies ...',
  keywords: ['voronoi tessellation', 'lazy learner', 'instance-based learning', 'unit ball'],
};
```

**Guidelines:**
- Keep each entry lowercase (search is case-insensitive).
- Prefer **concept aliases and common abbreviations** that students might type (e.g., `'knn'`, `'l2 norm'`, `'decision boundary'`).
- Do **not** duplicate terms that already appear as `##`/`###` headings or `**Bold**` text — the indexer deduplicates automatically.
- Aim for 3–10 keywords per lesson; more than 15 adds noise.
- Run `npm run sync:search` after editing to regenerate `src/data/searchIndex.json`.

---

### 3. Interactive Graph Editor Rules (Match `LinearRegressionFigure.tsx`)
Use [`src/components/figures/LinearRegressionFigure.tsx`](src/components/figures/LinearRegressionFigure.tsx) as the exact blueprint for every interactive figure:

- **Wrapper**: Always wrap your visualization in `<FigureBox>` (`@/components/figures/FigureBox`) with:
  - `title` and `caption` (no `subtitle` prop).
  - `controls`: placed in the controls slot using shared UI primitives from `@/components/figures/FigureControls` (`Presets`, `Slider`, `Toggle`) plus a Reset button.
  - `liveValues`: a dark telemetry panel (`bg-slate-900 text-white rounded-xl p-3`) displaying live equation values, loss/cost metrics, and model parameters as the student interacts.
- **Interactive Canvas**:
  - Use `d3` inside a responsive SVG (`viewBox="0 0 W H"`, `preserveAspectRatio="xMidYMid meet"`).
  - Support **direct manipulation** where applicable (e.g., draggable data points via `d3.drag()`, clickable class toggles, live decision boundary/curve updates, hover tooltips).
- **Presets & Modes**:
  - Make **Preset 1 (the default view)** match your **motivating example dataset** with clearly labeled real-world axes and an immediately visible initial state (never open on unlabeled abstract dots or a blank canvas).
  - Include **4 curated presets** (e.g., motivating real-world data, noisy/overlapping data, outlier/initialization trap, edge case or failure mode) and at least one view `Toggle` (e.g., showing residuals, Voronoi regions, loss contours, or decision boundaries).
  - If your topic also benefits from a **3D Three.js figure** (`src/components/figures/three/ThreeCanvas.tsx`), always keep a clear **2D D3 figure** first so first-time readers build intuition before orbiting 3D geometry.

---

### 4. Necessary Images & Diagrams
- Save all static diagrams inside `public/images/<topic-slug>/` (e.g., `public/images/logistic-regression/01_linear_vs_sigmoid.png`).
- Reference them in MDX using root-relative paths:
  ```mdx
  ![Caption describing the diagram](/images/<topic-slug>/01_diagram.png)
  ```
- Include diagrams for concepts that benefit from visual comparison (e.g., failure mode vs. fix, pipeline architecture, loss curve comparison, or geometric intuition).
- Use clean light backgrounds, crisp typography, and high-contrast colorblind-friendly palettes.

---

### 5. Equations & Mobile-First LaTeX Rules
Many students read MLTheta on mobile phones. Follow these strict KaTeX rules:

- **Wrap multi-line display math** inside `\begin{aligned} ... \end{aligned}` with `&=` alignment:
  ```latex
  $$
  \begin{aligned}
  z &= wx + b \\
  \hat{y} &= \sigma(z) = \frac{1}{1 + e^{-z}}
  \end{aligned}
  $$
  ```
- **Keep lines short for mobile**: Break long equations across multiple lines (aim for ~30–35 visible characters per line) so they do not clip on narrow mobile screens.
- **Never use JSX template literals inside `<Formula>`**:
  - ✅ Good:
    ```mdx
    <Formula label="Prediction Equation">
      $\hat{y} = \beta_0 + \beta_1 x$
    </Formula>
    ```
  - ✅ Good (multi-line):
    ```mdx
    <Formula label="Binary Cross-Entropy Loss">

    $$
    \begin{aligned}
    \mathcal{L}(w,b) = -\frac{1}{n}\sum_{i=1}^{n}\Big[ &y_i\log\hat{y}_i \\
    &+ (1{-}y_i)\log(1{-}\hat{y}_i) \Big]
    \end{aligned}
    $$

    </Formula>
    ```
  - ❌ Bad: ``{`$$\\begin{aligned}...$$`}`` (double-escapes backslashes and renders raw LaTeX text).
- Never leave bare `\\` or `&` outside `\begin{aligned}` / `\begin{cases}` inside `$$ ... $$`.

---

### 6. Quiz Bank Rules
Provide **15 to 25 MCQs** using `<Quiz questions={[...]} />`. Every question object must include:
```ts
{
  id: '<topic-slug>-q1',
  kind: 'mcq',
  text: 'Question prompt here (supports inline $LaTeX$)?',
  options: ['Option A', 'Option B', 'Option C', 'Option D'],
  correctIndex: 1,
  explanation: 'Clear explanation of why Option B is right and why the common traps fail.',
  figureHint: 'Optional hint pointing the student back to a preset or slider in the figure.',
}
```
- Note: The app enforces a 3-second study countdown on wrong answers so students read your `explanation`.

---

### 7. Online Resources (`<ResourcesSection>`)
Include online resources in `<ResourcesSection>` at the bottom of the lesson:
```tsx
<ResourcesSection
  githubPath="mltheta/resources/<part>/<chapter>/<topic-slug>"
  items={[
    {
      title: 'GitHub Resource Folder & Solutions',
      type: 'github',
      description: 'Direct link to LaTeX derivations, compiled PDFs, and notebooks in the official MLTheta resources repository.',
      url: 'https://github.com/mltheta/resources/tree/main/<part>/<chapter>/<topic-slug>',
    },
    {
      title: '<Topic> Lecture Notes (PDF)',
      type: 'pdf',
      description: 'Compiled LaTeX reference notes covering derivations and worked examples.',
      url: 'https://github.com/mltheta/resources/blob/main/<part>/<chapter>/<topic-slug>/<filename>.pdf',
    },
    {
      title: 'Curated Video Lecture (e.g., StatQuest / 3Blue1Brown)',
      type: 'video',
      description: 'Visual explanation of the core intuition.',
      url: 'https://www.youtube.com/watch?v=...',
    },
    {
      title: 'Official Library Documentation',
      type: 'cheatsheet',
      description: 'Reference guide for practical implementation.',
      url: 'https://scikit-learn.org/...',
    },
  ]}
/>
```
- Valid `type` values: `'github' | 'pdf' | 'video' | 'book' | 'paper' | 'cheatsheet' | 'code'`.
- Always upload your topic's PDFs/notebooks to `<part>/<chapter>/<topic>/` in the separate [`mltheta/resources`](https://github.com/mltheta/resources) repository (never inside `mltheta/mltheta`) along with your webpage PR so they appear automatically in the **Topic Resources** download panel and `/resources` vault.

---

### 8. Connect Your `.mdx` and `.tsx` to the Webpage

Creating the `.mdx` and `.tsx` files alone is not enough — you must wire them up so the page renders instead of showing **"Lesson In Preparation"**:

1. **Connect `<TopicName>Figure.tsx` → `.mdx` Lesson**:
   Import and render your interactive graph editor inside `<Section label="Explained in detail">` in `src/content/<part>/<chapter>/<topic-slug>.mdx`:
   ```tsx
   import { YourTopicFigure } from '@/components/figures/YourTopicFigure';
   ...
   <YourTopicFigure />
   ```
2. **Connect `.mdx` Lesson → Webpage (`src/lib/contentRegistry.ts`)**:
   Register your topic path in `contentRegistry` inside `src/lib/contentRegistry.ts`:
   ```ts
   '<part>/<chapter>/<topic-slug>': () =>
     import('@/content/<part>/<chapter>/<topic-slug>.mdx'),
   ```
   This maps `/learn/<part>/<chapter>/<topic-slug>` to your MDX content.
3. **Navigation Badge (`src/lib/toc.ts`)**:
   Your topic slug is already listed in `src/lib/toc.ts`, and its `Live` badge/count updates automatically once your `.mdx` file is registered in `src/lib/contentRegistry.ts` and indexed (`npm run sync:search` / `prebuild` / `predev`).

---

### Step 5: Test Locally & Open a Pull Request

Before pushing, always run lint and the production build to verify there are no TypeScript, ESLint, or KaTeX errors:

```bash
npm run lint
npm run build
```

If both pass with 0 errors, verify `git status` and commit only your topic files:

```bash
git status
git add src/content/<part>/<chapter>/<topic-slug>.mdx src/components/figures/<TopicName>Figure.tsx src/lib/contentRegistry.ts public/images/<topic-slug>/
git commit -m "feat(content): add <topic-name> interactive chapter and quiz bank"
git push origin content/<part-slug>/<topic-slug>
```

Then go to GitHub and click **"Compare & pull request"**:
- **Target**: `main`
- **PR Title**: `feat(content): <Topic Name>`
- **Description**: Link the issue you claimed (e.g., `Closes #12`).

---

## 🤝 Review Process

- Maintainers will review your interactive graph editor, pedagogical flow, mobile equation formatting, and quiz explanations.
- Once approved, your PR will be **Squashed and Merged** into `main`, and your topic will go live on the web and offline Android app!
