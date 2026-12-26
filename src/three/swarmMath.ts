export type SwarmMode = 'orbit' | 'hunt' | 'chaos';

export interface SwarmBehaviorConfig {
  speedMultiplier: number;
  orbitPull: number;
  targetPull: number;
  jitterStrength: number;
  swirlStrength: number;
  preferredRadius: number;
  maxSpeed: number;
}

export const SWARM_MODES: readonly SwarmMode[] = ['orbit', 'hunt', 'chaos'] as const;

export const SWARM_MODE_LABELS: Record<SwarmMode, string> = {
  orbit: 'Orbit',
  hunt: 'Hunt',
  chaos: 'Chaos',
};

export function getSwarmConfig(mode: SwarmMode, overdrive: boolean): SwarmBehaviorConfig {
  const od = overdrive ? 1.85 : 1.0;
  if (mode === 'hunt') {
    return {
      speedMultiplier: 1.45 * od,
      orbitPull: 0.45,
      targetPull: 7.2 * od,
      jitterStrength: 1.15 * od,
      swirlStrength: 2.1 * od,
      preferredRadius: 2.6,
      maxSpeed: 8.8 * od,
    };
  }
  if (mode === 'chaos') {
    return {
      speedMultiplier: 2.05 * od,
      orbitPull: 0.9,
      targetPull: 2.6 * od,
      jitterStrength: 5.8 * od,
      swirlStrength: 6.4 * od,
      preferredRadius: 3.8,
      maxSpeed: 12.2 * od,
    };
  }
  return {
    speedMultiplier: 1.0 * od,
    orbitPull: 2.6,
    targetPull: 1.3 * od,
    jitterStrength: 0.65 * od,
    swirlStrength: 3.1 * od,
    preferredRadius: 3.45,
    maxSpeed: 6.2 * od,
  };
}

export function cycleSwarmMode(current: SwarmMode): SwarmMode {
  const idx = SWARM_MODES.indexOf(current);
  return SWARM_MODES[(idx + 1) % SWARM_MODES.length];
}

/**
 * Computes radial shockwave blast magnitude at distance `dist` from pulse origin
 * when the expanding wave front is at radius `waveRadius`.
 */
export function computeShockwaveImpulse(
  dist: number,
  waveRadius: number,
  waveThickness: number,
  waveStrength: number,
): number {
  if (waveStrength <= 0 || waveThickness <= 0) return 0;
  const delta = Math.abs(dist - waveRadius);
  if (delta >= waveThickness) return 0;
  const falloff = 1 - delta / waveThickness;
  return falloff * falloff * waveStrength;
}

/**
 * Clamps a 3D velocity vector (vx, vy, vz) in-place semantics returning scaled components.
 */
export function clampVectorMagnitude(
  x: number,
  y: number,
  z: number,
  maxMag: number,
): [number, number, number] {
  if (maxMag <= 0) return [0, 0, 0];
  const magSq = x * x + y * y + z * z;
  if (magSq <= maxMag * maxMag) return [x, y, z];
  const scale = maxMag / Math.sqrt(magSq);
  return [x * scale, y * scale, z * scale];
}
