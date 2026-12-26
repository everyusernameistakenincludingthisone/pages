import { useState, type MouseEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CREATOR_LABELS, type ProjectItem } from '../data/projects';

import personalSiteImg from '../assets/images/showcase_personal_site_1798298315567.jpg';
import i2pBrowserImg from '../assets/images/showcase_i2p_browser_1798298314875.jpg';
import freesurfImg from '../assets/images/showcase_freesurf_1798298315613.jpg';
import rcControllerImg from '../assets/images/showcase_rc_controller_1798298316672.jpg';

const SHOWCASE_ARTWORK: Record<string, { src: string; alt: string; accentTag: string }> = {
  'personal-website': {
    src: personalSiteImg,
    alt: 'Matte black anodized gyroscopic rings and smoked glass prisms illuminated by rim light',
    accentTag: 'Archive · WebGL 2.0',
  },
  'i2p-browser': {
    src: i2pBrowserImg,
    alt: 'Stacked smoked glass security layers inside a black steel vault refracting an optical beam',
    accentTag: 'Privacy · I2P',
  },
  freesurf: {
    src: freesurfImg,
    alt: 'Abyssal black basalt canyon crossed by glowing optical fiber filaments over dark water',
    accentTag: 'Network · Freenet',
  },
  rc: {
    src: rcControllerImg,
    alt: 'Machined matte black rotary controller dial and brushed carbon haptic surface',
    accentTag: 'Hardware · Multi-Protocol',
  },
};

interface FeaturedShowcaseProps {
  projects: readonly ProjectItem[];
  onSelectProject: (project: ProjectItem) => void;
}

interface ChapterProps {
  project: ProjectItem;
  chapterIndex: number;
  onSelect: () => void;
}

