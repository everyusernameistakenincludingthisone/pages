# Agent.69 — Personal Archive & 3D Observatory

Personal website and interactive 3D project archive for **Agent.69**, designed for zero-backend deployment on **GitHub Pages**.

## Architecture & Technical Decisions

- **Frontend Stack**: React 19 + TypeScript + Vite + Tailwind CSS v4. Chosen for fast static bundle generation (`dist/`), zero server runtime requirements, and predictable subpath resolution (`base: './'`) inside any GitHub Pages repository (`https://<user>.github.io/<repo>/`).
- **Procedural 3D Engine (`src/three/worldScene.ts`)**: Uses Three.js (`WebGLRenderer` with `ACESFilmicToneMapping`, `RoomEnvironment` PMREM studio reflections, luminance-tinted emblem mapping from the attached Jester icon, 18 floating interactive polyhedral relics distributed along the scroll journey, and an autonomous 280-drone cyber-swarm with tap-anywhere shockwaves) instead of external `.glb` or `.hdr` network fetches. This eliminates 404 failures, reduces bundle weight, and keeps native Android scrolling completely unobstructed.
  - **Software-WebGL & Battery Pacing**: Automatically probes `WEBGL_debug_renderer_info` for software renderers (SwiftShader/llvmpipe) and supports a 3-tier Power Mode (`Fast`, `Balanced`, `Battery Saver`), falling back to on-demand rendering and `gl.fenceSync` (`afterDraw`) pacing so low-power devices and headless environments never stall.
- **AMOLED Cyberpunk Edgerunner Theme (`src/data/theme.ts`, `src/index.css`)**: Built on a pure `#000000` AMOLED canvas with six user-selectable CSS-variable accent themes (`Cyan`, `Red`, `Yellow`, `Pink`, `Green`, `Purple`) synced live to both DOM controls and Three.js materials/lights.
- **Portable Data & QR Handoff (`src/utils/archive.ts`, `src/components/QrShareModal.tsx`)**: Full schema-validated JSON export/import (`agent69-archive-v1`) and client-side SVG QR generation (`qrcode`, ISO/IEC 18004) without external API calls.

## Why These Protocols & Specifications

| Choice | Why Selected Over Alternatives |
| --- | --- |
| **WebGL 2.0 + Three.js** | Universal browser 3D acceleration without proprietary plugins or heavy WebAssembly runtime downloads. |
| **Relative Asset Paths (`base: './'`)** | Works identically on custom domains, root `username.github.io`, and subpath `username.github.io/repo-name` GitHub Pages sites. |
| **RFC 8259 JSON (`agent69-archive-v1`)** | Human-readable, diff-friendly, zero-lock-in backup format compared to binary blobs or server databases. |
| **ISO/IEC 18004 SVG QR** | Vector QR output scales crisply at any DPI and works offline without third-party QR web services. |
| **Local Web Storage (`localStorage`)** | Zero-cookie, client-only persistence for theme, power mode, and imported archive overrides. |

## Project Structure

```text
src/
  components/
    ArchiveCard.tsx         # Zero-pill 3D-tilt archive card with cursor spotlight
    FeaturedShowcase.tsx    # Alternating Jomor-inspired active-build showcase chapters
    InteractiveWorld3D.tsx  # Non-blocking full-page WebGL host (native Android scroll)
    ProjectModal.tsx        # Full uncensored project story & Back/Next navigation
    QrShareModal.tsx        # Live SVG QR generator & link copy/download
    SettingsPanel.tsx       # Accents, power modes, orientation, import/export, Guide, Specs
    SiteHeader.tsx          # 3-zone desktop header, Blast button & mobile menu overlay
    SparkOverlay.tsx        # Global non-blocking cursor sparks & tap ripple canvas
  data/
    projects.ts             # Full Agent.69 archive, stats & filter logic
    projects.test.ts        # Node unit tests for filtering & stats
    theme.ts                # 6-accent theme definitions & localStorage persistence
  three/
    swarmMath.ts            # Pure swarm behavior, shockwave impulse & clamp helpers
    swarmMath.test.ts       # Node unit tests for swarm physics helpers
    worldScene.ts           # Full-page 3D Jester Core, 18 floating relics & 280-drone swarm
  utils/
    archive.ts              # JSON serialization & strict import validation
    archive.test.ts         # Node unit tests for JSON round-trip & error rejection
```

## Local Development & Verification

```bash
npm install
npx --yes tsx --test src/data/projects.test.ts src/utils/archive.test.ts
npm run lint
npm run build
npm run dev
```

## GitHub Pages Deployment

1. Push this repository to GitHub (`main` or `master` branch):
   ```bash
   git init
   git add .
   git commit -m "Deploy Agent.69 personal archive"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. In your GitHub repository, open **Settings -> Pages**, set **Source** to **GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` runs unit tests, TypeScript checks, and `vite build`, then publishes `dist/` automatically to `https://<your-username>.github.io/<your-repo>/`.

