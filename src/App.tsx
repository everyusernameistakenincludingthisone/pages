import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, Compass, Search, X } from 'lucide-react';
import { Header, type ActiveSection } from './components/Header';
import { JesterObservatory3D } from './components/JesterObservatory3D';
import { ProjectCard } from './components/ProjectCard';
import { ProjectModal } from './components/ProjectModal';
import { QrShareModal } from './components/QrShareModal';
import { SettingsPanel } from './components/SettingsPanel';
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
import { loadStoredProjects, saveStoredProjects } from './utils/archive';

export default function App() {
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());
  const [projects, setProjects] = useState<ProjectItem[]>(() => loadStoredProjects());
  const [activeSection, setActiveSection] = useState<ActiveSection>('overview');
  const [orbitMode, setOrbitMode] = useState<boolean>(false);

  const [creatorFilter, setCreatorFilter] = useState<CreatorGroup | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [qrModalOpen, setQrModalOpen] = useState<boolean>(false);

  const activeAccent = ACCENT_THEMES[preferences.accent];

  useEffect(() => {
    applyAccentToDocument(preferences.accent);
    savePreferences(preferences);
  }, [preferences]);

  const stats = useMemo(() => computeProjectStats(projects), [projects]);

  const filteredProjects = useMemo(
    () =>
      filterProjects(projects, {
        creator: creatorFilter,
        status: statusFilter,
        query: searchQuery,
      }),
    [projects, creatorFilter, statusFilter, searchQuery],
  );

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? null,
    [projects, selectedProjectId],
  );

  const handleNavigate = (section: ActiveSection) => {
    setActiveSection(section);
    if (section === 'observatory') {
      setOrbitMode((prev) => !prev);
      return;
    }
    setOrbitMode(false);
    if (section === 'overview') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.setTimeout(() => {
      document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const handleCycleProject = (direction: -1 | 1) => {
    if (!selectedProject) return;
    const pool = filteredProjects.length > 0 ? filteredProjects : projects;
    const idx = pool.findIndex((p) => p.id === selectedProject.id);
    if (idx === -1) {
      setSelectedProjectId(pool[0]?.id ?? null);
      return;
    }
    const nextIdx = (idx + direction + pool.length) % pool.length;
    setSelectedProjectId(pool[nextIdx].id);
  };

  const handleImportArchive = (importedProjects: ProjectItem[], importedPrefs: UserPreferences) => {
    setProjects(importedProjects);
    setPreferences(importedPrefs);
    saveStoredProjects(importedProjects, importedPrefs);
  };

  const handleResetArchive = () => {
    setProjects(INITIAL_PROJECTS);
    setPreferences(DEFAULT_PREFERENCES);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('agent69.projects.v1');
    }
  };

  const reduceMotionClass = preferences.powerMode === 'battery' ? 'reduce-motion' : '';
  const isPortraitLocked = preferences.orientation === 'portrait';
  const isLandscapeLocked = preferences.orientation === 'landscape';

  const gridColumnsClass = isPortraitLocked
    ? 'grid-cols-1 max-w-2xl mx-auto'
    : isLandscapeLocked
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
      : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <div
      className={`min-h-screen bg-black text-zinc-100 flex flex-col relative ${reduceMotionClass}`}
      data-accent={preferences.accent}
      data-orientation={preferences.orientation}
      data-power-mode={preferences.powerMode}
    >
      {/* Full-viewport 3D Cybernetic World (no box, lives behind and around entire website) */}
      <JesterObservatory3D
        projects={projects}
        accentHex={activeAccent.threeHex}
        powerMode={preferences.powerMode}
        selectedProjectId={selectedProjectId}
        onSelectProject={(id) => setSelectedProjectId(id)}
        orbitMode={orbitMode}
        onToggleOrbitMode={() => setOrbitMode((prev) => !prev)}
      />

      {/* Foreground interactive site layer: pointer-events-none on wrappers so open space orbits 3D directly */}
      <div className="relative z-10 flex-1 flex flex-col pointer-events-none">
        <Header
          activeSection={orbitMode ? 'observatory' : activeSection}
          onNavigate={handleNavigate}
          onOpenQrShare={() => setQrModalOpen(true)}
        />

        <main
          className={`flex-1 transition-opacity duration-300 ${
            orbitMode ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          {/* Hero Stage: Manifesto on left, open interactive 3D world on right (zero box border) */}
          <section
            id="overview"
            className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-10 sm:pt-12 sm:pb-14"
          >
            <div
              className={`grid gap-8 items-center ${
                isPortraitLocked ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
              }`}
            >
              {/* Left Manifesto Card */}
              <div className="lg:col-span-5 pointer-events-auto animate-panel-rise flex flex-col justify-between gap-6 bg-zinc-950/90 border border-white/12 p-6 sm:p-8 edgerunner-cut">
                <div className="space-y-5">
                  <div className="flex items-center gap-4">
                    <img
                      src={AGENT_PROFILE.iconPath}
                      alt="Agent.69 Cyber Jester Icon"
                      width={64}
                      height={64}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 object-contain border border-white/10 bg-black p-1 animate-emblem-float"
                    />
                    <div>
                      <div className="text-xs font-mono-tabular text-accent">
                        01. Personal Archive
                      </div>
                      <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                        {AGENT_PROFILE.codename}
                      </h1>
                    </div>
                  </div>

                  <p className="text-base text-zinc-200 leading-relaxed">
                    {AGENT_PROFILE.manifesto}
                  </p>

                  <p className="text-sm text-zinc-400 leading-relaxed">
                    {AGENT_PROFILE.shortBio}
                  </p>
                </div>

                <div className="space-y-5 pt-4 border-t border-white/10">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-zinc-400">Theme Accent</span>
                    <div
                      className="flex items-center gap-1.5"
                      role="group"
                      aria-label="Quick accent color"
                    >
                      {ACCENT_LIST.map((item) => {
                        const isSelected = preferences.accent === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setPreferences({ ...preferences, accent: item.id })}
                            aria-label={`Select ${item.label} accent`}
                            aria-pressed={isSelected}
                            className={`w-6 h-6 border cursor-pointer transition-transform ring-accent ${
                              isSelected
                                ? 'border-white scale-110'
                                : 'border-white/20 hover:scale-105'
                            }`}
                            style={{ backgroundColor: item.hex }}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleNavigate('archive')}
                      className="bg-accent edgerunner-cut-sm px-5 py-2.5 text-sm font-semibold flex items-center gap-2 cursor-pointer hover:opacity-90 transition-opacity whitespace-nowrap ring-accent"
                    >
                      <span>Browse History</span>
                      <ArrowDown className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setOrbitMode(true)}
                      className="px-4 py-2.5 text-sm font-medium text-zinc-200 bg-black/90 hover:bg-zinc-900 border border-white/15 hover:border-accent-soft flex items-center gap-2 cursor-pointer whitespace-nowrap ring-accent"
                    >
                      <Compass className="w-4 h-4 text-accent" aria-hidden="true" />
                      <span>Free 3D Orbit</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Open 3D Interactive Stage — transparent & unboxed, pointer-events-none lets drags hit WebGL canvas */}
              <div className="lg:col-span-7 min-h-[340px] sm:min-h-[440px] lg:min-h-[520px] flex items-end justify-end pointer-events-none">
                <div className="bg-black/80 border border-white/10 px-3 py-1.5 text-xs font-mono-tabular text-zinc-400">
                  Drag open space to orbit 3D · Click any floating gem
                </div>
              </div>
            </div>

            {/* 4-Column Metrics Row */}
            <div className="mt-8 pointer-events-auto grid grid-cols-2 lg:grid-cols-4 border border-white/12 bg-zinc-950/90 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
              <div className="p-5">
                <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-white">
                  {stats.total}
                </div>
                <div className="text-xs text-zinc-400 mt-1">Archived Projects</div>
              </div>
              <div className="p-5">
                <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-accent">
                  {stats.alive}
                </div>
                <div className="text-xs text-zinc-400 mt-1">Alive Systems</div>
              </div>
              <div className="p-5">
                <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-zinc-200">
                  {stats.dead}
                </div>
                <div className="text-xs text-zinc-400 mt-1">Dead Experiments</div>
              </div>
              <div className="p-5">
                <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-white">
                  3
                </div>
                <div className="text-xs text-zinc-400 mt-1">Made by AI · Me · Both</div>
              </div>
            </div>
          </section>

          {/* Subtle Marquee Section Divider */}
          <div
            aria-hidden="true"
            className="border-y border-white/10 bg-zinc-950/90 py-3 overflow-hidden select-none"
          >
            <div className="flex whitespace-nowrap animate-marquee text-xs font-mono-tabular text-zinc-400 gap-8">
              <span>Agent.69 · Thriving for perfection</span>
              <span className="text-accent">·</span>
              <span>Made by AI ({stats.byCreator.ai.total})</span>
              <span className="text-accent">·</span>
              <span>Made by Me ({stats.byCreator.me.total})</span>
              <span className="text-accent">·</span>
              <span>Made by Both ({stats.byCreator.both.total})</span>
              <span className="text-accent">·</span>
              <span>Perfection is the key to sex</span>
              <span className="text-accent">·</span>
              <span>Agent.69 · Thriving for perfection</span>
              <span className="text-accent">·</span>
              <span>Made by AI ({stats.byCreator.ai.total})</span>
              <span className="text-accent">·</span>
              <span>Made by Me ({stats.byCreator.me.total})</span>
              <span className="text-accent">·</span>
              <span>Made by Both ({stats.byCreator.both.total})</span>
            </div>
          </div>

          {/* History of Stuff — Full Archive */}
          <section
            id="archive"
            aria-labelledby="archive-heading"
            className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8"
          >
            <div className="pointer-events-auto bg-zinc-950/88 border border-white/10 p-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2">
                <div className="text-xs font-mono-tabular text-accent">02. History of Stuff</div>
                <h2
                  id="archive-heading"
                  className="font-display text-2xl sm:text-3xl font-bold text-white"
                >
                  Project Archive
                </h2>
                <p className="text-sm text-zinc-400 max-w-2xl">
                  Every dead experiment, lost script, AI-forged router, and active Android tool —
                  kept uncensored and intact.
                </p>
              </div>

              <div className="text-xs font-mono-tabular text-zinc-400 whitespace-nowrap">
                Showing {filteredProjects.length} of {projects.length} entries
              </div>
            </div>

            {/* Interactive Filter Toolbar */}
            <div className="pointer-events-auto flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 bg-zinc-950/90 border border-white/12 p-3">
              <div
                className="flex flex-wrap items-center gap-1"
                role="group"
                aria-label="Filter by creator"
              >
                {(
                  [
                    { id: 'all', label: 'All Creators' },
                    { id: 'ai', label: CREATOR_LABELS.ai },
                    { id: 'me', label: CREATOR_LABELS.me },
                    { id: 'both', label: CREATOR_LABELS.both },
                  ] as const
                ).map((tab) => {
                  const active = creatorFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCreatorFilter(tab.id)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ring-accent ${
                        active ? 'bg-accent' : 'text-zinc-300 hover:text-white bg-black'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div
                  className="flex items-center gap-1"
                  role="group"
                  aria-label="Filter by status"
                >
                  {(
                    [
                      { id: 'all', label: 'All Status' },
                      { id: 'alive', label: 'Alive' },
                      { id: 'dead', label: 'Dead' },
                    ] as const
                  ).map((st) => {
                    const active = statusFilter === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setStatusFilter(st.id)}
                        aria-pressed={active}
                        className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ring-accent ${
                          active ? 'bg-accent' : 'text-zinc-300 hover:text-white bg-black'
                        }`}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>

                <div className="relative flex-1 sm:w-64">
                  <label htmlFor="archive-search" className="sr-only">
                    Search projects
                  </label>
                  <Search
                    className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="archive-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search I2P, Reticulum, waifu..."
                    className="w-full bg-black border border-white/15 pl-9 pr-8 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-accent focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-0.5 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {filteredProjects.length > 0 ? (
              <div className={`grid ${gridColumnsClass} gap-4 pointer-events-auto`}>
                {filteredProjects.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    onSelect={(p) => setSelectedProjectId(p.id)}
                  />
                ))}
              </div>
            ) : (
              <div className="pointer-events-auto bg-zinc-950/90 border border-white/10 p-10 text-center space-y-3">
                <p className="text-sm text-zinc-300">
                  No entries matched your current filter or search query.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCreatorFilter('all');
                    setStatusFilter('all');
                    setSearchQuery('');
                  }}
                  className="bg-accent px-4 py-2 text-xs font-semibold cursor-pointer ring-accent"
                >
                  Clear Filters
                </button>
              </div>
            )}

            <div className="pointer-events-auto">
              <SettingsPanel
                preferences={preferences}
                projects={projects}
                onChangePreferences={setPreferences}
                onImportArchive={handleImportArchive}
                onResetArchive={handleResetArchive}
              />
            </div>
          </section>
        </main>

        {/* Footer with breathing room above bottom 3D control dock */}
        <footer
          className={`border-t border-white/10 bg-black/95 py-8 pb-24 px-4 sm:px-6 pointer-events-auto transition-opacity duration-300 ${
            orbitMode ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
            <div className="flex items-center gap-3">
              <img
                src={AGENT_PROFILE.iconPath}
                alt="Agent.69"
                className="w-5 h-5 object-contain"
                referrerPolicy="no-referrer"
              />
              <span>Agent.69 · Personal Archive · GitHub Pages Edition</span>
            </div>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => setOrbitMode(true)}
                className="hover:text-accent cursor-pointer"
              >
                Free 3D Orbit
              </button>
              <button
                type="button"
                onClick={() => setQrModalOpen(true)}
                className="hover:text-accent cursor-pointer"
              >
                Share QR
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('overview')}
                className="hover:text-accent cursor-pointer"
              >
                Back to Top
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Modals */}
      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProjectId(null)}
        onPrev={() => handleCycleProject(-1)}
        onNext={() => handleCycleProject(1)}
      />

      <QrShareModal
        open={qrModalOpen}
        accentHex={activeAccent.hex}
        onClose={() => setQrModalOpen(false)}
      />
    </div>
  );
}
