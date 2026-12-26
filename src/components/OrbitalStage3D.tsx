import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Flame, RotateCcw, Sparkles, X, Zap } from 'lucide-react';
import { CREATOR_LABELS, type ProjectItem } from '../data/projects';
import type { AccentId, PowerMode } from '../data/theme';
import {
  createAstrolabeScene,
  type AstrolabeSceneHandle,
  type CameraPreset,
} from '../three/astrolabeScene';
import { SWARM_MODES, SWARM_MODE_LABELS, type SwarmMode } from '../three/swarmMath';

interface OrbitalStage3DProps {
  projects: readonly ProjectItem[];
  accent: AccentId;
  powerMode: PowerMode;
  orbitMode: boolean;
  scrollStage: number;
  swarmMode: SwarmMode;
  overdrive: boolean;
  pulseKey: number;
  onSwarmModeChange: (mode: SwarmMode) => void;
  onToggleOverdrive: () => void;
  onPulse: () => void;
  onSelectProject: (project: ProjectItem) => void;
  onExitOrbitMode: () => void;
}

export function OrbitalStage3D({
  projects,
  accent,
  powerMode,
  orbitMode,
  scrollStage,
  swarmMode,
  overdrive,
  pulseKey,
  onSwarmModeChange,
  onToggleOverdrive,
  onPulse,
  onSelectProject,
  onExitOrbitMode,
}: OrbitalStage3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<AstrolabeSceneHandle | null>(null);
  const selectCbRef = useRef(onSelectProject);
  selectCbRef.current = onSelectProject;

  const [hovered, setHovered] = useState<{ project: ProjectItem; x: number; y: number } | null>(
    null,
  );
  const [explode, setExplode] = useState<number>(0);
  const [orbitAngle, setOrbitAngle] = useState<number>(0);
  const [swarmCount, setSwarmCount] = useState<number>(0);
  const [controlsVisible, setControlsVisible] = useState<boolean>(true);
  const [activePreset, setActivePreset] = useState<CameraPreset>('hero');
  const [webglError, setWebglError] = useState<boolean>(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    try {
      const handle = createAstrolabeScene(el, projects, accent, powerMode, {
        onSelectProject: (proj) => selectCbRef.current(proj),
        onHoverProject: (project, x, y) => {
          setHovered(project ? { project, x, y } : null);
        },
        onOrbitChange: (angle) => {
          setOrbitAngle(angle);
        },
        onSwarmCount: (count) => {
          setSwarmCount(count);
        },
      });
      sceneRef.current = handle;
      setOrbitAngle(handle.getOrbitAngle());
      setSwarmCount(handle.getSwarmCount());

      return () => {
        handle.dispose();
        sceneRef.current = null;
      };
    } catch {
      setWebglError(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneRef.current?.updateAccent(accent);
  }, [accent]);

  useEffect(() => {
    sceneRef.current?.updatePowerMode(powerMode);
  }, [powerMode]);

  useEffect(() => {
    sceneRef.current?.updateProjects(projects);
  }, [projects]);

  useEffect(() => {
    sceneRef.current?.setOrbitMode(orbitMode);
    if (!orbitMode) {
      setExplode(0);
      setActivePreset('hero');
      setControlsVisible(true);
    }
  }, [orbitMode]);

  useEffect(() => {
    sceneRef.current?.setScrollStage(scrollStage);
  }, [scrollStage]);

  useEffect(() => {
    sceneRef.current?.setSwarmMode(swarmMode);
  }, [swarmMode]);

  useEffect(() => {
    sceneRef.current?.setOverdrive(overdrive);
  }, [overdrive]);

  useEffect(() => {
    if (pulseKey > 0) {
      sceneRef.current?.triggerShockwave();
    }
  }, [pulseKey]);

  useEffect(() => {
    if (!orbitMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onExitOrbitMode();
      } else if (e.key === 'h' || e.key === 'H') {
        setControlsVisible((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [orbitMode, onExitOrbitMode]);

  const handleExplodeChange = (value: number) => {
    setExplode(value);
    sceneRef.current?.setExplode(value);
  };

  const handlePreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    sceneRef.current?.setCameraPreset(preset);
  };

  const handleReset = () => {
    setExplode(0);
    setActivePreset('hero');
    sceneRef.current?.resetCamera();
  };

  return (
    <>
      <div
        ref={containerRef}
        data-testid="jester-3d-viewport"
        data-orbit-angle={orbitAngle}
        data-orbit-mode={orbitMode ? 'true' : 'false'}
        data-power-mode={powerMode}
        data-swarm-mode={swarmMode}
        data-swarm-count={swarmCount}
        data-overdrive={overdrive ? 'true' : 'false'}
        aria-label="Interactive 3D Agent.69 Jester Astrolabe and Swarm"
        className={`fixed inset-0 w-full h-full ${
          orbitMode ? 'z-30 touch-none' : 'z-0 pointer-events-none lg:pointer-events-auto touch-pan-y'
        }`}
      >
        {webglError && (
          <div className="w-full h-full flex items-center justify-center bg-black text-zinc-400 text-xs font-mono-tabular px-6 text-center">
            3D view unavailable on this browser context — full archive remains available below.
          </div>
        )}
      </div>

      {hovered && (
        <div
          className="fixed z-50 pointer-events-none px-3 py-1.5 bg-zinc-950 border border-accent text-xs font-mono-tabular text-white whitespace-nowrap"
          style={{
            left: Math.min(
              hovered.x + 14,
              (typeof window !== 'undefined' ? window.innerWidth : 1200) - 210,
            ),
            top: Math.max(hovered.y - 38, 12),
          }}
        >
          <span className="font-semibold text-accent">{hovered.project.name}</span>
          <span className="text-zinc-400">
            {' '}
            · {hovered.project.status === 'alive' ? 'Alive' : 'Dead'} ·{' '}
            {CREATOR_LABELS[hovered.project.creator]}
          </span>
        </div>
      )}

      {orbitMode && (
        <>
          <div className="fixed top-4 left-4 right-4 z-40 flex items-center justify-between gap-3 pointer-events-none">
            <div className="pointer-events-auto px-3.5 py-2 bg-black border border-white/15 flex items-center gap-2.5 text-xs font-mono-tabular text-zinc-200">
              <span className="text-accent font-semibold uppercase tracking-wider">3D Swarm</span>
              <span className="text-zinc-600 hidden sm:inline">|</span>
              <span className="hidden sm:inline text-zinc-400">
                {swarmCount} drones · Drag to spin · Tap space to blast
              </span>
              <span className="text-zinc-500">{orbitAngle}°</span>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setControlsVisible((v) => !v)}
                aria-label={controlsVisible ? 'Hide orbit controls' : 'Show orbit controls'}
                className="px-3 py-2 bg-black border border-white/15 text-xs font-mono-tabular text-zinc-200 hover:border-accent hover:text-accent flex items-center gap-1.5 cursor-pointer ring-accent"
              >
                {controlsVisible ? (
                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{controlsVisible ? 'Hide' : 'Controls'}</span>
              </button>

              <button
                type="button"
                onClick={onExitOrbitMode}
                className="px-3.5 py-2 bg-accent text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer ring-accent"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Exit</span>
              </button>
            </div>
          </div>

          {controlsVisible && (
            <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-3xl bg-black border border-white/20 px-3.5 py-3 space-y-2.5">
              {/* Row 1: Swarm Mode + Pulse + Overdrive */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  className="flex items-center gap-1"
                  role="group"
                  aria-label="Swarm behavior mode"
                >
                  <Sparkles className="w-3.5 h-3.5 text-accent mr-1" aria-hidden="true" />
                  {SWARM_MODES.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onSwarmModeChange(mode)}
                      aria-pressed={swarmMode === mode}
                      className={`px-2.5 py-1.5 text-[11px] font-mono-tabular uppercase tracking-wider border cursor-pointer transition-colors ring-accent ${
                        swarmMode === mode
                          ? 'border-accent bg-accent-soft text-white'
                          : 'border-white/15 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {SWARM_MODE_LABELS[mode]}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onPulse}
                    className="px-3 py-1.5 border border-accent text-[11px] font-mono-tabular font-semibold uppercase tracking-wider text-accent hover:bg-accent-soft flex items-center gap-1.5 cursor-pointer ring-accent"
                  >
                    <Zap className="w-3 h-3" aria-hidden="true" />
                    <span>Pulse</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleOverdrive}
                    aria-pressed={overdrive}
                    className={`px-3 py-1.5 border text-[11px] font-mono-tabular font-semibold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors ring-accent ${
                      overdrive
                        ? 'border-white bg-accent'
                        : 'border-white/15 text-zinc-300 hover:border-accent hover:text-accent'
                    }`}
                  >
                    <Flame className="w-3 h-3" aria-hidden="true" />
                    <span>Overdrive</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Explode slider + Camera Presets + Reset */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 border-t border-white/10 pt-2.5">
                <label className="flex items-center gap-3 text-xs font-mono-tabular text-zinc-300 sm:min-w-[165px]">
                  <span className="uppercase tracking-wider text-zinc-400 shrink-0 text-[11px]">
                    Explode
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={explode}
                    onChange={(e) => handleExplodeChange(Number(e.target.value))}
                    aria-label="Explode astrolabe rings"
                    className="w-full accent-[var(--accent)] cursor-pointer"
                  />
                </label>

                <div
                  className="flex items-center gap-1 flex-wrap sm:flex-nowrap"
                  role="group"
                  aria-label="Camera presets"
                >
                  {(['hero', 'front', 'top', 'close'] as CameraPreset[]).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handlePreset(preset)}
                      aria-pressed={activePreset === preset}
                      className={`px-2.5 py-1 text-[11px] font-mono-tabular uppercase tracking-wider border cursor-pointer transition-colors ring-accent ${
                        activePreset === preset
                          ? 'border-accent bg-accent-soft text-white'
                          : 'border-white/10 text-zinc-400 hover:text-white hover:border-white/30'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reset 3D camera"
                  className="sm:ml-auto px-3 py-1 border border-white/15 text-[11px] font-mono-tabular uppercase tracking-wider text-zinc-300 hover:border-accent hover:text-accent flex items-center justify-center gap-1.5 cursor-pointer ring-accent"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
