import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampVectorMagnitude,
  computeShockwaveImpulse,
  cycleSwarmMode,
  getSwarmConfig,
} from './swarmMath.ts';

test('cycleSwarmMode loops orbit -> hunt -> chaos -> orbit', () => {
  assert.equal(cycleSwarmMode('orbit'), 'hunt');
  assert.equal(cycleSwarmMode('hunt'), 'chaos');
  assert.equal(cycleSwarmMode('chaos'), 'orbit');
});

test('getSwarmConfig scales speed and pull appropriately for modes and overdrive', () => {
  const orbit = getSwarmConfig('orbit', false);
  const hunt = getSwarmConfig('hunt', false);
  const chaosOd = getSwarmConfig('chaos', true);

  assert.ok(hunt.targetPull > orbit.targetPull);
  assert.ok(chaosOd.jitterStrength > orbit.jitterStrength);
  assert.ok(chaosOd.maxSpeed > hunt.maxSpeed);
});

test('computeShockwaveImpulse peaks on wave front and drops to zero outside band', () => {
  const peak = computeShockwaveImpulse(3.0, 3.0, 1.5, 10);
  const edge = computeShockwaveImpulse(4.4, 3.0, 1.5, 10);
  const outside = computeShockwaveImpulse(6.0, 3.0, 1.5, 10);

  assert.equal(peak, 10);
  assert.ok(edge > 0 && edge < peak);
  assert.equal(outside, 0);
});

test('clampVectorMagnitude preserves shorter vectors and caps longer ones', () => {
  const [sx, sy, sz] = clampVectorMagnitude(1, 2, 2, 5);
  assert.equal(sx, 1);
  assert.equal(sy, 2);
  assert.equal(sz, 2);

  const [cx, cy, cz] = clampVectorMagnitude(3, 4, 0, 2.5);
  const mag = Math.hypot(cx, cy, cz);
  assert.ok(Math.abs(mag - 2.5) < 1e-9);
});
