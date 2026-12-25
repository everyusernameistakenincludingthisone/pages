import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Compass, RotateCcw, X } from 'lucide-react';
import { AGENT_PROFILE, type ProjectItem } from '../data/projects';
import type { PowerMode } from '../data/theme';
import {
  mountJesterScene,
  type CameraPreset,
  type JesterSceneController,
} from '../three/jesterScene';

interface JesterObservatory3DProps {
  projects: readonly ProjectItem[];
  accentHex: number;
  powerMode: PowerMode;
  selectedProjectId: string | null;
  onSelectProject: (projectId: string) => void;
  orbitMode: boolean;
  onToggleOrbitMode: () => void;
}

export function JesterObservatory3D({
  projects,
  accentHex,
  powerMode,
  selectedProjectId,
  onSelectProject,
  orbitMode,
  onToggleOrbitMode,
}: JesterObservatory3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<JesterSceneController | null>(null);
  const callbacksRef = useRef({ onSelectProject });
  callbacksRef.current.onSelectProject = onSelectProject;

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [explode, setExplode] = useState<number>(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('hero');
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );
  const [orbitAngle, setOrbitAngle] = useState<number>(0);
  const [webglFailed, setWebglFailed] = useState<boolean>(false);

  // Mount full-viewport WebGL canvas once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let controller: JesterSceneController | null = null;
    try {
      controller = mountJesterScene(el, projects, accentHex, powerMode, {
        onSelectProject: (id) => callbacksRef.current.onSelectProject(id),
        onHoverProject: (id) => setHoveredId(id),
        onOrbitChange: (deg) => setOrbitAngle(deg),
        onContextError: () => setWebglFailed(true),
      });
      controllerRef.current = controller;
    } catch {
      setWebglFailed(true);
    }

    return () => {
      controller?.dispose();
      controllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push dynamic updates without remounting WebGL
  useEffect(() => {
    controllerRef.current?.setAccentColor(accentHex);
  }, [accentHex]);

  useEffect(() => {
    controllerRef.current?.setPowerMode(powerMode);
  }, [powerMode]);

  useEffect(() => {
    controllerRef.current?.setExplode(explode);
  }, [explode]);

  useEffect(() => {
    controllerRef.current?.setOrbitMode(orbitMode);
    if (orbitMode) {
      setDockCollapsed(false);
    }
  }, [orbitMode]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const onMediaChange = (e: MediaQueryListEvent) => {
      if (e.matches && !orbitMode) {
        setDockCollapsed(true);
      } else if (!e.matches) {
        setDockCollapsed(false);
      }
    };
    mq.addEventListener('change', onMediaChange);
    return () => mq.removeEventListener('change', onMediaChange);
  }, [orbitMode]);

  useEffect(() => {
    controllerRef.current?.focusProject(selectedProjectId);
  }, [selectedProjectId]);

  // Connect page scroll to 3D choreography
  useEffect(() => {
    const updateScroll = () => {
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1,
      );
      const progress = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
      controllerRef.current?.setScrollProgress(progress);
    };
    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, []);

  // Keyboard shortcuts: H toggles bottom dock, Escape exits Free 3D Orbit
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
      if (e.key === 'Escape' && orbitMode) {
        onToggleOrbitMode();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [orbitMode, onToggleOrbitMode]);

  const hoveredProject = hoveredId
    ? projects.find((p) => p.id === hoveredId) ?? null
    : null;

  const handlePreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    controllerRef.current?.setCameraPreset(preset);
  };

  const handleReset = () => {
    setExplode(0);
    setCameraPreset('hero');
    controllerRef.current?.setExplode(0);
    controllerRef.current?.setCameraPreset('hero');
  };

  return (
    <>
      {/* Full-viewport unboxed 3D background world */}
      <div
        className="fixed inset-0 z-0 bg-black"
        data-testid="jester-3d-viewport"
        data-power-mode={powerMode}
        data-orbit-angle={orbitAngle}
        data-orbit-mode={orbitMode ? 'active' : 'ambient'}
      >
        {!webglFailed ? (
          <div ref={mountRef} className="w-full h-full" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-black opacity-40">
            <img
              src={AGENT_PROFILE.iconPath}
              alt="Agent.69 Jester Emblem"
              className="w-64 h-64 object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
        )}
      </div>

      {/* Hovered 3D project satellite tooltip */}
      {hoveredProject && (
        <div className="pointer-events-none fixed top-20 right-4 sm:right-6 z-40 bg-black/95 border border-accent-soft px-3.5 py-2 flex items-center gap-2">
          <span className="text-xs font-semibold text-accent">{hoveredProject.name}</span>
          <span className="text-xs text-zinc-500" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-zinc-300">
            {hoveredProject.status === 'alive' ? 'Alive' : 'Dead'}
          </span>
        </div>
      )}

      {/* Floating Exit Orbit pill-free button when in unobstructed 3D Orbit Mode */}
      {orbitMode && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 bg-zinc-950/95 border border-accent-soft px-4 py-2">
          <Compass className="w-4 h-4 text-accent" aria-hidden="true" />
          <span className="text-xs text-zinc-200 whitespace-nowrap">
            Drag to orbit · Scroll to zoom · Click any orbiting gem
          </span>
          <button
            type="button"
            onClick={onToggleOrbitMode}
            className="bg-accent px-3 py-1 text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ring-accent"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Return to Site</span>
          </button>
        </div>
      )}

      {/* Collapsible Bottom 3D Control Dock (shown cleanly in Orbit Mode or toggled via bottom tab) */}
      <div
        className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center max-w-[94vw] pointer-events-auto"
        style={{ width: 'max-content' }}
      >
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((prev) => !prev)}
            aria-expanded={!dockCollapsed}
            aria-label={dockCollapsed ? 'Show 3D controls' : 'Hide 3D controls'}
            className={`bg-zinc-950/95 border border-white/15 px-3 py-1.5 text-xs text-zinc-300 hover:text-accent flex items-center gap-1.5 cursor-pointer ring-accent ${
              dockCollapsed ? '' : 'border-b-0'
            }`}
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                <span>3D Controls</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hide 3D Controls</span>
              </>
            )}
          </button>

          {dockCollapsed && !orbitMode && (
            <button
              type="button"
              onClick={onToggleOrbitMode}
              className="bg-zinc-950/95 border border-white/15 border-l-0 px-3 py-1.5 text-xs font-semibold text-accent hover:bg-zinc-900 flex items-center gap-1.5 cursor-pointer ring-accent"
            >
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              <span>3D Orbit</span>
            </button>
          )}
        </div>

        {!dockCollapsed && (
          <div className="bg-zinc-950/95 border border-white/15 px-3.5 py-2 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <label className="flex items-center gap-2 text-xs text-zinc-300 whitespace-nowrap">
              <span>Explode</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={explode}
                onChange={(e) => setExplode(Number(e.target.value))}
                aria-label="Explode 3D Jester Core"
                className="w-20 sm:w-24 accent-[var(--accent)] cursor-pointer"
              />
            </label>

            <span className="hidden sm:inline text-zinc-700" aria-hidden="true">
              |
            </span>

            <div className="flex items-center gap-1" role="group" aria-label="Camera presets">
              {(['hero', 'front', 'top', 'close'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handlePreset(preset)}
                  className={`px-2.5 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ring-accent ${
                    cameraPreset === preset
                      ? 'bg-accent'
                      : 'text-zinc-300 hover:text-white bg-black'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset 3D camera and core"
              className="p-1.5 text-zinc-400 hover:text-accent cursor-pointer transition-colors ring-accent"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onToggleOrbitMode}
              aria-pressed={orbitMode}
              className={`px-3 py-1 text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ring-accent ${
                orbitMode
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-white/15 bg-black text-zinc-200 hover:border-accent-soft'
              }`}
            >
              {orbitMode ? 'Exit 3D Orbit' : 'Free 3D Orbit'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
