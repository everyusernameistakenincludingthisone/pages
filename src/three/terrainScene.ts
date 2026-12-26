import * as THREE from 'three';
import type { ProjectItem } from '../data/projects';
import { ACCENT_THEMES, type AccentId, type PowerMode } from '../data/theme';
import {
  evaluateTerrainHeight,
  getReliefScale,
  getTerrainGridResolution,
  type ReliefMode,
  type RipplePulse,
  type SurfaceMode,
} from './terrainMath';

export interface TerrainCallbacks {
  onRippleCount?: (count: number) => void;
}

export interface TerrainSceneHandle {
  updateAccent: (accent: AccentId) => void;
  updatePowerMode: (mode: PowerMode) => void;
  updateProjects: (projects: readonly ProjectItem[]) => void;
  setScrollProgress: (progress: number) => void;
  setSurfaceMode: (mode: SurfaceMode) => void;
  setRelief: (relief: ReliefMode) => void;
  triggerRipple: (clientX?: number, clientY?: number) => void;
  dispose: () => void;
}

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
      if (/SwiftShader|llvmpipe|Software/i.test(renderer)) return true;
    }
    const base = String(gl.getParameter(gl.RENDERER));
    return /SwiftShader|llvmpipe|Software/i.test(base);
  } catch {
    return false;
  }
}

/**
 * Full-page architectural 3D topographic terrain & monolith horizon.
 * ZERO circles, ZERO rings, ZERO astrolabe, ZERO swarm, ZERO OrbitControls, ZERO scroll trapping.
 */
