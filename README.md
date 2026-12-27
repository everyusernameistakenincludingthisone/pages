# Personal Website (Agent.69)

Static GitHub Pages portfolio, uncensored project archive, FAQ, and interactive 3D topographic terrain for **Agent.69** — built with React 19, TypeScript, Tailwind CSS v4, Three.js, and pure client-side Web standards.

## Why It's Designed This Way

- **Zero-Orbit 3D Topographic Terrain (`src/three/terrainScene.ts`)**: Instead of generic spinning spheres, glowing rings, or scroll-trapping `OrbitControls`, the full-page WebGL scene renders a responsive architectural heightfield (`Ridges`, instanced `Blocks`, and `Wireframe`) plus 18 horizon monolith slabs reflecting the live Alive / Dead project breakdown. The `<canvas>` uses `pointer-events: none; touch-action: pan-y` so vertical scrolling works natively on Android and desktop.
- **Pure AMOLED Black + 6 Live Accents**: Follows the all-black (`#000000`) theme baseline with selectable **Cyan** (default), **Red**, **Yellow**, **Pink**, **Green**, and **Purple** accents propagated across UI highlights, the 3D ridge lines, monolith caps, and generated QR codes.
- **Easy Editing & Local Persistence (No Backend Required)**: Hosted purely as static files on GitHub Pages. Add, edit, or delete project entries and FAQs directly in the browser (persisted in `localStorage`) or update `src/data/projects.ts` in Git. Full archive backups export/import via schema-validated **RFC 8259 JSON**.
- **Applied Baseline Filter (Web vs. Android)**: Follows the applicable parts of `system-instruction.md`—including **movable tabs**, **independent UI & text scaling**, **orientation toggle**, **3-tier power modes**, **QR creation + scanning**, **Web Share API (Quick Share)**, **Web NFC API**, **Web App Manifest (PWA)**, **Plain-English User Guide**, and **Settings Specification List**—while intentionally omitting Android-only or irrelevant server features (APK signing, Quick Settings Tiles, embedded I2P router, fake kill switch, or biometric lock on a public static site).

## Project Structure

- `src/data/projects.ts` — Canonical Agent.69 intro, 18 project entries (`3 Alive` / `15 Dead`, `Freesurf` Dead), and 2 FAQ entries
- `src/data/theme.ts` — 6 accent themes, power modes, orientation modes, independent UI/text scales, and movable tab orders
- `src/utils/archive.ts` — Schema-validated JSON export/import (`projects`, `faqs`, `preferences`)
- `src/three/terrainMath.ts` — Pure heightfield, seismic ripple, and software-WebGL resolution logic (unit tested)
- `src/three/terrainScene.ts` — Three.js interactive topographic terrain (`Ridges` / `Blocks` / `Wireframe`) + 18 horizon monoliths
- `src/components/InteractiveTerrain3D.tsx` — Non-blocking WebGL canvas host
- `src/components/JesterPortraitCard.tsx` — Interactive 3D-tilt emblem plaque using `ic_launcher_a70b9595.png`
- `src/components/SiteHeader.tsx` — Drag-reorderable navigation tabs with reading progress bar
- `src/components/FeaturedShowcase.tsx` — Asymmetric showcase for the 3 surviving Alive builds
- `src/components/ArchiveCard.tsx` — Tilted obsidian archive cards with angled cursor sheen
- `src/components/ProjectModal.tsx` — Full uncensored story reader with Prev / Next / Edit
- `src/components/ProjectEditorModal.tsx` — Add / Edit / Delete modal for archive entries
- `src/components/FaqSection.tsx` — Interactive FAQ accordion with inline Add / Edit / Delete
- `src/components/QrShareModal.tsx` — QR generator, SVG export, Quick Share, Web NFC write, and QR image scanning
- `src/components/SettingsPanel.tsx` — Accents, power modes, independent UI/text scaling, orientation, movable tab controls, JSON import/export, User Guide, and Specifications
- `public/manifest.webmanifest` — Standalone PWA manifest using relative GitHub Pages paths

## Specifications Used

- HTML5 Living Standard & WAI-ARIA 1.2 / WCAG 2.1 AA
- CSS Color & Custom Properties (W3C)
- ECMAScript 2022 & TypeScript
- WebGL 2.0 & Three.js
- RFC 8259 JSON
- ISO/IEC 18004 QR Code
- Web Share API, Web NFC API, & Barcode Detection API (WICG)
- Web App Manifest (W3C PWA)
- Web Storage API (`localStorage`)
- GitHub Pages & GitHub Actions (`base: './'`)

## Local Commands & Deployment

```bash
npm install
npm run dev      # Start local dev server on port 3000
npx tsx --test src/data/projects.test.ts src/utils/archive.test.ts src/three/terrainMath.test.ts
npm run lint     # TypeScript strict check
npm run build    # Production build to ./dist
```

Pushing to `main` triggers `.github/workflows/deploy.yml`, which runs all unit tests, typechecks, builds with relative asset paths (`base: './'`), and publishes `./dist` to GitHub Pages.
