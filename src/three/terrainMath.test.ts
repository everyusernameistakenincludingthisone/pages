import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cycleSurfaceMode,
  evaluateTerrainHeight,
  getReliefScale,
  getTerrainGridResolution,
} from './terrainMath';

test('cycleSurfaceMode rotates cleanly across ridges -> blocks -> wire -> ridges', () => {
  assert.equal(cycleSurfaceMode('ridges'), 'blocks');
  assert.equal(cycleSurfaceMode('blocks'), 'wire');
  assert.equal(cycleSurfaceMode('wire'), 'ridges');
});

test('getReliefScale returns lower amplitude for low relief mode', () => {
  assert.ok(getReliefScale('high') > getReliefScale('low'));
});

test('evaluateTerrainHeight stays bounded and reacts to pointer & ripples', () => {
  const base = evaluateTerrainHeight({
    x: 0,
    z: 0,
    time: 1.2,
    scrollProgress: 0,
    pointerX: 0,
    pointerZ: 0,
    pointerActive: false,
    reliefScale: 1,
    ripples: [],
  });
  const lifted = evaluateTerrainHeight({
    x: 0,
    z: 0,
    time: 1.2,
    scrollProgress: 0,
    pointerX: 0,
    pointerZ: 0,
    pointerActive: true,
    reliefScale: 1,
    ripples: [],
  });
  assert.ok(Number.isFinite(base));
  assert.ok(lifted > base + 0.8, 'pointer lift should elevate nearby terrain');

  const rippled = evaluateTerrainHeight({
    x: 4.5,
    z: 0,
    time: 1.2,
    scrollProgress: 0,
    pointerX: 0,
    pointerZ: 0,
    pointerActive: false,
    reliefScale: 1,
    ripples: [
      {
        originX: 0,
        originZ: 0,
        age: 0.4,
        maxAge: 2.0,
        strength: 2.2,
        speed: 10.0,
      },
    ],
  });
  assert.ok(Number.isFinite(rippled));
  assert.ok(rippled >= -2.6 && rippled <= 4.8);
});

test('getTerrainGridResolution scales down cleanly on software WebGL', () => {
  const sw = getTerrainGridResolution(true, false);
  const hw = getTerrainGridResolution(false, false);
  assert.ok(sw.cols < hw.cols);
  assert.ok(sw.blockCols < hw.blockCols);
});
