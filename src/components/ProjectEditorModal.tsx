import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  CREATOR_LABELS,
  type CreatorGroup,
  type ProjectItem,
  type ProjectStatus,
} from '../data/projects';

interface ProjectEditorModalProps {
  open: boolean;
  initialProject: ProjectItem | null;
  nextIndex: number;
  onClose: () => void;
  onSave: (project: ProjectItem, isNew: boolean) => void;
  onDelete?: (id: string) => void;
}

export function ProjectEditorModal({
  open,
  initialProject,
  nextIndex,
  onClose,
  onSave,
  onDelete,
}: ProjectEditorModalProps) {
  const isNew = !initialProject;
  const [name, setName] = useState('');
  const [creator, setCreator] = useState<CreatorGroup>('ai');
  const [status, setStatus] = useState<ProjectStatus>('alive');
  const [platform, setPlatform] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [causeOfDeath, setCauseOfDeath] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialProject) {
      setName(initialProject.name);
      setCreator(initialProject.creator);
      setStatus(initialProject.status);
      setPlatform(initialProject.platform);
      setTagline(initialProject.tagline);
      setDescription(initialProject.description);
      setCauseOfDeath(initialProject.causeOfDeath ?? '');
    } else {
      setName('');
      setCreator('ai');
      setStatus('alive');
      setPlatform('Android · Kotlin');
      setTagline('');
      setDescription('');
      setCauseOfDeath('');
    }
  }, [open, initialProject]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedDesc = description.trim();
    if (!trimmedName || !trimmedDesc) {
      setError('Project name and full description are required.');
      return;
    }
    const slug =
      initialProject?.id ??
      `${trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project'}-${Date.now().toString(36)}`;
    onSave(
      {
        id: slug,
        index: initialProject?.index ?? nextIndex,
        name: trimmedName,
        creator,
        status,
        platform: platform.trim() || 'Cross-Platform',
        tagline: tagline.trim() || trimmedDesc.slice(0, 100),
        description: trimmedDesc,
        causeOfDeath: status === 'dead' && causeOfDeath.trim() ? causeOfDeath.trim() : undefined,
      },
      isNew,
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/88 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-editor-title"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[#09090b] border border-white/15 p-6 sm:p-7 max-h-[90vh] overflow-y-auto space-y-5"
      >
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
          <h2 id="project-editor-title" className="font-display text-xl font-bold text-white">
            {isNew ? 'Add Project Entry' : `Edit ${initialProject.name}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project editor"
            className="text-zinc-400 hover:text-white p-1 cursor-pointer ring-accent"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs text-zinc-400">Name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Project name"
              className="w-full h-11 bg-black border border-white/15 focus:border-accent px-3.5 text-sm text-white outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs text-zinc-400">Platform / Tech</span>
            <input
              type="text"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              placeholder="e.g. Android · Kotlin"
              className="w-full h-11 bg-black border border-white/15 focus:border-accent px-3.5 text-sm text-white outline-none"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <span className="text-xs text-zinc-400 block">Creator</span>
            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Creator category">
              {(['ai', 'me', 'both'] as const).map((group) => (
                <button
                  key={group}
                  type="button"
                  onClick={() => setCreator(group)}
                  aria-pressed={creator === group}
                  className={`py-2 text-xs font-medium border cursor-pointer transition-colors ${
                    creator === group
                      ? 'border-accent bg-accent-soft text-white'
                      : 'border-white/10 bg-black text-zinc-400 hover:text-white'
                  }`}
                >
                  {CREATOR_LABELS[group].replace('Made by ', '')}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs text-zinc-400 block">Status</span>
            <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Project status">
              {(['alive', 'dead'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatus(st)}
                  aria-pressed={status === st}
                  className={`py-2 text-xs font-medium border cursor-pointer transition-colors ${
                    status === st
                      ? 'border-accent bg-accent-soft text-white'
                      : 'border-white/10 bg-black text-zinc-400 hover:text-white'
                  }`}
                >
                  {st === 'alive' ? 'Alive' : 'Dead'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs text-zinc-400">Short Tagline</span>
          <input
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="One-line summary shown on cards"
            className="w-full h-11 bg-black border border-white/15 focus:border-accent px-3.5 text-sm text-white outline-none"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs text-zinc-400">Full Description</span>
          <textarea
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Full story, jokes, rants..."
            className="w-full bg-black border border-white/15 focus:border-accent p-3.5 text-sm text-white outline-none leading-relaxed resize-y"
          />
        </label>

        {status === 'dead' && (
          <label className="block space-y-1.5">
            <span className="text-xs text-zinc-400">Cause of Death</span>
            <input
              type="text"
              value={causeOfDeath}
              onChange={(e) => setCauseOfDeath(e.target.value)}
              placeholder="Why was it killed or abandoned?"
              className="w-full h-11 bg-black border border-white/15 focus:border-accent px-3.5 text-sm text-white outline-none"
            />
          </label>
        )}

        {error && (
          <p role="alert" className="text-xs text-red-400">
            {error}
          </p>
        )}

        <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
          {!isNew && onDelete ? (
            <button
              type="button"
              onClick={() => {
                onDelete(initialProject.id);
                onClose();
              }}
              className="px-3.5 py-2 text-xs font-medium text-red-400 border border-red-500/30 hover:bg-red-500/10 flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Delete</span>
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-zinc-300 border border-white/15 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-accent px-5 py-2 text-xs font-semibold cursor-pointer ring-accent"
            >
              {isNew ? 'Add Project' : 'Save Changes'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
