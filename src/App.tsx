import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  Compass,
  Flame,
  Orbit,
  Search,
  Shuffle,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { ArchiveCard } from './components/ArchiveCard';
import { FeaturedShowcase } from './components/FeaturedShowcase';
import { OrbitalStage3D } from './components/OrbitalStage3D';
import { ProjectModal } from './components/ProjectModal';
import { QrShareModal } from './components/QrShareModal';
import { ScrambleText } from './components/ScrambleText';
import { SettingsPanel } from './components/SettingsPanel';
import { SiteHeader } from './components/SiteHeader';
import { SparkOverlay } from './components/SparkOverlay';
import {
  SWARM_MODE_LABELS,
  cycleSwarmMode,
  type SwarmMode,
} from './three/swarmMath';
import {
  AGENT_PROFILE,
  CREATOR_LABELS,
  INITIAL_PROJECTS,
  computeProjectStats,
  filterProjects,
  type CreatorGroup,
  type ProjectItem,
  type ProjectStatus,
} from './data/projects';
import {
  ACCENT_LIST,
  ACCENT_THEMES,
  DEFAULT_PREFERENCES,
  applyAccentToDocument,
  loadPreferences,
  savePreferences,
  type UserPreferences,
} from './data/theme';

const PROJECTS_STORAGE_KEY = 'agent69.projects.v1';

function loadStoredProjects(): ProjectItem[] {
  if (typeof window === 'undefined') return INITIAL_PROJECTS;
  try {
    const raw = window.localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return INITIAL_PROJECTS;
    const parsed = JSON.parse(raw) as ProjectItem[];
    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.id && parsed[0]?.name) {
      return parsed;
    }
    return INITIAL_PROJECTS;
  } catch {
    return INITIAL_PROJECTS;
  }
}

