import { useEffect } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Pencil, X } from 'lucide-react';
import { CREATOR_LABELS, type ProjectItem } from '../data/projects';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onEdit?: (project: ProjectItem) => void;
}

export function ProjectModal({ project, onClose, onPrev, onNext, onEdit }: ProjectModalProps) {
  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onPrev();
      if (e.key === 'ArrowRight') onNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, onClose, onPrev, onNext]);

  if (!project) return null;

  const isAlive = project.status === 'alive';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/88 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#09090b] border border-white/15 p-6 sm:p-8 max-h-[88vh] overflow-y-auto space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar with consistent Back + Edit + Close */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-zinc-300 hover:text-accent flex items-center gap-1.5 cursor-pointer py-1.5 px-2 -ml-2 ring-accent"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Archive</span>
          </button>

          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(project)}
                className="text-xs font-medium text-zinc-300 hover:text-accent border border-white/15 hover:border-accent px-3 py-1.5 flex items-center gap-1.5 cursor-pointer ring-accent"
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Edit</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${project.name} details`}
              className="text-zinc-400 hover:text-white p-2 cursor-pointer ring-accent"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Metadata line (zero pills) */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 font-mono-tabular">
            <span className={isAlive ? 'text-accent font-semibold' : 'text-zinc-300 font-medium'}>
              {isAlive ? 'Alive' : 'Dead'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{CREATOR_LABELS[project.creator]}</span>
            <span aria-hidden="true">·</span>
            <span>{project.platform}</span>
            <span aria-hidden="true">·</span>
            <span>Entry {String(project.index).padStart(2, '0')}</span>
          </div>

          <h2 id="project-modal-title" className="font-display text-2xl sm:text-3xl font-bold text-white">
            {project.name}
          </h2>
        </div>

        {/* Full uncensored story */}
        <div className="space-y-4">
          <p className="text-base text-zinc-200 leading-relaxed whitespace-pre-line">
            {project.description}
          </p>

          {project.causeOfDeath && (
            <div className="bg-black border border-white/10 p-4 space-y-1">
              <div className="text-xs font-medium text-zinc-400">Cause of death</div>
              <div className="text-sm text-zinc-200">{project.causeOfDeath}</div>
            </div>
          )}
        </div>

        {/* Step through entries */}
        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onPrev}
            className="px-4 py-2 text-xs font-medium text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-white/10 flex items-center gap-1.5 cursor-pointer ring-accent"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span>Previous</span>
          </button>

          <button
            type="button"
            onClick={onNext}
            className="px-4 py-2 text-xs font-medium text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-white/10 flex items-center gap-1.5 cursor-pointer ring-accent"
          >
            <span>Next</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
