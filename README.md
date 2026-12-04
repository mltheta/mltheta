# ML204 — Interactive Machine Learning Book

![License](https://img.shields.io/badge/license-add--your--license-lightgrey)
![Next.js](https://img.shields.io/badge/Next.js-App%20Router-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Android](https://img.shields.io/badge/Android-APK-3ddc84?logo=android&logoColor=white)
![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)

**ML204** is a free, visual, interactive Machine Learning textbook and learning platform designed for college and undergraduate students. It pairs intuitive explanations and mobile-first LaTeX math with interactive visualizations, quizzes, and offline-first Android support.

> Learn machine learning by seeing it, touching it, and testing yourself, on the web or offline on your phone.

## Table of Contents

- [Live Links](#live-links)
- [Screenshots](#screenshots)
- [Key Features](#key-features)
- [What You'll Learn](#what-youll-learn)
- [Prerequisites for Learners](#prerequisites-for-learners)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Available Scripts](#available-scripts)
- [Repository Structure](#repository-structure)
- [Adding a New Lesson](#adding-a-new-lesson)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)
- [How to Cite](#how-to-cite)
- [Acknowledgments](#acknowledgments)
- [Contact & Support](#contact--support)

## Live Links

- **Live Web App:** [mlens-theta.vercel.app](https://mlens-theta.vercel.app/)
- **Latest Android APK Release:** [GitHub Releases (`app-release.apk`)](https://github.com/mltheta/mltheta-mobile/releases/latest)
- **Resources Repository:** [mltheta/resources](https://github.com/mltheta/resources)

## Screenshots

<!-- Replace the paths below with your real images, e.g. put them in public/screenshots/ -->

| Desktop chapter | Mobile reading | Interactive figure |
| :---: | :---: | :---: |
| ![Desktop chapter](public/screenshots/desktop-chapter.png) | ![Mobile view](public/screenshots/mobile-reading.png) | ![Interactive figure](public/screenshots/interactive-figure.png) |

## Key Features

- **Interactive ML Chapters:** Built with MDX, D3, and Three.js visualizations alongside KaTeX/LaTeX math rendering and interactive MCQ quiz banks.
- **Offline-First Android Support:** Packaged with Capacitor for offline reading, interactive figures, and native download support on Android.
- **Decoupled Learning Resources:** Heavy PDFs, LaTeX notes, and Jupyter notebooks live in [`mltheta/resources`](https://github.com/mltheta/resources) and sync into the app via `scripts/sync-resources-manifest.mjs`.
- **Eye-Care Reading Experience:** Warm sepia paper palette (`#f4eed9`) tuned for long-form reading on desktop and mobile.

## What You'll Learn

<!-- Edit this list to match your actual parts and chapters. -->

The book is organized into parts, each broken into chapters and topics:

1. **Foundations:** math refresher (linear algebra, calculus, probability) and core ML concepts
2. **Supervised Learning:** regression, classification, regularization, model evaluation
3. **Unsupervised Learning:** clustering, dimensionality reduction
4. **Neural Networks:** perceptrons, backpropagation, optimization, deep architectures
5. **Practical ML:** data preprocessing, validation strategies, common pitfalls

See [`TRACKER.md`](TRACKER.md) for the implementation status of each topic and [`ML_Learning_Checklist.pdf`](ML_Learning_Checklist.pdf) for the full curriculum checklist.

## Prerequisites for Learners

You don't need to be an expert, but you'll get the most out of the book with:

- Basic **calculus** (derivatives, partial derivatives)
- Basic **linear algebra** (vectors, matrices)
- Introductory **probability and statistics**
- Some **Python** experience (for the companion notebooks in [`mltheta/resources`](https://github.com/mltheta/resources))

## Tech Stack

- **Frontend:** Next.js (App Router, static export), TypeScript, Tailwind CSS
- **Content & Math:** MDX (`@next/mdx`), KaTeX (`remark-math`, `rehype-katex`), D3, Three.js
- **Mobile:** Capacitor (Android)

## Getting Started

### Prerequisites

- **Node.js** (v20 or v22 recommended) and **npm**
- **Android Studio** (only required for native Android builds)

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

ML204 exports static web assets to `out/`, which Capacitor bundles into the native Android project:

1. Build the static web bundle:

   ```bash
   npm run build
   ```

2. Sync the exported `out/` assets with the Capacitor `android/` project and open Android Studio:

   ```bash
   npx cap sync android
   npx cap open android
   ```

   *(Official Android APK releases are published in [mltheta/mltheta-mobile](https://github.com/mltheta/mltheta-mobile/releases).)*

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server at `localhost:3000` |
| `npm run build` | Create the production static export in `out/` |
| `npm run lint` | Run lint checks |
| `node scripts/sync-resources-manifest.mjs` | Sync the resources manifest from [`mltheta/resources`](https://github.com/mltheta/resources) |
| `npx cap sync android` | Copy `out/` into the Capacitor Android project |
| `npx cap open android` | Open the Android project in Android Studio |

<!-- Add the search index builder script here once you confirm its exact name/command. -->

## Repository Structure

```text
├── public/                     # Static assets, icons, and lesson diagrams
├── scripts/                    # Resource manifest sync & search index builders
├── src/
│   ├── app/                    # Next.js App Router pages (/learn, /resources, /about, etc.)
│   ├── components/             # Interactive figures, quiz UI, layout, and lesson blocks
│   ├── content/                # MDX textbook chapters organized by part/chapter/topic
│   ├── data/                   # Generated searchIndex.json and resourcesManifest.json
│   └── lib/                    # TOC, content registry, progress, and helper utilities
├── CONTRIBUTING.md             # Contribution workflow and lesson authoring guide
├── ML_Learning_Checklist.pdf   # Curriculum checklist reference
└── TRACKER.md                  # Topic implementation status tracker
```

## Adding a New Lesson

A quick overview (see [CONTRIBUTING.md](CONTRIBUTING.md) for the full guide):

1. Claim a topic in [`TRACKER.md`](TRACKER.md) so work isn't duplicated.
2. Create an MDX file under `src/content/<part>/<chapter>/`.
3. Register the lesson in the table of contents (`src/lib/`).
4. Add an interactive figure and/or an MCQ quiz if relevant.
5. Run `npm run lint` and `npm run build`, then open a pull request.

## Troubleshooting

- **Install or build errors:** make sure you're on Node.js v20 or v22 and use `npm ci` (not `npm install`) for a clean, reproducible install.
- **Changes not showing on Android:** run `npm run build` first, then `npx cap sync android` so the latest `out/` assets are copied over.
- **Android Studio can't open the project:** confirm the Android SDK is installed and let Gradle finish syncing before building.
- **Math not rendering:** check for unescaped LaTeX characters in your MDX and confirm KaTeX is configured via `remark-math` and `rehype-katex`.
- **Search or resources look outdated:** regenerate `searchIndex.json` and `resourcesManifest.json` using the scripts in `scripts/`.

## Roadmap

<!-- Edit to reflect your real plans. -->

- [ ] Complete all chapters listed in [`TRACKER.md`](TRACKER.md)
- [ ] More interactive visualizations (D3 / Three.js)
- [ ] Expanded quiz banks per chapter
- [ ] Dark mode alongside the sepia reading theme
- [ ] iOS build
- [ ] Translations

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before claiming a topic or opening a pull request.

## License

<!-- Choose a license and add a LICENSE file. Example: -->

Code is released under the **MIT License** and written content under **CC BY-NC-SA 4.0**. See the `LICENSE` file for details.

## How to Cite

If you use ML204 in teaching or research, you can cite it as:

```bibtex
@misc{ml204,
  title        = {ML204: An Interactive Machine Learning Book},
  author       = {Your Name or Team},
  year         = {2026},
  howpublished = {\url{https://github.com/mltheta/mltheta}}
}
```

## Acknowledgments

Built with [Next.js](https://nextjs.org/), [MDX](https://mdxjs.com/), [KaTeX](https://katex.org/), [D3](https://d3js.org/), [Three.js](https://threejs.org/), and [Capacitor](https://capacitorjs.com/). Thanks to everyone who has contributed lessons, figures, and feedback.

## Contact & Support

- **Bugs and feature requests:** [open an issue](https://github.com/mltheta/mltheta/issues)
- **Questions and ideas:** use GitHub Discussions or add your preferred contact channel here