export function createTerrainScene(
  container: HTMLElement,
  initialProjects: readonly ProjectItem[],
  initialAccent: AccentId,
  initialPowerMode: PowerMode,
  initialSurfaceMode: SurfaceMode,
  initialRelief: ReliefMode,
  callbacks: TerrainCallbacks = {},
): TerrainSceneHandle {
  const width = Math.max(container.clientWidth, window.innerWidth, 320);
  const height = Math.max(container.clientHeight, window.innerHeight, 320);
  const isCompact = width < 768;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x09090b);
  scene.fog = new THREE.Fog(0x09090b, 14, 42);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 90);
  camera.position.set(0, 7.2, 16.8);
  camera.lookAt(0, -1.1, -4.5);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  // Strictly non-blocking canvas so native Android/desktop scrolling ALWAYS works
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.pointerEvents = 'none';
  renderer.domElement.style.touchAction = 'pan-y';
  container.appendChild(renderer.domElement);

  const isSoftwareGl = detectSoftwareGl(renderer.getContext());
  const { cols, rows, blockCols, blockRows } = getTerrainGridResolution(isSoftwareGl, isCompact);

  const worldWidth = isCompact ? 26 : 38;
  const worldDepth = 26;

  // Crisp studio raking light across faceted basalt surfaces
  const ambientLight = new THREE.AmbientLight(0xd4d4d8, 0.42);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
  keyLight.position.set(14, 18, 10);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(ACCENT_THEMES[initialAccent].threeHex, 0.95);
  rimLight.position.set(-16, 8, -14);
  scene.add(rimLight);

  // Live state refs
  let accentColor = new THREE.Color(ACCENT_THEMES[initialAccent].threeHex);
  let accentHex = ACCENT_THEMES[initialAccent].threeHex;
  let powerMode: PowerMode = initialPowerMode;
  let surfaceMode: SurfaceMode = initialSurfaceMode;
  let reliefMode: ReliefMode = initialRelief;
  let scrollProgress = 0;
  let targetScroll = 0;
  let rippleCount = 0;
  let disposed = false;

  const ripples: RipplePulse[] = [];
  const pointerWorld = new THREE.Vector3(0, 0, 0);
  const pointerNdc = new THREE.Vector2(0, 0);
  let pointerActive = false;
  let lastPointerMoveMs = 0;
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  // ---------------------------------------------------------------------------
  // 1. RIDGES MODE — Solid dark terrain sheet + razor-crisp stacked contour lines
  // ---------------------------------------------------------------------------
  const ridgeGroup = new THREE.Group();
  scene.add(ridgeGroup);

  const terrainGeom = new THREE.PlaneGeometry(worldWidth, worldDepth, cols - 1, rows - 1);
  terrainGeom.rotateX(-Math.PI / 2);

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0x111114,
    roughness: 0.9,
    metalness: 0.14,
    flatShading: true,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const terrainMesh = new THREE.Mesh(terrainGeom, terrainMat);
  terrainMesh.position.y = -2.2;
  ridgeGroup.add(terrainMesh);

  // Stacked horizontal architectural contour ribbons (inspired by classic topographic relief art)
  const ridgeLines: THREE.Line[] = [];
  const ridgeBaseMat = new THREE.LineBasicMaterial({
    color: 0x52525b,
    transparent: true,
    opacity: 0.52,
  });
  const ridgeAccentMat = new THREE.LineBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.85,
  });

  for (let r = 0; r < rows; r += 1) {
    const pos = new Float32Array(cols * 3);
    const lineGeom = new THREE.BufferGeometry();
    lineGeom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const isAccentRow = r % 5 === 2;
    const line = new THREE.Line(lineGeom, isAccentRow ? ridgeAccentMat : ridgeBaseMat);
    line.position.y = -2.14;
    ridgeGroup.add(line);
    ridgeLines.push(line);
  }

  // ---------------------------------------------------------------------------
  // 2. WIREFRAME MODE — Architectural faceted mesh with dark occlusion base
  // ---------------------------------------------------------------------------
  const wireGroup = new THREE.Group();
  wireGroup.visible = false;
  scene.add(wireGroup);

  const wireMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    wireframe: true,
    transparent: true,
    opacity: 0.42,
  });
  const wireMesh = new THREE.Mesh(terrainGeom, wireMat);
  wireMesh.position.y = -2.15;
  wireGroup.add(wireMesh);

  const wireBaseMesh = new THREE.Mesh(terrainGeom, terrainMat);
  wireBaseMesh.position.y = -2.2;
  wireGroup.add(wireBaseMesh);

  // ---------------------------------------------------------------------------
  // 3. BLOCKS MODE — Brutalist instanced obsidian monolith field
  // ---------------------------------------------------------------------------
  const blocksGroup = new THREE.Group();
  blocksGroup.visible = false;
  scene.add(blocksGroup);

  const blockCount = blockCols * blockRows;
  const blockSpacingX = worldWidth / blockCols;
  const blockSpacingZ = worldDepth / blockRows;
  const blockGeom = new THREE.BoxGeometry(blockSpacingX * 0.78, 1, blockSpacingZ * 0.78);
  blockGeom.translate(0, 0.5, 0);

  const blockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.28,
  });
  const blocksMesh = new THREE.InstancedMesh(blockGeom, blockMat, blockCount);
  blocksMesh.position.y = -2.8;
  blocksGroup.add(blocksMesh);

  const dummy = new THREE.Object3D();
  const tempColor = new THREE.Color();
  const darkSlate = new THREE.Color(0x18181b);
  const midSlate = new THREE.Color(0x3f3f46);

  // ---------------------------------------------------------------------------
  // 4. 18 Project Horizon Monoliths (tall slabs along the back ridge, zero circles!)
  // ---------------------------------------------------------------------------
  const monolithGroup = new THREE.Group();
  monolithGroup.position.set(0, -1.8, -11.5);
  scene.add(monolithGroup);

  const slabGeom = new THREE.BoxGeometry(0.95, 1, 0.68);
  slabGeom.translate(0, 0.5, 0);
  const capGeom = new THREE.BoxGeometry(0.98, 0.08, 0.72);
  const slabDeadMat = new THREE.MeshStandardMaterial({
    color: 0x1e1e22,
    roughness: 0.85,
    metalness: 0.15,
  });
  const slabAliveMat = new THREE.MeshStandardMaterial({
    color: 0x27272a,
    roughness: 0.55,
    metalness: 0.35,
  });
  const capAccentMat = new THREE.MeshBasicMaterial({
    color: accentHex,
  });

  interface HorizonSlab {
    mesh: THREE.Mesh;
    cap?: THREE.Mesh;
    baseHeight: number;
    x: number;
    phase: number;
    isAlive: boolean;
  }

  let slabs: HorizonSlab[] = [];

  function rebuildHorizonSlabs(projects: readonly ProjectItem[]) {
    for (const s of slabs) {
      monolithGroup.remove(s.mesh);
      if (s.cap) monolithGroup.remove(s.cap);
    }
    slabs = [];

    const count = Math.max(projects.length, 1);
    const span = isCompact ? 20 : 32;
    projects.forEach((p, idx) => {
      const t = count === 1 ? 0.5 : idx / (count - 1);
      const x = (t - 0.5) * span;
      const zOffset = (idx % 3 === 0 ? -1.4 : idx % 3 === 1 ? 0.4 : -0.5);
      const isAlive = p.status === 'alive';
      const baseHeight = isAlive ? 5.6 + (idx % 2) * 1.4 : 2.1 + ((idx * 37) % 10) * 0.24;

      const mesh = new THREE.Mesh(slabGeom, isAlive ? slabAliveMat : slabDeadMat);
      mesh.position.set(x, 0, zOffset);
      mesh.scale.set(isAlive ? 1.12 : 0.88, baseHeight, 1);
      monolithGroup.add(mesh);

      let cap: THREE.Mesh | undefined;
      if (isAlive) {
        cap = new THREE.Mesh(capGeom, capAccentMat);
        cap.position.set(x, baseHeight + 0.04, zOffset);
        cap.scale.set(1.12, 1, 1);
        monolithGroup.add(cap);
      }

      slabs.push({ mesh, cap, baseHeight, x, phase: idx * 0.55, isAlive });
    });
  }

  rebuildHorizonSlabs(initialProjects);

  function syncModeVisibility() {
    ridgeGroup.visible = surfaceMode === 'ridges';
    blocksGroup.visible = surfaceMode === 'blocks';
    wireGroup.visible = surfaceMode === 'wire';
  }
  syncModeVisibility();

  // Keep a reusable reference to terrain position buffer
  const posAttr = terrainGeom.attributes.position as THREE.BufferAttribute;

  function updateFrame(elapsedSec: number) {
    scrollProgress += (targetScroll - scrollProgress) * 0.09;
    const reliefScale = getReliefScale(reliefMode);

    // Subtle linear forward camera glide (NEVER circular orbit!)
    const targetCamY = (isCompact ? 8.2 : 7.0) - scrollProgress * 1.15;
    const targetCamZ = (isCompact ? 18.6 : 16.2) - scrollProgress * 2.2;
    const parallaxX = pointerActive ? pointerNdc.x * 1.15 : 0;

    camera.position.x += (parallaxX - camera.position.x) * 0.06;
    camera.position.y += (targetCamY - camera.position.y) * 0.06;
    camera.position.z += (targetCamZ - camera.position.z) * 0.06;
    camera.lookAt(parallaxX * 0.35, -1.25 - scrollProgress * 0.4, -5.0);

    // Advance seismic ripples
    for (let i = ripples.length - 1; i >= 0; i -= 1) {
      if (ripples[i].age >= ripples[i].maxAge) {
        ripples.splice(i, 1);
      }
    }

    if (surfaceMode === 'ridges' || surfaceMode === 'wire') {
      const arr = posAttr.array as Float32Array;
      for (let r = 0; r < rows; r += 1) {
        const lineAttr =
          surfaceMode === 'ridges'
            ? (ridgeLines[r].geometry.attributes.position as THREE.BufferAttribute)
            : null;
        const lineArr = lineAttr ? (lineAttr.array as Float32Array) : null;

        for (let c = 0; c < cols; c += 1) {
          const idx = (r * cols + c) * 3;
          const x = arr[idx];
          const z = arr[idx + 2];
          const y = evaluateTerrainHeight({
            x,
            z,
            time: elapsedSec,
            scrollProgress,
            pointerX: pointerWorld.x,
            pointerZ: pointerWorld.z,
            pointerActive,
            reliefScale,
            ripples,
          });
          arr[idx + 1] = y;
          if (lineArr) {
            const lIdx = c * 3;
            lineArr[lIdx] = x;
            lineArr[lIdx + 1] = y;
            lineArr[lIdx + 2] = z;
          }
        }
        if (lineAttr) {
          lineAttr.needsUpdate = true;
        }
      }
      posAttr.needsUpdate = true;
      terrainGeom.computeVertexNormals();
    } else {
      // Brutalist instanced obsidian columns
      let instanceIdx = 0;
      for (let r = 0; r < blockRows; r += 1) {
        const z = ((r / (blockRows - 1)) - 0.5) * worldDepth;
        for (let c = 0; c < blockCols; c += 1) {
          const x = ((c / (blockCols - 1)) - 0.5) * worldWidth;
          const hRaw = evaluateTerrainHeight({
            x,
            z,
            time: elapsedSec,
            scrollProgress,
            pointerX: pointerWorld.x,
            pointerZ: pointerWorld.z,
            pointerActive,
            reliefScale,
            ripples,
          });
          const blockH = Math.max(0.28, hRaw + 2.4);
          dummy.position.set(x, 0, z);
          dummy.scale.set(1, blockH, 1);
          dummy.updateMatrix();
          blocksMesh.setMatrixAt(instanceIdx, dummy.matrix);

          // Highlight peak columns cleanly with the active accent color
          const peakRatio = Math.max(0, Math.min(1, (blockH - 2.3) / 2.6));
          if (peakRatio > 0.55) {
            tempColor.copy(midSlate).lerp(accentColor, (peakRatio - 0.55) / 0.45);
          } else {
            tempColor.copy(darkSlate).lerp(midSlate, peakRatio / 0.55);
          }
          blocksMesh.setColorAt(instanceIdx, tempColor);
          instanceIdx += 1;
        }
      }
      blocksMesh.instanceMatrix.needsUpdate = true;
      if (blocksMesh.instanceColor) {
        blocksMesh.instanceColor.needsUpdate = true;
      }
    }

    // Subtle vertical breathing on the 18 background monoliths (never rotating/orbiting!)
    for (let i = 0; i < slabs.length; i += 1) {
      const s = slabs[i];
      let pulseBoost = 0;
      for (let j = 0; j < ripples.length; j += 1) {
        const rip = ripples[j];
        const band = Math.abs(Math.abs(s.x - rip.originX) - rip.age * rip.speed * 0.8);
        if (band < 4) {
          pulseBoost += (1 - band / 4) * (1 - rip.age / rip.maxAge) * 1.4;
        }
      }
      const nextH =
        s.baseHeight +
        Math.sin(elapsedSec * 0.85 + s.phase) * (s.isAlive ? 0.38 : 0.14) +
        pulseBoost;
      s.mesh.scale.y = nextH;
      if (s.cap) {
        s.cap.position.y = nextH + 0.04;
      }
    }

    renderer.render(scene, camera);
  }

  function spawnRippleAtScreen(clientX?: number, clientY?: number) {
    let ox = 0;
    let oz = 0;
    if (typeof clientX === 'number' && typeof clientY === 'number') {
      const nx = (clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = -(clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
      raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
      const hit = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(groundPlane, hit)) {
        ox = Math.max(-worldWidth * 0.45, Math.min(worldWidth * 0.45, hit.x));
        oz = Math.max(-worldDepth * 0.45, Math.min(worldDepth * 0.45, hit.z));
      }
    }
    ripples.push({
      originX: ox,
      originZ: oz,
      age: 0,
      maxAge: 2.35,
      strength: 2.15,
      speed: 11.5,
    });
    if (ripples.length > 6) {
      ripples.shift();
    }
    rippleCount += 1;
    callbacks.onRippleCount?.(rippleCount);
    if (powerMode === 'battery') {
      updateFrame(elapsedAccum);
    }
  }

  // Global non-blocking pointer tracking & tap ripples
  const onPointerMove = (e: PointerEvent) => {
    const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    const ny = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
    pointerNdc.set(nx, ny);
    raycaster.setFromCamera(pointerNdc, camera);
    const hit = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(groundPlane, hit)) {
      pointerWorld.copy(hit);
      pointerActive = true;
      lastPointerMoveMs = performance.now();
    }
  };

  const onPointerDown = (e: PointerEvent) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, select, textarea, [role="dialog"]')) return;
    spawnRippleAtScreen(e.clientX, e.clientY);
  };

  const onResize = () => {
    if (disposed) return;
    const w = Math.max(container.clientWidth, window.innerWidth, 320);
    const h = Math.max(container.clientHeight, window.innerHeight, 320);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (powerMode === 'battery') {
      updateFrame(elapsedAccum);
    }
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });

  // Render first frame immediately so screenshot / first paint is populated
  let elapsedAccum = 0;
  let lastTs = performance.now();
  let lastRenderTs = 0;
  let rafId = 0;

  updateFrame(0);

  const tick = (now: number) => {
    if (disposed) return;
    rafId = window.requestAnimationFrame(tick);

    if (powerMode === 'battery') return;

    const minFrameMs = isSoftwareGl
      ? 66
      : powerMode === 'balanced'
        ? 33
        : 0;

    if (minFrameMs > 0 && now - lastRenderTs < minFrameMs) return;

    const dt = Math.min(Math.max((now - lastTs) / 1000, 0), 0.05);
    lastTs = now;
    lastRenderTs = now;

    if (pointerActive && now - lastPointerMoveMs > 3200) {
      pointerActive = false;
    }

    const speedFactor = powerMode === 'balanced' ? 0.65 : 1.0;
    elapsedAccum += dt * speedFactor;

    for (let i = 0; i < ripples.length; i += 1) {
      ripples[i].age += dt;
    }

    updateFrame(elapsedAccum);
  };

  rafId = window.requestAnimationFrame(tick);

  return {
    updateAccent(nextAccent) {
      accentHex = ACCENT_THEMES[nextAccent].threeHex;
      accentColor = new THREE.Color(accentHex);
      rimLight.color.setHex(accentHex);
      ridgeAccentMat.color.setHex(accentHex);
      wireMat.color.setHex(accentHex);
      capAccentMat.color.setHex(accentHex);
      if (powerMode === 'battery') updateFrame(elapsedAccum);
    },
    updatePowerMode(nextMode) {
      powerMode = nextMode;
      if (nextMode === 'battery') {
        updateFrame(elapsedAccum);
      }
    },
    updateProjects(projects) {
      rebuildHorizonSlabs(projects);
      if (powerMode === 'battery') updateFrame(elapsedAccum);
    },
    setScrollProgress(progress) {
      targetScroll = Math.max(0, Math.min(1, progress));
      if (powerMode === 'battery') updateFrame(elapsedAccum);
    },
    setSurfaceMode(mode) {
      surfaceMode = mode;
      syncModeVisibility();
      updateFrame(elapsedAccum);
    },
    setRelief(nextRelief) {
      reliefMode = nextRelief;
      updateFrame(elapsedAccum);
    },
    triggerRipple(clientX, clientY) {
      spawnRippleAtScreen(clientX, clientY);
    },
    dispose() {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);

      terrainGeom.dispose();
      terrainMat.dispose();
      ridgeBaseMat.dispose();
      ridgeAccentMat.dispose();
      for (const l of ridgeLines) {
        l.geometry.dispose();
      }
      wireMat.dispose();
      blockGeom.dispose();
      blockMat.dispose();
      slabGeom.dispose();
      capGeom.dispose();
      slabDeadMat.dispose();
      slabAliveMat.dispose();
      capAccentMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
