import { ArrowUpRight } from 'lucide-react';
import { CREATOR_LABELS, type ProjectItem } from '../data/projects';

interface ShowcaseSectionProps {
  projects: readonly ProjectItem[];
  onSelectProject: (project: ProjectItem) => void;
}

function ShowcaseVisual({ project, chapterIdx }: { project: ProjectItem; chapterIdx: number }) {
  const ringRadii = [34, 62, 92];
  const nodeOffsetDeg = chapterIdx * 55;

  return (
    <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] bg-zinc-950/95 border border-white/15 group-hover:border-accent-soft transition-colors overflow-hidden edgerunner-cut">
      <svg
        viewBox="0 0 640 360"
        className="w-full h-full opacity-85 group-hover:opacity-100 transition-opacity duration-300"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`glow-${project.id}`} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.22" />
            <stop offset="65%" stopColor="var(--accent)" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="640" height="360" fill={`url(#glow-${project.id})`} />
        <line x1="0" y1="180" x2="640" y2="180" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
        <line x1="320" y1="0" x2="320" y2="360" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
        <rect
          x="28"
          y="24"
          width="584"
          height="312"
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeDasharray="6 6"
        />

        <g transform={`translate(320 180) rotate(${chapterIdx % 2 === 0 ? -14 : 14})`}>
          {ringRadii.map((r, i) => (
            <ellipse
              key={r}
              cx="0"
              cy="0"
              rx={r * 2.15}
              ry={r * 0.88}
              fill="none"
              stroke={i === chapterIdx % 3 ? 'var(--accent)' : 'rgba(255,255,255,0.16)'}
              strokeWidth={i === chapterIdx % 3 ? '1.8' : '1'}
              strokeDasharray={i === 2 ? '8 5' : undefined}
            />
          ))}

          {[0, 1, 2, 3].map((pt) => {
            const a = ((nodeOffsetDeg + pt * 90) * Math.PI) / 180;
            const rad = ringRadii[pt % 3];
            const px = Math.cos(a) * rad * 2.15;
            const py = Math.sin(a) * rad * 0.88;
            return (
              <g key={pt} transform={`translate(${px} ${py})`}>
                <circle r={pt === 0 ? 6 : 3.5} fill={pt === 0 ? 'var(--accent)' : '#e4e4e7'} />
                {pt === 0 && (
                  <circle
                    r="13"
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="1.2"
                    opacity="0.7"
                  />
                )}
              </g>
            );
          })}

          <polygon
            points="0,-24 21,12 -21,12"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="1.5"
          />
        </g>
      </svg>

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/90 to-transparent p-5 sm:p-6 pt-12 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1 max-w-md">
          <div className="text-xs font-mono-tabular text-accent">{project.platform}</div>
          <p className="text-sm sm:text-base text-zinc-200 leading-snug line-clamp-2">
            {project.tagline}
          </p>
        </div>
        <span className="text-xs font-mono-tabular text-zinc-400 shrink-0">Tap to read story</span>
      </div>
    </div>
  );
}

