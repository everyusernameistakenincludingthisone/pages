import { useState, type MouseEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CREATOR_LABELS, type ProjectItem } from '../data/projects';

import personalSiteImg from '../assets/images/showcase_archive_monolith_1798326710487.jpg';
import i2pBrowserImg from '../assets/images/showcase_i2p_browser_1798298314875.jpg';
import freesurfImg from '../assets/images/showcase_freesurf_1798298315613.jpg';
import rcControllerImg from '../assets/images/showcase_rc_controller_1798298316672.jpg';

const SHOWCASE_ARTWORK: Record<string, { src: string; alt: string }> = {
  'personal-website': {
    src: personalSiteImg,
    alt: 'Stepped matte black basalt and brushed concrete monolith slabs lit by sharp raking light',
  },
  'i2p-browser': {
    src: i2pBrowserImg,
    alt: 'Stacked smoked glass security layers inside a black steel vault refracting an optical beam',
  },
  freesurf: {
    src: freesurfImg,
    alt: 'Abyssal black basalt canyon crossed by glowing optical fiber filaments over dark water',
  },
  rc: {
    src: rcControllerImg,
    alt: 'Machined matte black rotary controller dial and brushed carbon haptic surface',
  },
};

interface FeaturedShowcaseProps {
  projects: readonly ProjectItem[];
  onSelectProject: (project: ProjectItem) => void;
}

interface FeaturedCardProps {
  project: ProjectItem;
  index: number;
  featuredWide?: boolean;
  onSelect: () => void;
}

function FeaturedCard({ project, index, featuredWide, onSelect }: FeaturedCardProps) {
  const [tilt, setTilt] = useState<{ rx: number; ry: number; active: boolean }>({
    rx: 0,
    ry: 0,
    active: false,
  });

  const artwork = SHOWCASE_ARTWORK[project.id] ?? {
    src: personalSiteImg,
    alt: `${project.name} architectural artwork`,
  };

  const handleMouseMove = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 4.5, ry: px * 5.5, active: true });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, active: false });
  };

  return (
    <button
      type="button"
      onClick={onSelect}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-label={`Read full story for ${project.name}`}
      className={`group relative w-full text-left bg-[#111114]/92 border border-white/10 hover:border-accent flex flex-col overflow-hidden cursor-pointer transition-colors duration-200 ring-accent ${
        featuredWide ? 'md:col-span-2 lg:flex-row lg:items-stretch' : ''
      }`}
      style={{
        transform: tilt.active
          ? `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
          : 'perspective(1100px) rotateX(0deg) rotateY(0deg)',
        transition: tilt.active
          ? 'transform 90ms ease-out, border-color 180ms ease'
          : 'transform 400ms cubic-bezier(0.16, 1, 0.3, 1), border-color 180ms ease',
      }}
    >
      {/* Image frame */}
      <div
        className={`relative overflow-hidden bg-zinc-950 shrink-0 ${
          featuredWide ? 'aspect-[16/10] lg:aspect-auto lg:w-[58%]' : 'aspect-[16/10] w-full'
        }`}
      >
        <img
          src={artwork.src}
          alt={artwork.alt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent"
        />
      </div>

      {/* Editorial text column */}
      <div className="flex-1 p-6 sm:p-8 flex flex-col justify-between gap-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono-tabular text-zinc-400">
            <span className="text-accent font-medium">{String(index + 1).padStart(2, '0')}</span>
            <span aria-hidden="true">/</span>
            <span>{project.status === 'alive' ? 'Alive' : 'Dead'}</span>
            <span aria-hidden="true">·</span>
            <span>{CREATOR_LABELS[project.creator]}</span>
          </div>

          <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white group-hover:text-accent transition-colors">
            {project.name}
          </h3>

          <p className="text-sm sm:text-[15px] text-zinc-300 leading-relaxed max-w-xl">
            {project.description.length > 165
              ? `${project.description.slice(0, 165).trim()}...`
              : project.description}
          </p>
        </div>

        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4 text-xs font-mono-tabular text-zinc-400">
          <span className="truncate">{project.platform}</span>
          <span className="text-white group-hover:text-accent flex items-center gap-1 shrink-0 transition-colors">
            <span>Read story</span>
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
          </span>
        </div>
      </div>
    </button>
  );
}

export function FeaturedShowcase({ projects, onSelectProject }: FeaturedShowcaseProps) {
  const aliveProjects = projects.filter((p) => p.status === 'alive');
  if (aliveProjects.length === 0) return null;

  return (
    <section
      id="featured"
      aria-labelledby="featured-heading"
      className="border-t border-white/10 bg-black/78 py-20 sm:py-28"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="text-xs font-mono-tabular text-accent">01. Active Builds</div>
            <h2
              id="featured-heading"
              className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white"
            >
              Still alive.
            </h2>
          </div>
          <p className="text-sm sm:text-[15px] text-zinc-400 max-w-md leading-relaxed">
            {aliveProjects.length === 1
              ? 'The single build still standing.'
              : `The ${aliveProjects.length} builds that survived perfectionism, broken libraries, and lost Parrot OS files.`}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {aliveProjects.map((project, idx) => (
            <FeaturedCard
              key={project.id}
              project={project}
              index={idx}
              featuredWide={idx === 0}
              onSelect={() => onSelectProject(project)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
