import { useEffect, useRef, useState } from 'react';
import type { ProjectItem } from '../data/projects';
import type { AccentId, PowerMode } from '../data/theme';
import type { ReliefMode, SurfaceMode } from '../three/terrainMath';
import { createTerrainScene, type TerrainSceneHandle } from '../three/terrainScene';

interface InteractiveTerrain3DProps {
  projects: readonly ProjectItem[];
  accent: AccentId;
  powerMode: PowerMode;
  scrollProgress: number;
  surfaceMode: SurfaceMode;
  relief: ReliefMode;
  rippleKey: number;
}

export function InteractiveTerrain3D({
  projects,
  accent,
  powerMode,
  scrollProgress,
  surfaceMode,
  relief,
  rippleKey,
}: InteractiveTerrain3DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<TerrainSceneHandle | null>(null);
  const [rippleCount, setRippleCount] = useState<number>(0);

  const initRef = useRef({ projects, accent, powerMode, surfaceMode, relief });

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const init = initRef.current;
    const handle = createTerrainScene(
      el,
      init.projects,
      init.accent,
      init.powerMode,
      init.surfaceMode,
      init.relief,
      {
        onRippleCount: (count) => setRippleCount(count),
      },
    );
    handleRef.current = handle;
    return () => {
      handle.dispose();
      handleRef.current = null;
    };
  }, []);

  useEffect(() => {
    handleRef.current?.updateAccent(accent);
  }, [accent]);

  useEffect(() => {
    handleRef.current?.updatePowerMode(powerMode);
  }, [powerMode]);

  useEffect(() => {
    handleRef.current?.updateProjects(projects);
  }, [projects]);

  useEffect(() => {
    handleRef.current?.setScrollProgress(scrollProgress);
  }, [scrollProgress]);

  useEffect(() => {
    handleRef.current?.setSurfaceMode(surfaceMode);
  }, [surfaceMode]);

  useEffect(() => {
    handleRef.current?.setRelief(relief);
  }, [relief]);

  useEffect(() => {
    if (rippleKey > 0) {
      handleRef.current?.triggerRipple(window.innerWidth * 0.5, window.innerHeight * 0.6);
    }
  }, [rippleKey]);

  return (
    <div
      ref={hostRef}
      data-testid="interactive-3d-terrain"
      data-surface-mode={surfaceMode}
      data-relief={relief}
      data-ripple-count={rippleCount}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none"
      style={{ touchAction: 'pan-y' }}
    />
  );
}
