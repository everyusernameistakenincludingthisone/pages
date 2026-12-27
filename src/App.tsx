import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUpRight,
  Layers,
  LayoutGrid,
  List,
  Mountain,
  Plus,
  Search,
  Shuffle,
  Waves,
  X,
} from 'lucide-react';
import { ArchiveCard } from './components/ArchiveCard';
import { FaqSection } from './components/FaqSection';
import { FeaturedShowcase } from './components/FeaturedShowcase';
import { InteractiveTerrain3D } from './components/InteractiveTerrain3D';
import { JesterPortraitCard } from './components/JesterPortraitCard';
import { ProjectEditorModal } from './components/ProjectEditorModal';
import { ProjectModal } from './components/ProjectModal';
import { QrShareModal } from './components/QrShareModal';
import { SettingsPanel } from './components/SettingsPanel';
import { SiteHeader } from './components/SiteHeader';
import {
  AGENT_PROFILE,
  CREATOR_LABELS,
  INITIAL_FAQS,
  INITIAL_PROJECTS,
  computeProjectStats,
  filterProjects,
  type CreatorGroup,
  type FaqItem,
  type ProjectItem,
  type ProjectStatus,
} from './data/projects';
import {
  ACCENT_LIST,
  ACCENT_THEMES,
  DEFAULT_PREFERENCES,
  applyPreferencesToDocument,
  loadPreferences,
  reorderItems,
  savePreferences,
  type CreatorTabId,
  type NavTabId,
  type UserPreferences,
} from './data/theme';
import {
  SURFACE_MODE_LABELS,
  cycleSurfaceMode,
  type ReliefMode,
  type SurfaceMode,
} from './three/terrainMath';
import { parseArchiveImport, serializeArchive } from './utils/archive';

const ARCHIVE_STORAGE_KEY = 'agent69.projects.v2';

function loadInitialArchive(): { projects: ProjectItem[]; faqs: FaqItem[] } {
  if (typeof window === 'undefined') {
    return { projects: INITIAL_PROJECTS, faqs: INITIAL_FAQS };
  }
  try {
    const raw = window.localStorage.getItem(ARCHIVE_STORAGE_KEY);
    if (!raw) return { projects: INITIAL_PROJECTS, faqs: INITIAL_FAQS };
    const parsed = parseArchiveImport(raw);
    if (parsed.ok) {
      return { projects: parsed.projects, faqs: parsed.faqs };
    }
    return { projects: INITIAL_PROJECTS, faqs: INITIAL_FAQS };
  } catch {
    return { projects: INITIAL_PROJECTS, faqs: INITIAL_FAQS };
  }
}

