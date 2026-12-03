# ML204 — Interactive Machine Learning Book

**ML204** is a free, visual, interactive Machine Learning textbook and learning platform designed for college and undergraduate students. It pairs intuitive explanations and mobile-first LaTeX math with interactive visualizations, quizzes, and offline-first Android support.

## Live Links

- **Live Web App:** [mlens-theta.vercel.app](https://mlens-theta.vercel.app/)
- **Latest Android APK Release:** [GitHub Releases (`app-release.apk`)](https://github.com/mltheta/mltheta-mobile/releases/latest)
- **Resources Repository:** [mltheta/resources](https://github.com/mltheta/resources)

## Key Features

- **Interactive ML Chapters:** Built with MDX, D3, and Three.js visualizations alongside KaTeX/LaTeX math rendering and interactive MCQ quiz banks.
- **Offline-First Android Support:** Packaged with Capacitor for offline reading, interactive figures, and native download support on Android.
- **Decoupled Learning Resources:** Heavy PDFs, LaTeX notes, and Jupyter notebooks live in [`mltheta/resources`](https://github.com/mltheta/resources) and sync into the app via `scripts/sync-resources-manifest.mjs`.
- **Eye-Care Reading Experience:** Warm sepia paper palette (`#f4eed9`) tuned for long-form reading on desktop and mobile.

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

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before claiming a topic or opening a pull request.
