# MLTheta — Interactive Machine Learning Book

![License](https://img.shields.io/badge/license-MIT%20%2F%20CC--BY--SA-blue)
![Next.js](https://img.shields.io/badge/Next.js-15%20App%20Router-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Android](https://img.shields.io/badge/Android-Capacitor%20APK-3ddc84?logo=android&logoColor=white)
![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)

**MLTheta** is a free, visual, interactive Machine Learning textbook and learning platform designed for college and undergraduate students. It pairs intuitive explanations and mobile-first LaTeX math with interactive 2D/3D visualizations, study planning, quizzes, and offline-first Android support.

> Don't just read it — rotate it, simulate it, and test yourself, on the web or offline on your phone.

## Table of Contents

- [Live Links](#live-links)
- [Core Pillars (Plan · Simulate · Learn)](#core-pillars-plan--simulate--learn)
- [Key Features](#key-features)
- [Curriculum Overview](#curriculum-overview)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Available Scripts](#available-scripts)
- [Repository Structure](#repository-structure)
- [Adding a New Lesson](#adding-a-new-lesson)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)
- [How to Cite](#how-to-cite)
- [Acknowledgments](#acknowledgments)
- [Contact & Support](#contact--support)

## Live Links

- **Live Web App:** [ml204.online](https://ml204.online/) (mirror: [mlens-theta.vercel.app](https://mlens-theta.vercel.app/))
- **Latest Android APK Release:** [GitHub Releases (`app-release.apk`)](https://github.com/mltheta/mltheta-mobile/releases/latest)
- **Resources Repository:** [mltheta/resources](https://github.com/mltheta/resources)

## Core Pillars (Plan · Simulate · Learn)

- **Plan (`/plan`):** Pick target concepts, set a start date and weekly pace, automatically include and order prerequisites, and export a `.ics` calendar file with 10-minute session reminders.
- **Simulate (`/simulate`):** Experiment with live 3D Three.js simulations (gradient descent, orbits, sorting race, wave interference) and add any concept directly to your study plan.
- **Learn (`/learn`):** Explore the interactive 3D Concept Map on the homepage or dive into structured MDX chapters with embedded D3/Three.js figures, quizzes, and a collapsible sidebar.

## Key Features

- **Interactive 2D & 3D Lessons:** Built with MDX, D3, and Three.js visualizations alongside KaTeX math rendering and interactive MCQ quiz banks.
- **Bilingual Support:** English (`EN`) and Bengali (`বাংলা`) toggle across the homepage and core navigation.
- **Offline-First Android Support:** Static export (`out/`) packaged with Capacitor in [`mltheta/mltheta-mobile`](https://github.com/mltheta/mltheta-mobile) for offline reading, figures, and quizzes.
- **Decoupled Learning Resources:** Heavy PDFs, LaTeX notes, and Jupyter notebooks live in [`mltheta/resources`](https://github.com/mltheta/resources) and sync via `scripts/sync-resources-manifest.mjs`.
- **Eye-Care Reading Mode:** Warm sepia paper palette (`#f4eed9`) on lesson pages with a collapsible desktop sidebar (`Focus` mode).

## Curriculum Overview

The textbook is organized into **7 parts** in [`src/lib/toc.ts`](src/lib/toc.ts):

0. **Programming and Tools** — Python fundamentals, NumPy, pandas, visualization, Git & SQL
1. **Math Foundations** — Linear algebra, calculus, probability, optimization & information theory
2. **Data Handling** — Exploring, cleaning, feature engineering, and splitting data
3. **Classical Machine Learning** — Regression, classification, ensemble methods, unsupervised learning, evaluation
4. **Deep Learning** — Neural networks, backpropagation, CNNs, sequence models, transformers
5. **Specialized Areas** — Computer vision, NLP, recommender systems, reinforcement learning
6. **MLOps and Deployment** — Packaging, serving, monitoring, and reproducibility

See [`TRACKER.md`](TRACKER.md) for topic status and [`ML_Learning_Checklist.pdf`](ML_Learning_Checklist.pdf) for the full checklist.

## Tech Stack

- **Frontend:** Next.js 15 (App Router, static export), React 19, TypeScript, Tailwind CSS
- **Content & Math:** MDX (`@next/mdx`), KaTeX (`remark-math`, `rehype-katex`), D3, Three.js, Lucide Icons
- **Mobile:** Capacitor (Android)

## Getting Started

### Prerequisites

- **Node.js** (v20 or v22 recommended) and **npm**
- **Android Studio** (only required for native Android builds via `mltheta/mltheta-mobile`)

### Web Development

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/mltheta/mltheta.git
   cd mltheta
   npm ci
   ```

2. Start the local development server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

3. Run lint and production build checks:

   ```bash
   npm run lint
   npm run build
   ```

### Android / Capacitor Workflow

MLTheta exports static web assets to `out/`, which Capacitor bundles into the native Android app:

1. Build the static web bundle:

   ```bash
   npm run build
   ```

2. Sync the exported `out/` assets with your Capacitor Android project and open Android Studio:

   ```bash
   npx cap sync android
   npx cap open android
   ```

   *(Official Android APK releases are built and published in [`mltheta/mltheta-mobile`](https://github.com/mltheta/mltheta-mobile/releases).)*

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server at `localhost:3000` |
| `npm run build` | Run `prebuild` search index generation and export static site to `out/` |
| `npm run start` | Start Next.js production server |
| `npm run lint` | Run ESLint (`next lint`) |
| `npm run sync:resources` | Sync `src/data/resourcesManifest.json` from [`mltheta/resources`](https://github.com/mltheta/resources) |
| `npm run sync:search` | Rebuild `src/data/searchIndex.json` from MDX lessons |
| `npm run package:web` | Build static export and archive `out/` into `web-build.zip` |

## Repository Structure

```text
├── .github/workflows/          # CI (lint & build) and web release workflows
├── public/                     # Static assets, icons, and lesson diagrams
├── scripts/                    # Resource manifest sync & search index builders
├── src/
│   ├── app/                    # Next.js App Router pages (/, /plan, /simulate, /learn, /resources, /about, /credits)
│   ├── components/             # Home bands, 2D/3D figures, quiz UI, layout, and lesson blocks
│   ├── content/                # MDX textbook chapters organized by part/chapter/topic
│   ├── data/                   # Generated searchIndex.json and resourcesManifest.json
│   └── lib/                    # TOC, concept graph, content registry, progress, and i18n
├── CONTRIBUTING.md             # Contribution workflow and lesson authoring guide
├── ML_Learning_Checklist.pdf   # Curriculum checklist reference
└── TRACKER.md                  # Topic implementation status tracker
```

## Adding a New Lesson

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full authoring guide:

1. Claim an open topic issue on [GitHub Issues](https://github.com/mltheta/mltheta/issues).
2. Create an MDX lesson under `src/content/<part>/<chapter>/<topic-slug>.mdx` and an interactive figure under `src/components/figures/`.
3. Register the lesson in `src/lib/contentRegistry.ts`.
4. Run `npm run lint` and `npm run build` to verify TypeScript, ESLint, and KaTeX rendering, then open a pull request.

## Troubleshooting

- **Install or build errors:** Ensure you are on Node.js v20 or v22 and use `npm ci` for a clean, reproducible install.
- **Changes not showing on Android:** Run `npm run build` first, then `npx cap sync android` so the latest `out/` assets are copied over.
- **Math not rendering:** Check for unescaped LaTeX characters in your MDX and follow the mobile KaTeX guidelines in [CONTRIBUTING.md](CONTRIBUTING.md).
- **Search or resources look outdated:** Run `npm run sync:search` or `npm run sync:resources`.

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before claiming a topic or opening a pull request.

## License

Code is released under the **MIT License** and educational content under **CC-BY-SA**.

## How to Cite

If you use MLTheta in teaching or research, you can cite it as:

```bibtex
@misc{mltheta,
  title        = {MLTheta: An Interactive Machine Learning Book},
  author       = {MLTheta Contributors},
  year         = {2026},
  howpublished = {\url{https://github.com/mltheta/mltheta}}
}
```

## Acknowledgments

Built with [Next.js](https://nextjs.org/), [MDX](https://mdxjs.com/), [KaTeX](https://katex.org/), [D3](https://d3js.org/), [Three.js](https://threejs.org/), and [Capacitor](https://capacitorjs.com/). Thanks to everyone who has contributed lessons, figures, and feedback.

## Contact & Support

- **Bugs and feature requests:** [open an issue](https://github.com/mltheta/mltheta/issues)
- **Questions and ideas:** [GitHub Discussions](https://github.com/mltheta/mltheta/discussions)