export default function App() {
  const [projects, setProjects] = useState<ProjectItem[]>(loadStoredProjects);
  const [preferences, setPreferences] = useState<UserPreferences>(loadPreferences);
  const [creatorFilter, setCreatorFilter] = useState<CreatorGroup | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');
  const [query, setQuery] = useState<string>('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [qrOpen, setQrOpen] = useState<boolean>(false);
  const [orbitMode, setOrbitMode] = useState<boolean>(false);
  const [scrollStage, setScrollStage] = useState<number>(0);
  const [swarmMode, setSwarmMode] = useState<SwarmMode>('orbit');
  const [overdrive, setOverdrive] = useState<boolean>(false);
  const [pulseKey, setPulseKey] = useState<number>(0);
  const [headlineScrambleKey, setHeadlineScrambleKey] = useState<number>(0);

  // Sync accent theme CSS vars & battery-mode motion class
  useEffect(() => {
    applyAccentToDocument(preferences.accent);
    savePreferences(preferences);
    document.documentElement.classList.toggle('reduce-motion', preferences.powerMode === 'battery');
  }, [preferences]);

  // Persist user-imported archive edits locally
  useEffect(() => {
    try {
      window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // Ignore storage quota errors
    }
  }, [projects]);

  // Lock body scroll inside full-screen 3D Orbit mode
  useEffect(() => {
    if (!orbitMode) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [orbitMode]);

  // Lightweight scroll choreography driving the 3D astrolabe depth pull-back
  useEffect(() => {
    let raf = 0;
    const updateScroll = () => {
      raf = 0;
      const vh = Math.max(window.innerHeight, 500);
      const stage = Math.max(0, window.scrollY / vh);
      setScrollStage(Number(stage.toFixed(2)));
    };
    const onScroll = () => {
      if (!raf) {
        raf = window.requestAnimationFrame(updateScroll);
      }
    };
    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  const triggerPulse = useCallback(() => {
    setPulseKey((k) => k + 1);
    setHeadlineScrambleKey((k) => k + 1);
  }, []);

  const handleCycleSwarm = useCallback(() => {
    setSwarmMode((prev) => cycleSwarmMode(prev));
    setHeadlineScrambleKey((k) => k + 1);
  }, []);

  const handleToggleOverdrive = useCallback(() => {
    setOverdrive((prev) => !prev);
    setPulseKey((k) => k + 1);
    setHeadlineScrambleKey((k) => k + 1);
  }, []);

  const handleRandomProject = useCallback(() => {
    if (projects.length === 0) return;
    const pick = projects[Math.floor(Math.random() * projects.length)];
    setSelectedId(pick.id);
    setPulseKey((k) => k + 1);
  }, [projects]);

  const handleCycleAccent = useCallback(() => {
    setPreferences((prev) => {
      const idx = ACCENT_LIST.findIndex((t) => t.id === prev.accent);
      const next = ACCENT_LIST[(idx + 1) % ACCENT_LIST.length];
      return { ...prev, accent: next.id };
    });
  }, []);

  // Fun interactive keyboard shortcuts (Space = Shockwave, O = Orbit, X = Overdrive, C = Color, R = Random)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'Space' && !selectedId && !qrOpen) {
        e.preventDefault();
        triggerPulse();
      } else if (e.key === 'o' || e.key === 'O') {
        setOrbitMode((prev) => !prev);
      } else if (e.key === 'x' || e.key === 'X') {
        handleToggleOverdrive();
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
    triggerPulse,
    handleToggleOverdrive,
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

  const handleJumpCreator = (creator: CreatorGroup) => {
    setCreatorFilter(creator);
    setStatusFilter('all');
    setQuery('');
    const archiveEl = document.getElementById('archive');
    if (archiveEl) {
      archiveEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleImportArchive = (nextProjects: ProjectItem[], nextPrefs: UserPreferences) => {
    setProjects(nextProjects);
    setPreferences(nextPrefs);
  };

  const handleResetArchive = () => {
    setProjects(INITIAL_PROJECTS);
    setPreferences(DEFAULT_PREFERENCES);
    setCreatorFilter('all');
    setStatusFilter('all');
    setQuery('');
  };

  const accentHex = ACCENT_THEMES[preferences.accent].hex;
  const orientationClass =
    preferences.orientation === 'portrait'
      ? 'max-w-xl mx-auto'
      : preferences.orientation === 'landscape'
        ? 'max-w-7xl mx-auto'
        : 'max-w-7xl mx-auto';

  const archiveGridClass =
    preferences.orientation === 'portrait'
      ? 'grid-cols-1'
      : preferences.orientation === 'landscape'
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div id="top" className="min-h-screen bg-black text-zinc-100 relative overflow-x-clip">
      {/* Non-blocking cursor spark trails & tap ripples everywhere on site */}
      <SparkOverlay
        accentHex={accentHex}
        enabled={preferences.powerMode !== 'battery'}
        overdrive={overdrive}
        burstKey={pulseKey}
      />

      {/* Unobstructed full-viewport 3D Gyroscopic Jester Astrolabe & 320-Drone Swarm */}
      <OrbitalStage3D
        projects={projects}
        accent={preferences.accent}
        powerMode={preferences.powerMode}
        orbitMode={orbitMode}
        scrollStage={scrollStage}
        swarmMode={swarmMode}
        overdrive={overdrive}
        pulseKey={pulseKey}
        onSwarmModeChange={setSwarmMode}
        onToggleOverdrive={handleToggleOverdrive}
        onPulse={triggerPulse}
        onSelectProject={handleSelectProject}
        onExitOrbitMode={() => setOrbitMode(false)}
      />

      {/* Minimal Top Bar — hidden while inside full-screen 3D Orbit mode */}
      {!orbitMode && (
        <SiteHeader onOpenQr={() => setQrOpen(true)} onEnterOrbit={() => setOrbitMode(true)} />
      )}

      {/* Main Editorial Content — pointer-events-none on transparent wrappers lets users orbit open 3D space immediately */}
      <main
        className={`relative z-10 transition-opacity duration-300 ${
          orbitMode ? 'opacity-0 pointer-events-none select-none' : 'opacity-100 pointer-events-none'
        }`}
        aria-hidden={orbitMode}
      >
        {/* HERO SECTION — Jomor-inspired massive typography + open unobstructed 3D astrolabe stage */}
        <section className="relative min-h-[100svh] pt-20 sm:pt-24 pb-8 sm:pb-12 flex flex-col justify-between">
          {/* Subtle desktop readability gradient under left typography — zero pointer blocking */}
          <div
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute inset-y-0 left-0 w-[48%] bg-gradient-to-r from-black/82 via-black/45 to-transparent -z-10"
          />

          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-10 flex-1 flex flex-col lg:justify-center">
            <div className="max-w-2xl space-y-5 sm:space-y-7 pt-2 sm:pt-0">
              {/* Quiet eyebrow */}
              <div className="inline-flex items-center gap-2.5 text-[10px] sm:text-xs font-mono-tabular uppercase tracking-[0.2em] text-zinc-400">
                <span className="w-6 h-px bg-accent shrink-0" aria-hidden="true" />
                <span>Personal Archive · {stats.total} Builds · {stats.alive} Alive</span>
              </div>

              {/* Massive Uppercase Editorial Display Headline with cyber-decode hover scramble */}
              <h1 className="font-display font-bold uppercase text-[clamp(2.35rem,7.2vw,6.1rem)] leading-[0.89] tracking-[-0.03em] text-white pointer-events-auto select-none">
                <span className="block">
                  <ScrambleText text="Always" triggerKey={headlineScrambleKey} />
                </span>
                <span className="block text-stroke-white">
                  <ScrambleText text="Thriving" triggerKey={headlineScrambleKey} />
                </span>
                <span className="block">
                  For{' '}
                  <span className="text-accent">
                    <ScrambleText text="Perfection" triggerKey={headlineScrambleKey} />
                  </span>
                </span>
              </h1>

              {/* Short bio with Jomor-style inline underlined links */}
              <p className="text-sm sm:text-base lg:text-lg text-zinc-300 max-w-lg leading-relaxed pointer-events-auto">
                I am <strong className="text-white font-semibold">Agent.69</strong>. History of my
                builds across{' '}
                <button
                  type="button"
                  onClick={() => handleJumpCreator('ai')}
                  className="text-white underline decoration-accent decoration-2 underline-offset-4 hover:text-accent cursor-pointer transition-colors"
                >
                  AI
                </button>
                ,{' '}
                <button
                  type="button"
                  onClick={() => handleJumpCreator('me')}
                  className="text-white underline decoration-accent decoration-2 underline-offset-4 hover:text-accent cursor-pointer transition-colors"
                >
                  Me
                </button>
                , and{' '}
                <button
                  type="button"
                  onClick={() => handleJumpCreator('both')}
                  className="text-white underline decoration-accent decoration-2 underline-offset-4 hover:text-accent cursor-pointer transition-colors"
                >
                  Both
                </button>{' '}
                — uncensored jokes, rants, and lost files intact.
              </p>

              {/* Primary + Secondary CTAs */}
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pointer-events-auto">
                <a
                  href="#archive"
                  className="bg-accent px-5 py-3 text-xs font-mono-tabular font-bold uppercase tracking-[0.14em] flex items-center gap-2 hover:opacity-90 transition-opacity ring-accent"
                >
                  <span>Explore Archive</span>
                  <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() => setOrbitMode(true)}
                  className="px-5 py-3 border border-white/25 bg-black/85 hover:border-accent hover:text-accent text-xs font-mono-tabular font-semibold uppercase tracking-[0.14em] text-white flex items-center gap-2 cursor-pointer transition-colors ring-accent"
                >
                  <Orbit className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>3D Orbit</span>
                </button>
              </div>

              {/* Interactive Live Swarm Playground Bar — safe for Android scrolling! */}
              <div
                className="flex flex-wrap items-center gap-2 pointer-events-auto"
                role="group"
                aria-label="Live swarm controls"
              >
                <button
                  type="button"
                  onClick={triggerPulse}
                  className="px-3 py-1.5 border border-accent bg-black/85 hover:bg-accent-soft text-[11px] font-mono-tabular font-semibold uppercase tracking-wider text-accent flex items-center gap-1.5 cursor-pointer transition-colors ring-accent"
                >
                  <Zap className="w-3 h-3" aria-hidden="true" />
                  <span>Blast</span>
                </button>

                <button
                  type="button"
                  onClick={handleCycleSwarm}
                  className="px-3 py-1.5 border border-white/20 bg-black/85 hover:border-accent hover:text-accent text-[11px] font-mono-tabular font-semibold uppercase tracking-wider text-zinc-200 flex items-center gap-1.5 cursor-pointer transition-colors ring-accent"
                >
                  <Sparkles className="w-3 h-3 text-accent" aria-hidden="true" />
                  <span>Swarm: {SWARM_MODE_LABELS[swarmMode]}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleOverdrive}
                  aria-pressed={overdrive}
                  className={`px-3 py-1.5 border text-[11px] font-mono-tabular font-semibold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors ring-accent ${
                    overdrive
                      ? 'border-white bg-accent'
                      : 'border-white/20 bg-black/85 text-zinc-200 hover:border-accent hover:text-accent'
                  }`}
                >
                  <Flame className="w-3 h-3" aria-hidden="true" />
                  <span>Overdrive</span>
                </button>
              </div>

              {/* Compact 6-Accent Live Theme Swatches */}
              <div
                className="flex items-center gap-2 pointer-events-auto pt-1"
                role="group"
                aria-label="Quick accent theme selector"
              >
                <span className="text-[10px] font-mono-tabular uppercase tracking-[0.18em] text-zinc-500 mr-1">
                  Tint
                </span>
                {ACCENT_LIST.map((theme) => {
                  const active = preferences.accent === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => setPreferences((prev) => ({ ...prev, accent: theme.id }))}
                      aria-label={`Switch accent to ${theme.label}`}
                      aria-pressed={active}
                      className={`w-5 h-5 cursor-pointer transition-transform duration-150 ring-accent ${
                        active
                          ? 'scale-125 ring-2 ring-white ring-offset-2 ring-offset-black'
                          : 'opacity-75 hover:opacity-100 hover:scale-110'
                      }`}
                      style={{ backgroundColor: theme.hex }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Dedicated open viewport area on mobile so the 3D astrolabe shines cleanly beneath the headline */}
            <div className="h-[315px] sm:h-[350px] lg:hidden" aria-hidden="true" />
          </div>

          {/* Bottom Hero Rail: Subtle orbit hint + manifesto whisper + scroll indicator */}
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-10 pt-4 flex items-end justify-between gap-6">
            <div className="space-y-1.5 max-w-md">
              <div className="flex items-center gap-2 text-[11px] font-mono-tabular uppercase tracking-[0.16em] text-zinc-400">
                <Compass className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">
                  Drag to orbit · Space to blast · X Overdrive · R Random
                </span>
                <span className="sm:hidden">Swipe to scroll · Tap 3D Orbit to spin</span>
              </div>
              <p className="text-[11px] sm:text-xs text-zinc-500 leading-relaxed hidden sm:block">
                &ldquo;Perfection is the key to sex. I love perfection; I wonder when I am gonna
                get my perfect woman.&rdquo;
              </p>
            </div>

            <div className="flex flex-col items-center gap-2 shrink-0" aria-hidden="true">
              <span className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                Scroll
              </span>
              <span className="w-px h-10 bg-accent animate-scroll-line" />
            </div>
          </div>
        </section>

        {/* Below-hero content carries pointer-events-auto & dark ambient backing so prose stays razor sharp */}
        <div className="pointer-events-auto bg-black/58">
          {/* Kinetic Editorial Marquee Divider */}
          <div
            aria-hidden="true"
            className="border-y border-white/10 bg-black/90 py-3.5 overflow-hidden select-none"
          >
            <div className="flex whitespace-nowrap animate-marquee font-display text-sm sm:text-base font-semibold uppercase tracking-[0.22em] text-zinc-400">
              {Array.from({ length: 2 }).map((_, loopIdx) => (
                <div key={loopIdx} className="flex items-center shrink-0">
                  <span className="mx-6 text-white">Agent.69</span>
                  <span className="text-accent">✦</span>
                  <span className="mx-6">Always Thriving For Perfection</span>
                  <span className="text-accent">✦</span>
                  <span className="mx-6">I2P · Reticulum · Freenet · Edge AI</span>
                  <span className="text-accent">✦</span>
                  <span className="mx-6">Zero Censorship · Raw Archive</span>
                  <span className="text-accent">✦</span>
                  <span className="mx-6">Perfection Is The Key To Sex</span>
                  <span className="text-accent">✦</span>
                </div>
              ))}
            </div>
          </div>

          {/* Alternating Full-Bleed Jomor-Style Active Showcase Chapters */}
          <FeaturedShowcase projects={projects} onSelectProject={handleSelectProject} />

          {/* 4-Column Tabular Archive Metrics Strip */}
          <section
            aria-label="Archive statistics"
            className="border-t border-white/10 bg-black/90 py-14 sm:py-16"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10">
                <div>
                  <div className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                    Total Archived
                  </div>
                  <div className="font-display text-4xl sm:text-5xl font-bold text-white mt-2">
                    {String(stats.total).padStart(2, '0')}
                  </div>
                </div>
                <div>
                  <div className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                    Still Alive
                  </div>
                  <div className="font-display text-4xl sm:text-5xl font-bold text-accent mt-2">
                    {String(stats.alive).padStart(2, '0')}
                  </div>
                </div>
                <div>
                  <div className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                    Killed / Lost
                  </div>
                  <div className="font-display text-4xl sm:text-5xl font-bold text-stroke-white mt-2">
                    {String(stats.dead).padStart(2, '0')}
                  </div>
                </div>
                <div>
                  <div className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                    AI / Me / Both
                  </div>
                  <div className="font-display text-3xl sm:text-4xl font-bold text-white mt-3 font-mono-tabular">
                    {stats.byCreator.ai.total} / {stats.byCreator.me.total} /{' '}
                    {stats.byCreator.both.total}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Complete 18-Project Filterable Archive */}
          <section
            id="archive"
            aria-labelledby="archive-heading"
            className="border-t border-white/10 bg-black/92 py-16 sm:py-24"
          >
            <div className={`px-4 sm:px-6 lg:px-10 space-y-10 ${orientationClass}`}>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-2 max-w-xl">
                  <div className="font-mono-tabular text-xs uppercase tracking-[0.2em] text-accent">
                    Complete History
                  </div>
                  <h2
                    id="archive-heading"
                    className="font-display text-4xl sm:text-5xl font-bold uppercase tracking-tight text-white"
                  >
                    Project Archive<span className="text-accent">.</span>
                  </h2>
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    Every project built by AI, solo, or both. Click any entry to read the full
                    uncensored story and cause of death.
                  </p>
                </div>

                {/* Live Search */}
                <label className="relative w-full md:w-72 block">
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
                    className="w-full h-11 bg-zinc-950 border border-white/15 focus:border-accent pl-10 pr-9 text-sm text-white placeholder:text-zinc-500 outline-none"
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
              </div>

              {/* Filter Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-y border-white/10 py-4">
                {/* Creator Filter */}
                <div
                  className="flex flex-wrap items-center gap-2"
                  role="group"
                  aria-label="Filter by creator"
                >
                  {(['all', 'ai', 'me', 'both'] as const).map((group) => {
                    const active = creatorFilter === group;
                    const label = group === 'all' ? 'All Eras' : CREATOR_LABELS[group];
                    const count = group === 'all' ? stats.total : stats.byCreator[group].total;
                    return (
                      <button
                        key={group}
                        type="button"
                        onClick={() => setCreatorFilter(group)}
                        aria-pressed={active}
                        className={`px-3.5 py-2 text-xs font-mono-tabular uppercase tracking-wider border cursor-pointer transition-colors whitespace-nowrap ring-accent ${
                          active
                            ? 'border-accent bg-accent-soft text-white'
                            : 'border-white/10 bg-black text-zinc-400 hover:text-white hover:border-white/30'
                        }`}
                      >
                        {label} <span className="opacity-65">({count})</span>
                      </button>
                    );
                  })}
                </div>

                {/* Status Filter + Random Roulette */}
                <div
                  className="flex flex-wrap items-center gap-2"
                  role="group"
                  aria-label="Filter by status"
                >
                  {(['all', 'alive', 'dead'] as const).map((st) => {
                    const active = statusFilter === st;
                    const label = st === 'all' ? 'Any Status' : st === 'alive' ? 'Alive' : 'Dead';
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        aria-pressed={active}
                        className={`px-3 py-2 text-xs font-mono-tabular uppercase tracking-wider border cursor-pointer transition-colors whitespace-nowrap ring-accent ${
                          active
                            ? 'border-accent bg-accent-soft text-white'
                            : 'border-white/10 bg-black text-zinc-400 hover:text-white hover:border-white/30'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={handleRandomProject}
                    className="px-3 py-2 border border-accent/60 bg-black hover:bg-accent-soft text-xs font-mono-tabular uppercase tracking-wider text-accent flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ring-accent"
                  >
                    <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Random</span>
                  </button>
                </div>
              </div>

              {/* Project Cards Grid */}
              {filteredProjects.length > 0 ? (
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
                <div className="border border-white/10 bg-zinc-950 p-10 text-center space-y-3">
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
                    className="px-4 py-2 border border-accent text-xs font-mono-tabular uppercase tracking-wider text-accent hover:bg-accent-soft cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Settings, User Guide & Specifications */}
          <div className="bg-black/95 px-4 sm:px-6 lg:px-10">
            <div className={orientationClass}>
              <SettingsPanel
                preferences={preferences}
                projects={projects}
                onChangePreferences={setPreferences}
                onImportArchive={handleImportArchive}
                onResetArchive={handleResetArchive}
              />
            </div>
          </div>

          {/* Jomor-Inspired Final Manifesto Banner */}
          <section className="border-t border-white/10 bg-black py-20 sm:py-28 px-4 sm:px-6 lg:px-10">
            <div className="max-w-7xl mx-auto flex flex-col items-start gap-6">
              <div className="font-mono-tabular text-xs uppercase tracking-[0.2em] text-accent">
                Agent.69 Manifesto
              </div>
              <h2 className="font-display font-bold uppercase text-[clamp(2.4rem,6.5vw,5.4rem)] leading-[0.9] tracking-[-0.03em] text-white max-w-4xl">
                Still Chasing <span className="text-stroke-accent">Perfection</span>.
              </h2>
              <p className="text-sm sm:text-base text-zinc-400 max-w-2xl leading-relaxed">
                {AGENT_PROFILE.manifesto}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setOrbitMode(true)}
                  className="bg-accent px-5 py-3 text-xs font-mono-tabular font-bold uppercase tracking-[0.14em] flex items-center gap-2 cursor-pointer ring-accent"
                >
                  <Orbit className="w-4 h-4" aria-hidden="true" />
                  <span>Enter 3D Orbit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setQrOpen(true)}
                  className="px-5 py-3 border border-white/20 hover:border-accent hover:text-accent text-xs font-mono-tabular font-semibold uppercase tracking-[0.14em] text-zinc-200 cursor-pointer transition-colors ring-accent"
                >
                  Share Archive QR
                </button>
              </div>
            </div>
          </section>

          {/* Clean Minimal Footer */}
          <footer className="border-t border-white/10 bg-black py-8 px-4 sm:px-6 lg:px-10">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs font-mono-tabular text-zinc-500">
              <div className="flex items-center gap-2.5">
                <img
                  src={AGENT_PROFILE.iconPath}
                  alt=""
                  className="w-5 h-5 object-contain"
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                />
                <span className="text-zinc-300 font-semibold">Agent.69</span>
                <span aria-hidden="true">·</span>
                <span>Static GitHub Pages Archive</span>
              </div>
              <a
                href="#top"
                className="uppercase tracking-[0.16em] hover:text-accent transition-colors ring-accent"
              >
                Back to top ↑
              </a>
            </div>
          </footer>
        </div>
      </main>

      {/* Modals */}
      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedId(null)}
        onPrev={handlePrevProject}
        onNext={handleNextProject}
      />

      <QrShareModal open={qrOpen} accentHex={accentHex} onClose={() => setQrOpen(false)} />
    </div>
  );
}
