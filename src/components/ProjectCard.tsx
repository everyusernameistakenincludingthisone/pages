import { ArrowUpRight } from 'lucide-react';
import { CREATOR_LABELS, type ProjectItem } from '../data/projects';

interface ProjectCardProps {
  project: ProjectItem;
  onSelect: (project: ProjectItem) => void;
}

export function ProjectCard({ project, onSelect }: ProjectCardProps) {
  const isAlive = project.status === 'alive';

  return (
    <button
      type="button"
      onClick={() => onSelect(project)}
      className="group text-left w-full h-full bg-zinc-950/90 border border-white/12 hover:border-accent-soft p-5 flex flex-col justify-between gap-4 transition-[transform,border-color] duration-150 hover:-translate-y-1 cursor-pointer ring-accent"
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-zinc-400 min-w-0">
            <span className={isAlive ? 'text-accent font-semibold' : 'text-zinc-400 font-medium'}>
              {isAlive ? 'Alive' : 'Dead'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{CREATOR_LABELS[project.creator]}</span>
          </div>
          <span className="font-mono-tabular text-zinc-500 shrink-0">
            {String(project.index).padStart(2, '0')}
          </span>
        </div>

        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-lg font-semibold text-white group-hover:text-accent transition-colors">
            {project.name}
          </h3>
          <ArrowUpRight
            className="w-4 h-4 text-zinc-500 group-hover:text-accent shrink-0 mt-1 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </div>

        <p className="text-sm text-zinc-300 leading-relaxed line-clamp-3">
          {project.tagline}
        </p>
      </div>

      <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2 text-xs text-zinc-400">
        <span className="truncate">{project.platform}</span>
        <span className="text-zinc-300 group-hover:text-accent whitespace-nowrap shrink-0">
          Read full entry
        </span>
      </div>
    </button>
  );
}