function ShowcaseChapter({ project, chapterIndex, onSelect }: ChapterProps) {
  const [tilt, setTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const isEven = chapterIndex % 2 === 1;
  const numStr = String(chapterIndex + 1).padStart(2, '0');
  const artwork = SHOWCASE_ARTWORK[project.id] ?? {
    src: personalSiteImg,
    alt: `${project.name} abstract dark studio artwork`,
    accentTag: project.platform,
  };

  const handleMouseMove = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -ny * 4.5, y: nx * 5.5 });
  };

  const handleMouseLeave = () => setTilt({ x: 0, y: 0 });

  return (
    <article
      className="relative py-12 sm:py-20 lg:py-24 border-t border-white/10"
      aria-labelledby={`showcase-title-${project.id}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-14">
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-0 items-center">
          {/* Giant Hollow Background Chapter Index (desktop editorial anchor) */}
          <span
            aria-hidden="true"
            className={`hidden lg:block pointer-events-none select-none font-display font-bold text-[10rem] xl:text-[12.5rem] leading-none text-stroke-muted absolute -top-14 ${
              isEven ? 'left-0' : 'right-0'
            } z-0`}
          >
            {numStr}
          </span>

          {/* Vertical Sideways Metadata Rail placed cleanly outside content edges */}
          <div
            className={`hidden lg:flex flex-col items-center gap-4 absolute top-1/2 -translate-y-1/2 ${
              isEven ? '-left-8' : '-right-8'
            } z-20 pointer-events-none`}
          >
            <span className="writing-vertical rotate-180 font-mono-tabular text-[10px] uppercase tracking-[0.24em] text-zinc-400">
              {project.status === 'alive' ? 'Alive' : 'Dead'} · {CREATOR_LABELS[project.creator]}
            </span>
            <span className="w-px h-10 bg-accent/60" aria-hidden="true" />
          </div>

          {/* Media Frame — shares lg:row-start-1 with the headline overlay for authentic horizontal Jomor overlap */}
          <div
            className={`relative z-10 lg:row-start-1 lg:col-span-8 ${
              isEven ? 'lg:col-start-5' : 'lg:col-start-1'
            }`}
          >
            <button
              type="button"
              onClick={onSelect}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              aria-label={`Open ${project.name} story`}
              className="group relative block w-full aspect-[16/10] sm:aspect-[16/9] overflow-hidden bg-zinc-950 border border-white/15 hover:border-accent transition-colors duration-300 cursor-pointer text-left ring-accent"
              style={{
                transform: `perspective(1100px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
                transition:
                  tilt.x === 0 && tilt.y === 0
                    ? 'transform 450ms cubic-bezier(0.16, 1, 0.3, 1), border-color 250ms ease'
                    : 'transform 120ms ease-out, border-color 250ms ease',
              }}
            >
              <img
                src={artwork.src}
                alt={artwork.alt}
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
              {/* Bottom & subtle side gradient scrim guarantees razor-sharp caption contrast */}
              <div
                aria-hidden="true"
                className={`absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/15 ${
                  isEven ? 'lg:bg-gradient-to-r lg:from-black/75 lg:via-black/25 lg:to-transparent' : 'lg:bg-gradient-to-l lg:from-black/75 lg:via-black/25 lg:to-transparent'
                }`}
              />

              {/* Top minimal index & tag aligned away from the overlapping headline */}
              <div
                className={`absolute top-4 left-4 right-4 flex items-center gap-2 text-[11px] font-mono-tabular uppercase tracking-[0.18em] ${
                  isEven ? 'lg:justify-end' : 'lg:justify-start'
                }`}
              >
                <span className="text-accent font-semibold bg-black/85 px-2.5 py-1 border border-white/10">
                  {numStr} / {artwork.accentTag}
                </span>
                <span className="text-zinc-300 bg-black/85 px-2.5 py-1 border border-white/10 hidden sm:inline">
                  {project.platform}
                </span>
              </div>

              {/* Bottom caption inside frame */}
              <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 flex items-end justify-between gap-4">
                <p className="text-xs sm:text-sm text-zinc-200 max-w-md leading-relaxed line-clamp-2">
                  {project.tagline}
                </p>
                <span className="shrink-0 w-9 h-9 border border-white/30 bg-black/85 group-hover:bg-accent group-hover:border-accent flex items-center justify-center transition-colors">
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
            </button>
          </div>

          {/* Overlapping Dual-Layer Split Display Headline + Spinning Stamp — shares lg:row-start-1! */}
          <div
            className={`relative z-20 lg:row-start-1 lg:col-span-6 ${
              isEven
                ? 'lg:col-start-1 lg:pr-6 lg:text-left lg:items-start'
                : 'lg:col-start-7 lg:pl-6 lg:text-right lg:items-end'
            } flex flex-col items-start gap-4 sm:gap-5 pointer-events-none`}
          >
            <div className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-zinc-400 lg:hidden">
              {numStr} · {project.status === 'alive' ? 'Alive' : 'Dead'} ·{' '}
              {CREATOR_LABELS[project.creator]}
            </div>

            {/* Dual-layer Jomor split solid-white / hollow-stroke headline with ZERO offset mismatch */}
            <button
              type="button"
              onClick={onSelect}
              className="pointer-events-auto group relative inline-block cursor-pointer ring-accent text-left lg:text-inherit"
            >
              <h3
                id={`showcase-title-${project.id}`}
                className="relative font-display font-bold uppercase leading-[0.94] tracking-[-0.025em] text-[clamp(2.15rem,5.4vw,4.9rem)] m-0 p-0"
                style={{ textWrap: 'initial' }}
              >
                {project.name.split(' ').map((word, wIdx) => (
                  <span
                    key={`${project.id}-${word}-${wIdx}`}
                    className={`relative inline-block ${wIdx > 0 ? 'ml-[0.26em]' : ''}`}
                  >
                    <span className="block text-stroke-white group-hover:text-stroke-accent transition-colors duration-300">
                      {word}
                    </span>
                    <span
                      aria-hidden="true"
                      className="block absolute inset-0 text-white select-none pointer-events-none"
                      style={{ clipPath: 'inset(0 0 46% 0)' }}
                    >
                      {word}
                    </span>
                  </span>
                ))}
              </h3>
            </button>

            <p className="pointer-events-auto text-sm text-zinc-200 max-w-sm leading-relaxed bg-black/88 border border-white/15 px-4 py-3 text-left">
              {project.description.length > 132
                ? `${project.description.slice(0, 132).trim()}...`
                : project.description}
            </p>

            {/* Spinning circular VIEW PROJECT stamp */}
            <button
              type="button"
              onClick={onSelect}
              aria-label={`View full story for ${project.name}`}
              className="pointer-events-auto group relative w-22 h-22 sm:w-26 sm:h-26 flex items-center justify-center cursor-pointer ring-accent rounded-full bg-black border border-white/20 hover:border-accent transition-colors"
            >
              <svg
                viewBox="0 0 100 100"
                className="w-full h-full animate-spin-slow text-zinc-300 group-hover:text-accent transition-colors"
                aria-hidden="true"
              >
                <defs>
                  <path
                    id={`stamp-path-${project.id}`}
                    d="M 50,50 m -38,0 a 38,38 0 1,1 76,0 a 38,38 0 1,1 -76,0"
                  />
                </defs>
                <text
                  fill="currentColor"
                  fontSize="9.2"
                  fontWeight="600"
                  letterSpacing="2.8"
                  className="font-mono-tabular uppercase"
                >
                  <textPath href={`#stamp-path-${project.id}`}>
                    VIEW PROJECT · EXPLORE ·
                  </textPath>
                </text>
              </svg>
              <ArrowUpRight
                className="w-4 h-4 sm:w-5 sm:h-5 text-white group-hover:text-accent absolute transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function FeaturedShowcase({ projects, onSelectProject }: FeaturedShowcaseProps) {
  const aliveProjects = projects.filter((p) => p.status === 'alive');
  if (aliveProjects.length === 0) return null;

  return (
    <section id="showcase" aria-labelledby="showcase-heading" className="relative bg-black/55">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-20 pb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="font-mono-tabular text-xs uppercase tracking-[0.2em] text-accent">
            Selected Active Work
          </div>
          <h2
            id="showcase-heading"
            className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold uppercase tracking-tight text-white"
          >
            Still Breathing<span className="text-accent">.</span>
          </h2>
        </div>
        <p className="text-sm text-zinc-400 max-w-sm leading-relaxed">
          The four builds that survived perfectionism, broken libraries, and lost Parrot OS files.
        </p>
      </div>

      <div>
        {aliveProjects.map((project, idx) => (
          <ShowcaseChapter
            key={project.id}
            project={project}
            chapterIndex={idx}
            onSelect={() => onSelectProject(project)}
          />
        ))}
      </div>
    </section>
  );
}
