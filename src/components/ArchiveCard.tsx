import { useState, type MouseEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CREATOR_LABELS, type ProjectItem } from '../data/projects';

interface ArchiveCardProps {
  project: ProjectItem;
  onSelect: (project: ProjectItem) => void;
}

export function ArchiveCard({ project, onSelect }: ArchiveCardProps) {
  const isAlive = project.status === 'alive';
  const [tilt, setTilt] = useState<{ rx: number; ry: number; gx: number; gy: number; active: boolean }>({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
    active: false,
  });

  const handleMouseMove = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 5.5,
      ry: (px - 0.5) * 6.5,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <button
      type="button"
      onClick={() => onSelect(project)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="group relative w-full h-full text-left bg-[#111114]/92 border border-white/10 hover:border-accent p-6 flex flex-col justify-between gap-6 cursor-pointer transition-colors duration-200 overflow-hidden ring-accent"
      style={{
        transform: tilt.active
          ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-2px)`
          : 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0)',
        transition: tilt.active
          ? 'transform 90ms ease-out, border-color 180ms ease'
          : 'transform 340ms cubic-bezier(0.16, 1, 0.3, 1), border-color 180ms ease',
      }}
    >
      {/* Subtle angled light wash tracking pointer (zero circular glow blobs) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
        style={{
          background: `linear-gradient(135deg, transparent 25%, rgba(var(--accent-rgb), 0.1) ${tilt.gx}%, transparent 80%)`,
        }}
      />

      <div className="relative z-10 space-y-3">
        <div className="flex items-center justify-between gap-3 text-xs font-mono-tabular">
          <div className="flex items-center gap-2 min-w-0 truncate text-zinc-400">
            <span className={isAlive ? 'text-accent font-semibold' : 'text-zinc-400'}>
              {isAlive ? 'Alive' : 'Dead'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{CREATOR_LABELS[project.creator]}</span>
          </div>
          <span className="text-zinc-500 shrink-0">{String(project.index).padStart(2, '0')}</span>
        </div>

        <h3 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white group-hover:text-accent transition-colors leading-tight">
          {project.name}
        </h3>

        <p className="text-sm text-zinc-400 leading-relaxed line-clamp-3">{project.tagline}</p>
      </div>

      <div className="relative z-10 pt-4 border-t border-white/10 flex items-center justify-between gap-3 text-xs font-mono-tabular text-zinc-400">
        <span className="truncate">{project.platform}</span>
        <span className="text-zinc-200 group-hover:text-accent flex items-center gap-1 shrink-0 transition-colors">
          <span>Read</span>
          <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
        </span>
      </div>
    </button>
  );
}
