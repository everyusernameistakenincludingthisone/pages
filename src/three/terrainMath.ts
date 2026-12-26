export type SurfaceMode = 'ridges' | 'blocks' | 'wire';
export type ReliefMode = 'high' | 'low';

export const SURFACE_MODE_LABELS: Record<SurfaceMode, string> = {
  ridges: 'Ridges',
  blocks: 'Blocks',
  wire: 'Wireframe',
};

const SURFACE_MODE_ORDER: readonly SurfaceMode[] = ['ridges', 'blocks', 'wire'];

export function cycleSurfaceMode(current: SurfaceMode): SurfaceMode {
  const idx = SURFACE_MODE_ORDER.indexOf(current);
  return SURFACE_MODE_ORDER[(idx + 1) % SURFACE_MODE_ORDER.length];
}

export interface RipplePulse {
  originX: number;
  originZ: number;
  age: number;
  maxAge: number;
  strength: number;
  speed: number;
}

export interface HeightSampleInput {
  x: number;
  z: number;
  time: number;
  scrollProgress: number;
  pointerX: number;
  pointerZ: number;
  pointerActive: boolean;
  reliefScale: number;
  ripples: readonly RipplePulse[];
}

export function getReliefScale(relief: ReliefMode): number {
  return relief === 'high' ? 1.0 : 0.42;
}

export function evaluateTerrainHeight(input: HeightSampleInput): number {
  const {
    x,
    z,
    time,
    scrollProgress,
    pointerX,
    pointerZ,
    pointerActive,
    reliefScale,
    ripples,
  } = input;

  // Forward glide offset tied to vertical page scroll (never circular/orbital)
  const scrollZ = z - scrollProgress * 10.5;

  // Sculptural topographic ridges with stronger peaks on flanks so center text stays crisp
  const edgeWeight = Math.min(1, Math.abs(x) / 14);
  const centerValley = 0.34 + 0.85 * Math.pow(edgeWeight, 1.35);

  const primaryWave = Math.sin(x * 0.28 + time * 0.32) * Math.cos(scrollZ * 0.34 - time * 0.22);
  const secondaryRidge = Math.sin(scrollZ * 0.62 + x * 0.14 + time * 0.48) * 0.45;
  const microCrest = Math.cos(x * 0.72 - scrollZ * 0.54 + time * 0.26) * 0.18;

  let h = (primaryWave * 1.15 + secondaryRidge + microCrest) * centerValley * reliefScale;

  // Subtle architectural stepped shelf toward the horizon
  h += Math.max(0, (-z - 2.0) * 0.085) * reliefScale;

  // Direct pointer magnetic elevation lift
  if (pointerActive) {
    const dx = x - pointerX;
    const dz = z - pointerZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < 36) {
      const influence = Math.exp(-distSq / 10.5);
      h += influence * (1.75 * reliefScale + 0.35);
    }
  }

  // Traveling seismic pulses spawned on click/tap/Space
  for (let i = 0; i < ripples.length; i += 1) {
    const r = ripples[i];
    if (r.age >= r.maxAge) continue;
    const dx = x - r.originX;
    const dz = z - r.originZ;
    const dist = Math.sqrt(dx * dx + dz * dz);
    const waveFront = r.age * r.speed;
    const band = Math.abs(dist - waveFront);
    if (band < 3.6) {
      const envelope = 1 - r.age / r.maxAge;
      const crest = Math.cos((band / 3.6) * (Math.PI / 2));
      h += crest * crest * Math.sin((dist - waveFront) * 1.65) * r.strength * envelope;
    }
  }

  return Number.isFinite(h) ? Math.max(-2.6, Math.min(4.8, h)) : 0;
}

export function getTerrainGridResolution(
  isSoftwareGl: boolean,
  isCompact: boolean,
): { cols: number; rows: number; blockCols: number; blockRows: number } {
  if (isSoftwareGl) {
    return isCompact
      ? { cols: 40, rows: 18, blockCols: 18, blockRows: 10 }
      : { cols: 56, rows: 24, blockCols: 24, blockRows: 14 };
  }
  return isCompact
    ? { cols: 56, rows: 24, blockCols: 20, blockRows: 12 }
    : { cols: 80, rows: 34, blockCols: 30, blockRows: 16 };
}