export function ShowcaseSection({ projects, onSelectProject }: ShowcaseSectionProps) {
  const featured = projects.filter((p) => p.status === 'alive').slice(0, 4);
  if (featured.length === 0) return null;

  return (
    <section
      id="featured"
      aria-labelledby="featured-heading"
      className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-20 sm:space-y-32 pointer-events-none"
    >
      <div className="pointer-events-auto bg-black/88 border border-white/10 p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="text-xs font-mono-tabular text-accent">02. Featured Active Systems</div>
          <h2
            id="featured-heading"
            className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-white"
          >
            Alive Orbit
          </h2>
        </div>
        <p className="text-sm text-zinc-300 max-w-md">
          The active builds orbiting the center ring right now — scroll to sweep the 3D scene around
          each spotlight, or tap any project stamp to open its full chronicle.
        </p>
      </div>

      <div className="space-y-24 sm:space-y-36">
        {featured.map((project, idx) => {
          const isEven = idx % 2 === 0;
          const chapterNum = String(idx + 1).padStart(2, '0');
          const stampId = `stamp-path-${project.id}`;

          return (
            <article
              key={project.id}
              className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-8"
            >
              {!isEven && <div className="hidden lg:block lg:col-span-4 pointer-events-none" />}

              <div
                className={`lg:col-span-8 relative group pointer-events-auto ${
                  isEven ? 'lg:pr-8' : 'lg:pl-8'
                }`}
              >
                {/* Exact Jomor-style single-box split Solid + Hollow Knockout Stroke Headline */}
                <div className="relative z-20 flex items-end justify-between gap-4 -mb-4 sm:-mb-7 px-2 sm:px-4">
                  <div className="space-y-1">
                    <div className="inline-flex lg:hidden items-center gap-2 text-xs font-mono-tabular text-zinc-300 bg-black/85 px-2 py-0.5">
                      <span className="text-accent font-semibold">Alive</span>
                      <span aria-hidden="true">·</span>
                      <span>{CREATOR_LABELS[project.creator]}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectProject(project)}
                      className="relative block text-left cursor-pointer ring-accent"
                    >
                      {/* Lower hollow stroke copy occupying identical box */}
                      <h3 className="font-display text-4xl sm:text-6xl lg:text-7xl font-bold uppercase tracking-tight leading-[0.88] text-stroke-accent select-none">
                        {project.name}
                      </h3>
                      {/* Upper solid white half clipped cleanly across middle horizon */}
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 font-display text-4xl sm:text-6xl lg:text-7xl font-bold uppercase tracking-tight leading-[0.88] text-white group-hover:text-accent transition-colors select-none pointer-events-none"
                        style={{ clipPath: 'inset(0 0 44% 0)' }}
                      >
                        {project.name}
                      </span>
                    </button>
                  </div>

                  <span
                    aria-hidden="true"
                    className="font-display text-4xl sm:text-6xl font-bold text-stroke-muted select-none shrink-0"
                  >
                    {chapterNum}
                  </span>
                </div>

                {/* Main Showcase Frame + Vertical Rail + Circular Spinning Stamp */}
                <div className="relative flex items-stretch gap-3 sm:gap-5">
                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    aria-label={`Inspect ${project.name}`}
                    className="w-full text-left cursor-pointer ring-accent"
                  >
                    <ShowcaseVisual project={project} chapterIdx={idx} />
                  </button>

                  <div className="hidden sm:flex flex-col items-center justify-between py-2 shrink-0 bg-black/80 px-1.5">
                    <span className="writing-vertical text-xs font-mono-tabular tracking-widest text-zinc-300 uppercase">
                      Alive · {CREATOR_LABELS[project.creator]}
                    </span>
                    <span className="w-px flex-1 bg-white/15 my-3" aria-hidden="true" />
                    <span className="font-mono-tabular text-xs text-accent">{chapterNum}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    aria-label={`Open ${project.name} story`}
                    className="absolute -bottom-5 right-3 sm:right-12 w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-black border border-accent-soft group-hover:bg-accent group-hover:border-accent flex items-center justify-center cursor-pointer transition-colors duration-200 ring-accent"
                  >
                    <svg
                      viewBox="0 0 100 100"
                      className="w-full h-full animate-spin-slow p-1.5"
                      aria-hidden="true"
                    >
                      <defs>
                        <path
                          id={stampId}
                          d="M 50,50 m -35,0 a 35,35 0 1,1 70,0 a 35,35 0 1,1 -70,0"
                        />
                      </defs>
                      <text className="fill-zinc-300 group-hover:fill-black text-[10px] font-mono-tabular tracking-[0.22em] uppercase transition-colors">
                        <textPath href={`#${stampId}`} startOffset="0%">
                          VIEW PROJECT · EXPLORE ·
                        </textPath>
                      </text>
                    </svg>
                    <ArrowUpRight
                      className="w-5 h-5 text-accent group-hover:text-black absolute transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              {isEven && <div className="hidden lg:block lg:col-span-4 pointer-events-none" />}
            </article>
          );
        })}
      </div>
    </section>
  );
}