export default function App() {
  const initialArchive = useMemo(() => loadInitialArchive(), []);
  const [projects, setProjects] = useState<ProjectItem[]>(initialArchive.projects);
  const [faqs, setFaqs] = useState<FaqItem[]>(initialArchive.faqs);
  const [preferences, setPreferences] = useState<UserPreferences>(loadPreferences);
  const [creatorFilter, setCreatorFilter] = useState<CreatorGroup | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');
  const [archiveView, setArchiveView] = useState<'grid' | 'index'>('grid');
  const [query, setQuery] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editorState, setEditorState] = useState<{ open: boolean; project: ProjectItem | null }>({
    open: false,
    project: null,
  });
  const [qrOpen, setQrOpen] = useState<boolean>(false);
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [surfaceMode, setSurfaceMode] = useState<SurfaceMode>('blocks');
  const [relief, setRelief] = useState<ReliefMode>('high');
  const [rippleKey, setRippleKey] = useState<number>(0);
  const [dragCreatorIdx, setDragCreatorIdx] = useState<number | null>(null);

  // Sync accent theme CSS vars, independent UI/text scaling, & battery motion class
  useEffect(() => {
    applyPreferencesToDocument(preferences);
    savePreferences(preferences);
  }, [preferences]);

  // Persist user archive edits (projects + FAQs) locally
  useEffect(() => {
    try {
      window.localStorage.setItem(
        ARCHIVE_STORAGE_KEY,
        serializeArchive(projects, preferences, faqs),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [projects, faqs, preferences]);

  // Track normalized scroll progress (0..1)
  useEffect(() => {
    let raf = 0;
    const updateScroll = () => {
      raf = 0;
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1,
      );
      const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      setScrollProgress(Number(progress.toFixed(4)));
    };
    const onScroll = () => {
      if (!raf) {
        raf = window.requestAnimationFrame(updateScroll);
      }
    };
    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  const triggerRipple = useCallback(() => {
    setRippleKey((k) => k + 1);
  }, []);

  const handleCycleSurface = useCallback(() => {
    setSurfaceMode((prev) => cycleSurfaceMode(prev));
    setRippleKey((k) => k + 1);
  }, []);

  const handleToggleRelief = useCallback(() => {
    setRelief((prev) => (prev === 'high' ? 'low' : 'high'));
  }, []);

  const handleRandomProject = useCallback(() => {
    if (projects.length === 0) return;
    const pick = projects[Math.floor(Math.random() * projects.length)];
    setSelectedId(pick.id);
    setRippleKey((k) => k + 1);
  }, [projects]);

  const handleCycleAccent = useCallback(() => {
    setPreferences((prev) => {
      const idx = ACCENT_LIST.findIndex((t) => t.id === prev.accent);
      const next = ACCENT_LIST[(idx + 1) % ACCENT_LIST.length];
      return { ...prev, accent: next.id };
    });
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'Space' && !selectedId && !qrOpen && !editorState.open) {
        e.preventDefault();
        triggerRipple();
      } else if (e.key === 'm' || e.key === 'M') {
        handleCycleSurface();
      } else if (e.key === 'h' || e.key === 'H') {
        handleToggleRelief();
      } else if (e.key === 'c' || e.key === 'C') {
        handleCycleAccent();
      } else if (e.key === 'r' || e.key === 'R') {
        handleRandomProject();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    selectedId,
    qrOpen,
    editorState.open,
    triggerRipple,
    handleCycleSurface,
    handleToggleRelief,
    handleCycleAccent,
    handleRandomProject,
  ]);

  const stats = useMemo(() => computeProjectStats(projects), [projects]);

  const filteredProjects = useMemo(
    () => filterProjects(projects, { creator: creatorFilter, status: statusFilter, query }),
    [projects, creatorFilter, statusFilter, query],
  );

  const selectedIndex = useMemo(
    () => (selectedId ? projects.findIndex((p) => p.id === selectedId) : -1),
    [projects, selectedId],
  );
  const selectedProject = selectedIndex >= 0 ? projects[selectedIndex] : null;

  const handleSelectProject = useCallback((project: ProjectItem) => {
    setSelectedId(project.id);
    setRippleKey((k) => k + 1);
  }, []);

  const handlePrevProject = useCallback(() => {
    if (projects.length === 0 || selectedIndex < 0) return;
    const prevIdx = (selectedIndex - 1 + projects.length) % projects.length;
    setSelectedId(projects[prevIdx].id);
  }, [projects, selectedIndex]);

  const handleNextProject = useCallback(() => {
    if (projects.length === 0 || selectedIndex < 0) return;
    const nextIdx = (selectedIndex + 1) % projects.length;
    setSelectedId(projects[nextIdx].id);
  }, [projects, selectedIndex]);

  const handleSaveProject = useCallback((item: ProjectItem, isNew: boolean) => {
    setProjects((prev) => {
      if (isNew) {
        return [...prev, item];
      }
      return prev.map((p) => (p.id === item.id ? item : p));
    });
    setSelectedId(item.id);
  }, []);

  const handleDeleteProject = useCallback((id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setSelectedId((curr) => (curr === id ? null : curr));
  }, []);

  const handleSaveFaq = useCallback((item: FaqItem, isNew: boolean) => {
    setFaqs((prev) => {
      if (isNew) return [...prev, item];
      return prev.map((f) => (f.id === item.id ? item : f));
    });
  }, []);

  const handleDeleteFaq = useCallback((id: string) => {
    setFaqs((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const handleReorderNav = useCallback((nextOrder: NavTabId[]) => {
    setPreferences((prev) => ({ ...prev, navOrder: nextOrder }));
  }, []);

  const handleReorderCreatorTabs = useCallback((nextOrder: CreatorTabId[]) => {
    setPreferences((prev) => ({ ...prev, creatorTabOrder: nextOrder }));
  }, []);

  const handleQrScanText = useCallback((text: string) => {
    const parsed = parseArchiveImport(text);
    if (parsed.ok) {
      setProjects(parsed.projects);
      setFaqs(parsed.faqs);
      setPreferences(parsed.preferences);
      setQrOpen(false);
    }
  }, []);

  const jumpToArchiveFilter = (creator: CreatorGroup | 'all', status: ProjectStatus | 'all') => {
    setCreatorFilter(creator);
    setStatusFilter(status);
    setQuery('');
    triggerRipple();
    const archiveEl = document.getElementById('archive');
    if (archiveEl) {
      archiveEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleImportArchive = (
    nextProjects: ProjectItem[],
    nextFaqs: FaqItem[],
    nextPrefs: UserPreferences,
  ) => {
    setProjects(nextProjects);
    setFaqs(nextFaqs);
    setPreferences(nextPrefs);
  };

  const handleResetArchive = () => {
    setProjects(INITIAL_PROJECTS);
    setFaqs(INITIAL_FAQS);
    setPreferences(DEFAULT_PREFERENCES);
    setCreatorFilter('all');
    setStatusFilter('all');
    setQuery('');
    setSurfaceMode('blocks');
    setRelief('high');
  };

  const accentHex = ACCENT_THEMES[preferences.accent].hex;
  const orientationClass =
    preferences.orientation === 'portrait' ? 'max-w-xl mx-auto' : 'max-w-7xl mx-auto';
  const archiveGridClass =
    preferences.orientation === 'portrait'
      ? 'grid-cols-1'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div id="top" className="min-h-screen bg-black text-zinc-100 relative overflow-x-clip">
      {/* Full-page interactive 3D topographic terrain & monolith horizon (zero rings, zero orbit, zero scroll trap) */}
      <InteractiveTerrain3D
        projects={projects}
        accent={preferences.accent}
        powerMode={preferences.powerMode}
        scrollProgress={scrollProgress}
        surfaceMode={surfaceMode}
        relief={relief}
        rippleKey={rippleKey}
      />

      <SiteHeader
        navOrder={preferences.navOrder}
        onReorderNav={handleReorderNav}
        onOpenQr={() => setQrOpen(true)}
        scrollProgress={scrollProgress}
      />

      <main className="relative z-10 ui-scaled">
        {/* HERO SECTION — Split brutalist editorial composition over live 3D terrain */}
        <section className="relative pt-24 sm:pt-32 pb-16 sm:pb-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Column: Crisp Typography & Interactive Controls */}
              <div className="lg:col-span-7 space-y-7">
                <div className="text-xs font-mono-tabular text-zinc-400">
                  Personal Archive · {stats.total} Builds · {stats.alive} Alive
                </div>

                <h1 className="font-display font-bold tracking-[-0.035em] leading-[0.98] text-[clamp(2.6rem,6vw,5.25rem)] text-white">
                  Always striving for{' '}
                  <span className="text-accent">perfection.</span>
                </h1>

                <p className="text-base sm:text-lg text-zinc-300 max-w-xl leading-relaxed">
                  I am <strong className="text-white font-semibold">Agent.69</strong> and this is my
                  personal website. History of my builds across{' '}
                  <button
                    type="button"
                    onClick={() => jumpToArchiveFilter('ai', 'all')}
                    className="text-white underline decoration-accent decoration-2 underline-offset-4 hover:text-accent cursor-pointer transition-colors"
                  >
                    AI
                  </button>
                  ,{' '}
                  <button
                    type="button"
                    onClick={() => jumpToArchiveFilter('me', 'all')}
                    className="text-white underline decoration-accent decoration-2 underline-offset-4 hover:text-accent cursor-pointer transition-colors"
                  >
                    Me
                  </button>
                  , and{' '}
                  <button
                    type="button"
                    onClick={() => jumpToArchiveFilter('both', 'all')}
                    className="text-white underline decoration-accent decoration-2 underline-offset-4 hover:text-accent cursor-pointer transition-colors"
                  >
                    Both
                  </button>{' '}
                  — with FAQ, uncensored jokes, rants, and lost files intact.
                </p>

                {/* Primary Actions */}
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="#archive"
                    className="bg-accent px-5 py-3 text-sm font-semibold flex items-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap ring-accent"
                  >
                    <span>Explore Archive</span>
                    <ArrowDown className="w-4 h-4" aria-hidden="true" />
                  </a>

                  <button
                    type="button"
                    onClick={handleRandomProject}
                    className="px-5 py-3 border border-white/20 bg-black/90 hover:border-accent hover:text-accent text-sm font-medium text-white flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap ring-accent"
                  >
                    <Shuffle className="w-4 h-4" aria-hidden="true" />
                    <span>Random Story</span>
                  </button>
                </div>

                {/* Live Interactive 3D Terrain Controls */}
                <div className="pt-2 space-y-3 border-t border-white/10 max-w-xl">
                  <div
                    className="flex flex-wrap items-center gap-2 pt-3"
                    role="group"
                    aria-label="Interactive 3D terrain controls"
                  >
                    <button
                      type="button"
                      onClick={triggerRipple}
                      className="px-3.5 py-2 border border-accent bg-black/90 hover:bg-accent-soft text-xs font-medium text-accent flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ring-accent"
                    >
                      <Waves className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ripple Terrain</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCycleSurface}
                      className="px-3.5 py-2 border border-white/15 bg-black/90 hover:border-accent hover:text-accent text-xs font-medium text-zinc-200 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ring-accent"
                    >
                      <Layers className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                      <span>Surface: {SURFACE_MODE_LABELS[surfaceMode]}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleRelief}
                      aria-pressed={relief === 'high'}
                      className="px-3.5 py-2 border border-white/15 bg-black/90 hover:border-accent hover:text-accent text-xs font-medium text-zinc-200 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ring-accent"
                    >
                      <Mountain className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Relief: {relief === 'high' ? 'High' : 'Low'}</span>
                    </button>
                  </div>

                  {/* Accent Swatches */}
                  <div
                    className="flex flex-wrap items-center gap-2.5"
                    role="group"
                    aria-label="Quick accent color selector"
                  >
                    <span className="text-xs text-zinc-500">Accent</span>
                    {ACCENT_LIST.map((theme) => {
                      const active = preferences.accent === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => {
                            setPreferences((prev) => ({ ...prev, accent: theme.id }));
                            triggerRipple();
                          }}
                          aria-label={`Switch accent to ${theme.label}`}
                          aria-pressed={active}
                          className={`w-5 h-5 cursor-pointer transition-transform duration-150 ring-accent ${
                            active
                              ? 'scale-125 ring-2 ring-white ring-offset-2 ring-offset-black'
                              : 'opacity-70 hover:opacity-100 hover:scale-110'
                          }`}
                          style={{ backgroundColor: theme.hex }}
                        />
                      );
                    })}
                    <span className="text-xs text-zinc-500 hidden sm:inline ml-2 whitespace-nowrap">
                      Space to ripple · M surface · H relief
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: Clean Interactive 3D-Tilt Jester Portrait Plaque */}
              <div className="lg:col-span-5 flex justify-center lg:justify-end">
                <JesterPortraitCard
                  onRipple={triggerRipple}
                  totalBuilds={stats.total}
                  aliveBuilds={stats.alive}
                />
              </div>
            </div>

            {/* Full-Width 4-Column Interactive Stats Strip below the split */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-4">
              <button
                type="button"
                onClick={() => jumpToArchiveFilter('all', 'all')}
                className="text-left p-5 border border-white/10 bg-[#070709]/88 hover:border-accent transition-colors cursor-pointer ring-accent"
              >
                <div className="text-xs text-zinc-400">Total Archived</div>
                <div className="font-display font-mono-tabular text-3xl sm:text-4xl font-bold text-white mt-2">
                  {String(stats.total).padStart(2, '0')}
                </div>
              </button>
              <button
                type="button"
                onClick={() => jumpToArchiveFilter('all', 'alive')}
                className="text-left p-5 border border-white/10 bg-[#070709]/88 hover:border-accent transition-colors cursor-pointer ring-accent"
              >
                <div className="text-xs text-zinc-400">Still Alive</div>
                <div className="font-display font-mono-tabular text-3xl sm:text-4xl font-bold text-accent mt-2">
                  {String(stats.alive).padStart(2, '0')}
                </div>
              </button>
              <button
                type="button"
                onClick={() => jumpToArchiveFilter('all', 'dead')}
                className="text-left p-5 border border-white/10 bg-[#070709]/88 hover:border-accent transition-colors cursor-pointer ring-accent"
              >
                <div className="text-xs text-zinc-400">Killed / Lost</div>
                <div className="font-display font-mono-tabular text-3xl sm:text-4xl font-bold text-zinc-300 mt-2">
                  {String(stats.dead).padStart(2, '0')}
                </div>
              </button>
              <button
                type="button"
                onClick={handleRandomProject}
                className="text-left p-5 border border-white/10 bg-[#070709]/88 hover:border-accent transition-colors cursor-pointer ring-accent"
              >
                <div className="text-xs text-zinc-400">AI / Me / Both</div>
                <div className="font-display font-mono-tabular text-2xl sm:text-3xl font-bold text-white mt-3">
                  {stats.byCreator.ai.total} / {stats.byCreator.me.total} /{' '}
                  {stats.byCreator.both.total}
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* Quiet Editorial Marquee Divider */}
        <div
          aria-hidden="true"
          className="border-y border-white/10 bg-black/94 py-3.5 overflow-hidden select-none"
        >
          <div className="flex whitespace-nowrap animate-marquee text-xs font-mono-tabular tracking-[0.16em] text-zinc-400">
            {Array.from({ length: 2 }).map((_, loopIdx) => (
              <div key={loopIdx} className="flex items-center shrink-0">
                <span className="mx-6 text-white">Agent.69</span>
                <span className="text-accent">/</span>
                <span className="mx-6">Always striving for perfection</span>
                <span className="text-accent">/</span>
                <span className="mx-6">I2P · Reticulum · Freenet · Edge AI</span>
                <span className="text-accent">/</span>
                <span className="mx-6">Kotlin for me · Rust for AI</span>
                <span className="text-accent">/</span>
                <span className="mx-6">Perfection is the key to sex</span>
                <span className="text-accent">/</span>
              </div>
            ))}
          </div>
        </div>

        {/* Active Builds Showcase (3 Alive Builds: Personal website, i2p browser, RC) */}
        <FeaturedShowcase projects={projects} onSelectProject={handleSelectProject} />

        {/* Complete Filterable & Editable Project Archive */}
        <section
          id="archive"
          aria-labelledby="archive-heading"
          className="border-t border-white/10 bg-black/84 py-20 sm:py-28"
        >
          <div className={`px-4 sm:px-6 lg:px-10 space-y-10 ${orientationClass}`}>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <div className="text-xs font-mono-tabular text-accent">02. History of Stuff</div>
                <h2
                  id="archive-heading"
                  className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white"
                >
                  Project Archive
                </h2>
                <p className="text-sm sm:text-[15px] text-zinc-400 leading-relaxed">
                  Every project built by AI, solo, or both. Click any entry to read or edit the full
                  uncensored story.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
                <label className="relative w-full sm:w-64 block">
                  <span className="sr-only">Search archive</span>
                  <Search
                    className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search builds, rants, tech..."
                    className="w-full h-11 bg-[#070709] border border-white/15 focus:border-accent pl-10 pr-9 text-sm text-white placeholder:text-zinc-500 outline-none"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </label>

                <button
                  type="button"
                  onClick={() => setEditorState({ open: true, project: null })}
                  className="h-11 px-4 bg-accent text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ring-accent"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add Project</span>
                </button>
              </div>
            </div>

            {/* Filter & View Toolbar with Drag-Reorderable Creator Tabs */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-y border-white/10 py-4">
              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label="Filter by creator (drag tabs to reorder)"
              >
                {preferences.creatorTabOrder.map((group, idx) => {
                  const active = creatorFilter === group;
                  const label = group === 'all' ? 'All' : CREATOR_LABELS[group];
                  const count = group === 'all' ? stats.total : stats.byCreator[group].total;
                  return (
                    <button
                      key={group}
                      type="button"
                      draggable
                      onDragStart={() => setDragCreatorIdx(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragCreatorIdx !== null && dragCreatorIdx !== idx) {
                          handleReorderCreatorTabs(
                            reorderItems(preferences.creatorTabOrder, dragCreatorIdx, idx),
                          );
                        }
                        setDragCreatorIdx(null);
                      }}
                      onDragEnd={() => setDragCreatorIdx(null)}
                      title="Drag to reorder tab"
                      onClick={() => {
                        setCreatorFilter(group);
                        triggerRipple();
                      }}
                      aria-pressed={active}
                      className={`px-3.5 py-2 text-xs font-medium border cursor-grab active:cursor-grabbing transition-colors whitespace-nowrap ring-accent ${
                        active
                          ? 'border-accent bg-accent-soft text-white'
                          : 'border-white/10 bg-[#070709] text-zinc-400 hover:text-white hover:border-white/30'
                      } ${dragCreatorIdx === idx ? 'opacity-45' : ''}`}
                    >
                      {label} <span className="font-mono-tabular opacity-65">{count}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="flex items-center gap-1 p-1 bg-[#070709] border border-white/10"
                  role="group"
                  aria-label="Filter by status"
                >
                  {(['all', 'alive', 'dead'] as const).map((st) => {
                    const active = statusFilter === st;
                    const label = st === 'all' ? 'All' : st === 'alive' ? 'Alive' : 'Dead';
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          setStatusFilter(st);
                          triggerRipple();
                        }}
                        aria-pressed={active}
                        className={`px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ring-accent ${
                          active ? 'bg-accent font-semibold' : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {/* Grid / Index List Switcher */}
                <div
                  className="flex items-center gap-1 p-1 bg-[#070709] border border-white/10"
                  role="group"
                  aria-label="Archive view layout"
                >
                  <button
                    type="button"
                    onClick={() => setArchiveView('grid')}
                    aria-pressed={archiveView === 'grid'}
                    aria-label="Grid view"
                    className={`p-1.5 cursor-pointer transition-colors ring-accent ${
                      archiveView === 'grid'
                        ? 'bg-white/15 text-white'
                        : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setArchiveView('index')}
                    aria-pressed={archiveView === 'index'}
                    aria-label="Index list view"
                    className={`p-1.5 cursor-pointer transition-colors ring-accent ${
                      archiveView === 'index'
                        ? 'bg-white/15 text-white'
                        : 'text-zinc-500 hover:text-white'
                    }`}
                  >
                    <List className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleRandomProject}
                  className="px-3.5 py-2 border border-white/15 bg-[#070709] hover:border-accent hover:text-accent text-xs font-medium text-zinc-200 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ring-accent"
                >
                  <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Random</span>
                </button>
              </div>
            </div>

            {filteredProjects.length > 0 ? (
              archiveView === 'grid' ? (
                <div className={`grid gap-4 sm:gap-5 ${archiveGridClass}`}>
                  {filteredProjects.map((project) => (
                    <ArchiveCard
                      key={project.id}
                      project={project}
                      onSelect={handleSelectProject}
                    />
                  ))}
                </div>
              ) : (
                <div className="border-t border-white/10 divide-y divide-white/10 bg-[#070709]/88">
                  {filteredProjects.map((project) => {
                    const isAlive = project.status === 'alive';
                    return (
                      <button
                        key={project.id}
                        type="button"
                        onClick={() => handleSelectProject(project)}
                        className="group w-full px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-6 text-left hover:bg-white/[0.04] transition-colors cursor-pointer ring-accent"
                      >
                        <div className="flex items-baseline gap-4 min-w-0">
                          <span className="font-mono-tabular text-xs text-zinc-500 shrink-0 w-6">
                            {String(project.index).padStart(2, '0')}
                          </span>
                          <span className="font-display text-lg font-bold text-white group-hover:text-accent transition-colors truncate">
                            {project.name}
                          </span>
                          <span className="hidden lg:inline text-sm text-zinc-400 truncate max-w-md">
                            {project.tagline}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 text-xs font-mono-tabular text-zinc-400 pl-10 sm:pl-0 shrink-0">
                          <span
                            className={`sm:w-12 sm:text-right ${isAlive ? 'text-accent font-semibold' : 'text-zinc-400'}`}
                          >
                            {isAlive ? 'Alive' : 'Dead'}
                          </span>
                          <span className="hidden sm:inline sm:w-24 sm:text-right">
                            {CREATOR_LABELS[project.creator]}
                          </span>
                          <span className="hidden md:inline md:w-44 md:text-right truncate text-zinc-500">
                            {project.platform}
                          </span>
                          <ArrowUpRight className="w-4 h-4 text-zinc-500 group-hover:text-accent transition-colors" aria-hidden="true" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )
            ) : (
              <div className="border border-white/10 bg-[#070709] p-12 text-center space-y-4">
                <p className="text-sm text-zinc-300">
                  No archive entries match your current filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCreatorFilter('all');
                    setStatusFilter('all');
                    setQuery('');
                  }}
                  className="px-4 py-2 border border-accent text-xs font-medium text-accent hover:bg-accent-soft cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </div>
        </section>

        {/* FAQ Section (Editable & Persisted) */}
        <FaqSection
          faqs={faqs}
          onSaveFaq={handleSaveFaq}
          onDeleteFaq={handleDeleteFaq}
        />

        {/* Settings, User Guide & Specifications */}
        <div className="bg-black/88 px-4 sm:px-6 lg:px-10">
          <div className={orientationClass}>
            <SettingsPanel
              preferences={preferences}
              projects={projects}
              faqs={faqs}
              onChangePreferences={setPreferences}
              onImportArchive={handleImportArchive}
              onResetArchive={handleResetArchive}
            />
          </div>
        </div>

        {/* Closing Manifesto */}
        <section className="border-t border-white/10 bg-black/74 py-20 sm:py-28 px-4 sm:px-6 lg:px-10">
          <div className="max-w-7xl mx-auto flex flex-col items-start gap-6">
            <div className="text-xs font-mono-tabular text-accent">Agent.69 Intro</div>
            <h2 className="font-display font-bold tracking-[-0.03em] text-[clamp(2.2rem,5vw,4.5rem)] leading-[1.02] text-white max-w-3xl">
              Still striving for <span className="text-accent">perfection.</span>
            </h2>
            <p className="text-base text-zinc-300 max-w-2xl leading-relaxed bg-[#070709]/88 border border-white/10 p-6">
              {AGENT_PROFILE.manifesto}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={triggerRipple}
                className="bg-accent px-5 py-3 text-sm font-semibold flex items-center gap-2 cursor-pointer hover:opacity-90 transition-opacity ring-accent"
              >
                <Waves className="w-4 h-4" aria-hidden="true" />
                <span>Ripple Terrain</span>
              </button>
              <button
                type="button"
                onClick={handleCycleSurface}
                className="px-4 py-3 border border-white/20 bg-black/90 hover:border-accent hover:text-accent text-sm font-medium text-white flex items-center gap-2 cursor-pointer transition-colors ring-accent"
              >
                <Layers className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Surface: {SURFACE_MODE_LABELS[surfaceMode]}</span>
              </button>
              <button
                type="button"
                onClick={() => setQrOpen(true)}
                className="px-4 py-3 border border-white/20 bg-black/90 hover:border-accent hover:text-accent text-sm font-medium text-zinc-200 cursor-pointer transition-colors ring-accent"
              >
                Share QR
              </button>
            </div>
          </div>
        </section>

        <footer className="border-t border-white/10 bg-black py-8 px-4 sm:px-6 lg:px-10">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-400">
            <div className="flex items-center gap-2.5">
              <img
                src={AGENT_PROFILE.iconPath}
                alt=""
                className="w-5 h-5 object-contain"
                aria-hidden="true"
                referrerPolicy="no-referrer"
              />
              <span className="text-zinc-200 font-semibold">Agent.69</span>
              <span aria-hidden="true">·</span>
              <span>Static GitHub Pages Archive</span>
            </div>
            <a href="#top" className="hover:text-accent transition-colors ring-accent">
              Back to top ↑
            </a>
          </div>
        </footer>
      </main>

      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedId(null)}
        onPrev={handlePrevProject}
        onNext={handleNextProject}
        onEdit={(p) => {
          setSelectedId(null);
          setEditorState({ open: true, project: p });
        }}
      />

      <ProjectEditorModal
        open={editorState.open}
        initialProject={editorState.project}
        nextIndex={projects.reduce((max, p) => Math.max(max, p.index), 0) + 1}
        onClose={() => setEditorState({ open: false, project: null })}
        onSave={handleSaveProject}
        onDelete={handleDeleteProject}
      />

      <QrShareModal
        open={qrOpen}
        accentHex={accentHex}
        onClose={() => setQrOpen(false)}
        onScanText={handleQrScanText}
      />
    </div>
  );
}
