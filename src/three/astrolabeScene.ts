import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AGENT_PROFILE, type CreatorGroup, type ProjectItem } from '../data/projects';
import { ACCENT_THEMES, type AccentId, type PowerMode } from '../data/theme';
import {
  clampVectorMagnitude,
  computeShockwaveImpulse,
  getSwarmConfig,
  type SwarmMode,
} from './swarmMath';

export type CameraPreset = 'hero' | 'front' | 'top' | 'close';

export interface SceneCallbacks {
  onSelectProject: (project: ProjectItem) => void;
  onHoverProject: (project: ProjectItem | null, x: number, y: number) => void;
  onOrbitChange?: (angleDeg: number) => void;
  onSwarmCount?: (count: number) => void;
}

export interface AstrolabeSceneHandle {
  updateAccent: (accent: AccentId) => void;
  updatePowerMode: (mode: PowerMode) => void;
  updateProjects: (projects: readonly ProjectItem[]) => void;
  setExplode: (value: number) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  setOrbitMode: (enabled: boolean) => void;
  setScrollStage: (stage: number) => void;
  setSwarmMode: (mode: SwarmMode) => void;
  setOverdrive: (enabled: boolean) => void;
  triggerShockwave: (originX?: number, originY?: number) => void;
  resetCamera: () => void;
  getOrbitAngle: () => number;
  getSwarmCount: () => number;
  dispose: () => void;
}

interface RingEntry {
  creator: CreatorGroup;
  group: THREE.Group;
  baseTiltX: number;
  baseTiltZ: number;
  baseRadius: number;
  spinSpeed: number;
  railMesh: THREE.Mesh;
  tracerMesh: THREE.Mesh;
  comets: Array<{
    pivot: THREE.Group;
    arcMesh: THREE.Mesh;
    headMesh: THREE.Mesh;
    haloSprite: THREE.Sprite;
    speed: number;
  }>;
}

interface SatelliteEntry {
  project: ProjectItem;
  pivot: THREE.Group;
  mesh: THREE.Mesh;
  haloMesh?: THREE.Mesh;
  haloSprite?: THREE.Sprite;
  edgeLines?: THREE.LineSegments;
  baseRadius: number;
  baseAngle: number;
  bobOffset: number;
  bobAmp: number;
  orbitSpeed: number;
  ringTiltX: number;
  ringTiltZ: number;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  origin: THREE.Vector3;
  radius: number;
  speed: number;
  strength: number;
  life: number;
  maxLife: number;
}

const RING_CONFIG: Record<
  CreatorGroup,
  { radius: number; tiltX: number; tiltZ: number; speed: number; opacity: number }
> = {
  ai: { radius: 3.12, tiltX: 1.06, tiltZ: 0.24, speed: 0.28, opacity: 0.92 },
  me: { radius: 3.92, tiltX: 1.38, tiltZ: -0.46, speed: -0.19, opacity: 0.62 },
  both: { radius: 4.72, tiltX: 0.68, tiltZ: 0.66, speed: 0.14, opacity: 0.56 },
};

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

function detectCoarsePointer(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(pointer: coarse)').matches === true ||
    window.matchMedia?.('(hover: none)').matches === true
  );
}

function createRadialGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.24, 'rgba(255,255,255,0.68)');
    grad.addColorStop(0.6, 'rgba(255,255,255,0.16)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFallbackEmblemTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.translate(size / 2, size / 2);
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.38)';
      ctx.beginPath();
      ctx.moveTo(-22, -40);
      ctx.quadraticCurveTo(22, -120, 48, -210);
      ctx.quadraticCurveTo(-8, -150, -40, -40);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(48, -210, 9, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,1)';
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,1)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,1)';
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildTintedAlphaMaskFromImage(img: HTMLImageElement): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const scale = 1.06;
    const drawSize = size * scale;
    const offset = (size - drawSize) / 2;
    ctx.drawImage(img, offset, offset, drawSize, drawSize);

    const imageData = ctx.getImageData(0, 0, size, size);
    const data = imageData.data;
    const half = size / 2;
    const maxR = size * 0.49;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const a = data[idx + 3] / 255;
        const dx = x - half;
        const dy = y - half;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const edgeFade = dist > maxR * 0.88 ? Math.max(0, 1 - (dist - maxR * 0.88) / (maxR * 0.12)) : 1;
        const lum = Math.max(r, g, b) / 255;
        const boosted = lum < 0.05 ? 0 : Math.min(1, Math.pow(lum, 0.72) * 1.18);
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = Math.round(boosted * a * edgeFade * 255);
      }
    }
    ctx.putImageData(imageData, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createAstrolabeScene(
  container: HTMLElement,
  initialProjects: readonly ProjectItem[],
  initialAccent: AccentId,
  initialPowerMode: PowerMode,
  callbacks: SceneCallbacks,
): AstrolabeSceneHandle {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const isCompact = width < 900;
  const isTouchDevice = detectCoarsePointer();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  scene.fog = new THREE.FogExp2(0x000000, 0.02);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
  camera.position.set(isCompact ? 0 : 0.35, isCompact ? 0.65 : 0.85, isCompact ? 12.2 : 9.1);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  });

  const isSoftwareGl = detectSoftwareGl(renderer.getContext());
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  container.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  pmrem.dispose();

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minDistance = 3.2;
  controls.maxDistance = 17;
  controls.target.set(0, 0, 0);
  controls.update();

  // Critical Android scroll fix:
  // Never trap touch gestures on the full-viewport canvas outside dedicated Orbit Mode!
  const applyInteractionMode = (inOrbitMode: boolean) => {
    if (inOrbitMode) {
      controls.enabled = true;
      controls.enableRotate = true;
      controls.enableZoom = true;
      controls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      };
      renderer.domElement.style.pointerEvents = 'auto';
      renderer.domElement.style.touchAction = 'none';
      renderer.domElement.style.cursor = 'grab';
    } else if (isTouchDevice) {
      // On Android/iOS normal browsing, let EVERY vertical/horizontal swipe scroll the page natively!
      controls.enabled = false;
      controls.enableRotate = false;
      controls.enableZoom = false;
      renderer.domElement.style.pointerEvents = 'none';
      renderer.domElement.style.touchAction = 'pan-y';
      renderer.domElement.style.cursor = 'default';
    } else {
      // On desktop mouse browsing, keep drag-orbiting open hero space AND never block wheel scrolling
      controls.enabled = true;
      controls.enableRotate = true;
      controls.enableZoom = false;
      controls.touches = {
        ONE: undefined as unknown as THREE.TOUCH,
        TWO: undefined as unknown as THREE.TOUCH,
      };
      renderer.domElement.style.pointerEvents = 'auto';
      renderer.domElement.style.touchAction = 'pan-y';
      renderer.domElement.style.cursor = 'grab';
    }
  };

  let accentTheme = ACCENT_THEMES[initialAccent];
  let powerMode: PowerMode = initialPowerMode;
  let orbitMode = false;
  let scrollStage = 0;
  let explodeAmount = 0;
  let targetExplode = 0;
  let swarmMode: SwarmMode = 'orbit';
  let overdrive = false;
  let corePulseFlash = 0;
  let cameraShake = 0;

  applyInteractionMode(false);

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  // Lighting rig
  const ambientLight = new THREE.AmbientLight(0xb8c6dd, 0.56);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xeef6ff, 2.3);
  keyLight.position.set(6, 7, 6);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(accentTheme.threeHex, 3.2);
  rimLight.position.set(-7, 2.5, -5);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(accentTheme.threeHex, 26, 24, 1.35);
  fillLight.position.set(0, 0, 3.4);
  scene.add(fillLight);

  const glowTex = track(createRadialGlowTexture());

  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const targetRootPos = new THREE.Vector3(isCompact ? 0 : 2.38, isCompact ? -1.48 : 0.08, 0);
  const targetRootScale = isCompact ? 0.56 : 0.76;
  rootGroup.position.copy(targetRootPos);
  rootGroup.scale.setScalar(targetRootScale);

  // Core machined obsidian & brushed-titanium Jester medallion
  const coreGroup = new THREE.Group();
  rootGroup.add(coreGroup);

  const obsidianMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x090c11,
      metalness: 0.88,
      roughness: 0.28,
    }),
  );

  const titaniumMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x737f92,
      metalness: 0.94,
      roughness: 0.22,
    }),
  );

  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x262d38,
      metalness: 0.9,
      roughness: 0.34,
    }),
  );

  const accentEmissiveMat = track(
    new THREE.MeshStandardMaterial({
      color: accentTheme.threeHex,
      emissive: accentTheme.threeHex,
      emissiveIntensity: 1.9,
      metalness: 0.3,
      roughness: 0.22,
    }),
  );

  const glassCapMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0b1118,
      metalness: 0.08,
      roughness: 0.08,
      transparent: true,
      opacity: 0.34,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 0.95,
    }),
  );

  const coreDiscGeo = track(new THREE.CylinderGeometry(1.18, 1.18, 0.22, 64));
  coreDiscGeo.rotateX(Math.PI / 2);
  coreGroup.add(new THREE.Mesh(coreDiscGeo, obsidianMat));

  const bezelGeo = track(new THREE.TorusGeometry(1.18, 0.045, 16, 84));
  const frontBezel = new THREE.Mesh(bezelGeo, titaniumMat);
  frontBezel.position.z = 0.095;
  coreGroup.add(frontBezel);
  const backBezel = new THREE.Mesh(bezelGeo, titaniumMat);
  backBezel.position.z = -0.095;
  coreGroup.add(backBezel);

  const innerBezelGeo = track(new THREE.TorusGeometry(1.07, 0.015, 12, 84));
  const frontGlowRing = new THREE.Mesh(innerBezelGeo, accentEmissiveMat);
  frontGlowRing.position.z = 0.118;
  coreGroup.add(frontGlowRing);
  const backGlowRing = new THREE.Mesh(innerBezelGeo, accentEmissiveMat);
  backGlowRing.position.z = -0.118;
  coreGroup.add(backGlowRing);

  const lensGeo = track(new THREE.CircleGeometry(1.06, 64));
  const frontLens = new THREE.Mesh(lensGeo, glassCapMat);
  frontLens.position.z = 0.12;
  coreGroup.add(frontLens);
  const backLens = new THREE.Mesh(lensGeo, glassCapMat);
  backLens.rotation.y = Math.PI;
  backLens.position.z = -0.12;
  coreGroup.add(backLens);

  const coreHaloMat = track(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: accentTheme.threeHex,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const coreHalo = new THREE.Sprite(coreHaloMat);
  coreHalo.scale.set(4.1, 4.1, 1);
  coreHalo.position.z = -0.18;
  coreGroup.add(coreHalo);

  const fallbackTex = track(createFallbackEmblemTexture());
  const emblemMat = track(
    new THREE.MeshBasicMaterial({
      map: fallbackTex,
      color: accentTheme.threeHex,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const emblemUnderMat = track(
    new THREE.MeshBasicMaterial({
      map: fallbackTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const emblemGeo = track(new THREE.CircleGeometry(1.04, 64));
  const frontEmblem = new THREE.Mesh(emblemGeo, emblemMat);
  frontEmblem.position.z = 0.145;
  coreGroup.add(frontEmblem);
  const frontEmblemUnder = new THREE.Mesh(emblemGeo, emblemUnderMat);
  frontEmblemUnder.position.z = 0.15;
  coreGroup.add(frontEmblemUnder);

  const backEmblem = new THREE.Mesh(emblemGeo, emblemMat);
  backEmblem.rotation.y = Math.PI;
  backEmblem.position.z = -0.145;
  coreGroup.add(backEmblem);
  const backEmblemUnder = new THREE.Mesh(emblemGeo, emblemUnderMat);
  backEmblemUnder.rotation.y = Math.PI;
  backEmblemUnder.position.z = -0.15;
  coreGroup.add(backEmblemUnder);

  let disposed = false;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    if (disposed) return;
    const realTex = buildTintedAlphaMaskFromImage(img);
    disposables.push(realTex);
    emblemMat.map = realTex;
    emblemMat.needsUpdate = true;
    emblemUnderMat.map = realTex;
    emblemUnderMat.needsUpdate = true;
    requestRender();
  };
  img.src = AGENT_PROFILE.iconPath;

  // Inner & Outer machined gyroscopic gimbal rings
  const innerGimbal = new THREE.Group();
  rootGroup.add(innerGimbal);
  const innerGimbalGeo = track(new THREE.TorusGeometry(1.42, 0.028, 14, 96));
  innerGimbal.add(new THREE.Mesh(innerGimbalGeo, titaniumMat));

  const tickGeo = track(new THREE.BoxGeometry(0.02, 0.11, 0.026));
  const tickMesh = new THREE.InstancedMesh(tickGeo, darkMetalMat, 24);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 1.48, Math.sin(a) * 1.48, 0);
    dummy.rotation.set(0, 0, a - Math.PI / 2);
    dummy.scale.setScalar(i % 6 === 0 ? 1.55 : 0.88);
    dummy.updateMatrix();
    tickMesh.setMatrixAt(i, dummy.matrix);
  }
  tickMesh.instanceMatrix.needsUpdate = true;
  tickMesh.computeBoundingSphere();
  innerGimbal.add(tickMesh);

  const pinGeo = track(new THREE.OctahedronGeometry(0.072, 0));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const pin = new THREE.Mesh(pinGeo, accentEmissiveMat);
    pin.position.set(Math.cos(a) * 1.42, Math.sin(a) * 1.42, 0);
    innerGimbal.add(pin);
  }

  const outerGimbal = new THREE.Group();
  rootGroup.add(outerGimbal);
  const outerGimbalGeo = track(new THREE.TorusGeometry(1.76, 0.04, 16, 108));
  outerGimbal.add(new THREE.Mesh(outerGimbalGeo, darkMetalMat));
  const outerAccentGeo = track(new THREE.TorusGeometry(1.76, 0.012, 10, 108, Math.PI * 0.72));
  outerGimbal.add(new THREE.Mesh(outerAccentGeo, accentEmissiveMat));
  const outerAccentB = new THREE.Mesh(outerAccentGeo, accentEmissiveMat);
  outerAccentB.rotation.z = Math.PI;
  outerGimbal.add(outerAccentB);

  // 3 Unmistakable Tilted Orbital Rings with animated comet arcs
  const ringEntries: RingEntry[] = [];
  const cometHeadGeo = track(new THREE.SphereGeometry(0.068, 14, 14));
  const cometHeadMat = track(new THREE.MeshBasicMaterial({ color: 0xffffff }));

  (['ai', 'me', 'both'] as CreatorGroup[]).forEach((creator, idx) => {
    const cfg = RING_CONFIG[creator];
    const group = new THREE.Group();
    group.rotation.x = cfg.tiltX;
    group.rotation.z = cfg.tiltZ;
    rootGroup.add(group);

    const railGeo = track(new THREE.TorusGeometry(cfg.radius, 0.018, 12, 128));
    const railMesh = new THREE.Mesh(railGeo, darkMetalMat);
    group.add(railMesh);

    const tracerGeo = track(new THREE.TorusGeometry(cfg.radius, 0.01, 10, 128));
    const tracerMat = track(
      new THREE.MeshBasicMaterial({
        color: accentTheme.threeHex,
        transparent: true,
        opacity: cfg.opacity,
      }),
    );
    const tracerMesh = new THREE.Mesh(tracerGeo, tracerMat);
    group.add(tracerMesh);

    const comets: RingEntry['comets'] = [];
    for (let c = 0; c < 2; c++) {
      const pivot = new THREE.Group();
      pivot.rotation.z = c * Math.PI + idx * 0.9;
      group.add(pivot);

      const arcLen = Math.PI * (0.28 - idx * 0.03);
      const arcGeo = track(new THREE.TorusGeometry(cfg.radius, 0.026, 8, 36, arcLen));
      const arcMat = track(
        new THREE.MeshBasicMaterial({
          color: accentTheme.threeHex,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      const arcMesh = new THREE.Mesh(arcGeo, arcMat);
      pivot.add(arcMesh);

      const headMesh = new THREE.Mesh(cometHeadGeo, cometHeadMat);
      headMesh.position.set(Math.cos(arcLen) * cfg.radius, Math.sin(arcLen) * cfg.radius, 0);
      pivot.add(headMesh);

      const hMat = track(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: accentTheme.threeHex,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      const haloSprite = new THREE.Sprite(hMat);
      haloSprite.scale.set(0.68, 0.68, 1);
      haloSprite.position.copy(headMesh.position);
      pivot.add(haloSprite);

      comets.push({
        pivot,
        arcMesh,
        headMesh,
        haloSprite,
        speed: cfg.speed * (c === 0 ? 1 : 0.94),
      });
    }

    ringEntries.push({
      creator,
      group,
      baseTiltX: cfg.tiltX,
      baseTiltZ: cfg.tiltZ,
      baseRadius: cfg.radius,
      spinSpeed: cfg.speed,
      railMesh,
      tracerMesh,
      comets,
    });
  });

  // Distant floating monolith relics
  const monolithGroup = new THREE.Group();
  rootGroup.add(monolithGroup);
  const monolithGeo = track(new THREE.OctahedronGeometry(0.42, 0));
  const monolithMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f141d,
      metalness: 0.9,
      roughness: 0.25,
    }),
  );
  const monolithPositions: Array<[number, number, number, number]> = [
    [-6.6, 2.2, -3.5, 1.35],
    [6.4, -2.5, -2.8, 1.15],
    [-5.2, -3.1, 1.6, 0.8],
    [5.8, 2.9, -4.4, 1.5],
  ];
  monolithPositions.forEach(([x, y, z, s], i) => {
    const m = new THREE.Mesh(monolithGeo, monolithMat);
    m.position.set(x, y, z);
    m.scale.set(0.55 * s, 2.2 * s, 0.55 * s);
    m.rotation.set(0.2 * i, 0.6 * i, 0.15 * (i % 2 === 0 ? 1 : -1));
    monolithGroup.add(m);
  });

  // 200 delicate distant orbital starlight motes
  const moteCount = 200;
  const moteGeo = track(new THREE.SphereGeometry(0.018, 6, 6));
  const moteMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.36,
    }),
  );
  const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
  const mDummy = new THREE.Object3D();
  for (let i = 0; i < moteCount; i++) {
    const radius = 7.4 + Math.random() * 7.5;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    mDummy.position.set(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi) * 0.62,
      -Math.abs(radius * Math.sin(phi) * Math.sin(theta)) - 1.5,
    );
    const scale = 0.4 + Math.random() * 0.72;
    mDummy.scale.setScalar(scale);
    mDummy.updateMatrix();
    motes.setMatrixAt(i, mDummy.matrix);
  }
  motes.instanceMatrix.needsUpdate = true;
  motes.computeBoundingSphere();
  scene.add(motes);

  // =========================================================================
  // AUTONOMOUS 3D CYBER-SWARM (320 dart drones, 180 on software WebGL)
  // =========================================================================
  const swarmCount = isSoftwareGl ? 160 : 320;
  const droneGeo = track(new THREE.ConeGeometry(0.056, 0.23, 4));
  droneGeo.rotateX(Math.PI / 2); // Point cone tip cleanly along +Z for lookAt()
  const droneMat = track(
    new THREE.MeshBasicMaterial({
      color: accentTheme.threeHex,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const swarmMesh = new THREE.InstancedMesh(droneGeo, droneMat, swarmCount);
  swarmMesh.frustumCulled = false;
  rootGroup.add(swarmMesh);

  const swarmPos = new Float32Array(swarmCount * 3);
  const swarmVel = new Float32Array(swarmCount * 3);
  const swarmPhase = new Float32Array(swarmCount);
  const swarmScale = new Float32Array(swarmCount);

  for (let i = 0; i < swarmCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = (Math.random() - 0.5) * 1.4;
    const r = 2.4 + Math.random() * 3.4;
    swarmPos[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
    swarmPos[i * 3 + 1] = Math.sin(phi) * r * 0.75;
    swarmPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
    swarmVel[i * 3] = -Math.sin(theta) * 2.2;
    swarmVel[i * 3 + 1] = (Math.random() - 0.5) * 0.9;
    swarmVel[i * 3 + 2] = Math.cos(theta) * 2.2;
    swarmPhase[i] = Math.random() * Math.PI * 2;
    swarmScale[i] = 0.62 + Math.random() * 0.92;
  }
  callbacks.onSwarmCount?.(swarmCount);

  // Dynamic Synapse Tether Lines connecting closest swarm drones to the core / neighbors
  const maxTethers = isSoftwareGl ? 36 : 64;
  const tetherPositions = new Float32Array(maxTethers * 2 * 3);
  const tetherGeo = track(new THREE.BufferGeometry());
  tetherGeo.setAttribute('position', new THREE.BufferAttribute(tetherPositions, 3));
  const tetherMat = track(
    new THREE.LineBasicMaterial({
      color: accentTheme.threeHex,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const tetherLines = new THREE.LineSegments(tetherGeo, tetherMat);
  tetherLines.frustumCulled = false;
  rootGroup.add(tetherLines);

  // Expanding 3D Shockwave Rings pool
  const shockwaves: ShockwaveRing[] = [];
  const shockwaveGeo = track(new THREE.TorusGeometry(1, 0.036, 10, 64));

  // Interactive project satellites
  const satelliteGroup = new THREE.Group();
  rootGroup.add(satelliteGroup);

  const aliveGeo = track(new THREE.OctahedronGeometry(0.22, 0));
  const deadGeo = track(new THREE.DodecahedronGeometry(0.145, 0));
  const satHaloGeo = track(new THREE.TorusGeometry(0.35, 0.014, 8, 32));
  const deadEdgeGeo = track(new THREE.EdgesGeometry(deadGeo));

  const deadMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x202733,
      metalness: 0.9,
      roughness: 0.36,
    }),
  );
  const deadEdgeMat = track(
    new THREE.LineBasicMaterial({
      color: accentTheme.threeHex,
      transparent: true,
      opacity: 0.52,
    }),
  );

  let satellites: SatelliteEntry[] = [];
  let hoveredSat: SatelliteEntry | null = null;

  const clearSatellites = () => {
    satellites.forEach((sat) => {
      if (sat.haloSprite) {
        sat.haloSprite.material.dispose();
      }
      satelliteGroup.remove(sat.pivot);
    });
    satellites = [];
    hoveredSat = null;
  };

  const buildSatellites = (projects: readonly ProjectItem[]) => {
    clearSatellites();
    const groups: Record<CreatorGroup, ProjectItem[]> = { ai: [], me: [], both: [] };
    projects.forEach((p) => groups[p.creator].push(p));

    (['ai', 'me', 'both'] as CreatorGroup[]).forEach((creator) => {
      const list = groups[creator];
      const cfg = RING_CONFIG[creator];
      list.forEach((project, idx) => {
        const angle =
          (idx / Math.max(list.length, 1)) * Math.PI * 2 +
          (creator === 'me' ? 0.55 : creator === 'both' ? 1.15 : 0.25);
        const pivot = new THREE.Group();
        pivot.rotation.x = cfg.tiltX;
        pivot.rotation.z = cfg.tiltZ;
        satelliteGroup.add(pivot);

        const isAlive = project.status === 'alive';
        const mesh = new THREE.Mesh(
          isAlive ? aliveGeo : deadGeo,
          isAlive ? accentEmissiveMat : deadMat,
        );
        mesh.layers.enable(1);
        mesh.userData = { project };
        pivot.add(mesh);

        const entry: SatelliteEntry = {
          project,
          pivot,
          mesh,
          baseRadius: cfg.radius,
          baseAngle: angle,
          bobOffset: idx * 0.85,
          bobAmp: isAlive ? 0.14 : 0.08,
          orbitSpeed: cfg.speed * 0.34,
          ringTiltX: cfg.tiltX,
          ringTiltZ: cfg.tiltZ,
        };

        if (isAlive) {
          const hRing = new THREE.Mesh(satHaloGeo, accentEmissiveMat);
          hRing.rotation.x = Math.PI / 3;
          mesh.add(hRing);
          entry.haloMesh = hRing;

          const sMat = new THREE.SpriteMaterial({
            map: glowTex,
            color: accentTheme.threeHex,
            transparent: true,
            opacity: 0.72,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          });
          const sprite = new THREE.Sprite(sMat);
          sprite.scale.set(0.95, 0.95, 1);
          mesh.add(sprite);
          entry.haloSprite = sprite;
        } else {
          const edges = new THREE.LineSegments(deadEdgeGeo, deadEdgeMat);
          mesh.add(edges);
          entry.edgeLines = edges;
        }

        mesh.position.set(Math.cos(angle) * cfg.radius, Math.sin(angle) * cfg.radius, 0);
        satellites.push(entry);
      });
    });
  };

  buildSatellites(initialProjects);

  // Pointer & Raycaster state (100% passive on window for swarm attraction without stealing scroll!)
  const raycaster = new THREE.Raycaster();
  raycaster.layers.set(1);
  const pointer = new THREE.Vector2();
  const pointerNdc = new THREE.Vector2(0, 0);
  const swarmTargetLocal = new THREE.Vector3(0, 0, 0);
  const pointerPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const intersectPoint = new THREE.Vector3();
  let hasPointer = false;
  let pointerDownX = 0;
  let pointerDownY = 0;

  const updateSwarmTargetFromClient = (clientX: number, clientY: number) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    hasPointer = true;
    raycaster.layers.set(0);
    raycaster.setFromCamera(pointerNdc, camera);
    if (raycaster.ray.intersectPlane(pointerPlane, intersectPoint)) {
      swarmTargetLocal.copy(intersectPoint);
      rootGroup.worldToLocal(swarmTargetLocal);
      swarmTargetLocal.clampLength(0, 6.2);
    }
    raycaster.layers.set(1);
  };

  const getHitSatellite = (clientX: number, clientY: number): SatelliteEntry | null => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.layers.set(1);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(
      satellites.map((s) => s.mesh),
      false,
    );
    if (hits.length === 0) return null;
    const hitMesh = hits[0].object;
    return satellites.find((s) => s.mesh === hitMesh) ?? null;
  };

  const spawnShockwave = (clientX?: number, clientY?: number) => {
    const origin = new THREE.Vector3(0, 0, 0);
    if (clientX !== undefined && clientY !== undefined) {
      updateSwarmTargetFromClient(clientX, clientY);
      origin.copy(swarmTargetLocal).multiplyScalar(0.55);
    }
    if (shockwaves.length >= 6) {
      const oldest = shockwaves.shift()!;
      rootGroup.remove(oldest.mesh);
      oldest.material.dispose();
    }
    const mat = new THREE.MeshBasicMaterial({
      color: accentTheme.threeHex,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(shockwaveGeo, mat);
    mesh.position.copy(origin);
    mesh.rotation.set(
      (Math.random() - 0.5) * 0.45,
      (Math.random() - 0.5) * 0.45,
      Math.random() * Math.PI,
    );
    mesh.scale.setScalar(0.35);
    rootGroup.add(mesh);

    shockwaves.push({
      mesh,
      material: mat,
      origin,
      radius: 0.35,
      speed: overdrive ? 9.5 : 6.4,
      strength: overdrive ? 28 : 20,
      life: 0,
      maxLife: 1.05,
    });

    corePulseFlash = 1.0;
    cameraShake = overdrive ? 0.22 : 0.12;
    requestRender();
  };

  // Global passive pointer listener drives swarm hunting + gentle parallax even when scrolling on Android!
  const handleWindowPointerMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch' && !orbitMode) return;
    updateSwarmTargetFromClient(e.clientX, e.clientY);
  };

  const handleCanvasPointerDown = (e: PointerEvent) => {
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
    updateSwarmTargetFromClient(e.clientX, e.clientY);
  };

  const handleCanvasPointerMove = (e: PointerEvent) => {
    const hit = getHitSatellite(e.clientX, e.clientY);
    if (hit !== hoveredSat) {
      hoveredSat = hit;
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      requestRender();
    }
    callbacks.onHoverProject(hit ? hit.project : null, e.clientX, e.clientY);
  };

  const handleCanvasPointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
    if (dist < 6) {
      const hit = getHitSatellite(e.clientX, e.clientY);
      if (hit) {
        callbacks.onSelectProject(hit.project);
      } else {
        // Clicking empty space in the 3D scene fires an explosive shockwave ring!
        spawnShockwave(e.clientX, e.clientY);
      }
    }
  };

  window.addEventListener('pointermove', handleWindowPointerMove, { passive: true });
  renderer.domElement.addEventListener('pointerdown', handleCanvasPointerDown);
  renderer.domElement.addEventListener('pointermove', handleCanvasPointerMove);
  renderer.domElement.addEventListener('pointerup', handleCanvasPointerUp);

  let camGoal: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
  const computeOrbitAngleDeg = () => {
    const dx = camera.position.x - controls.target.x;
    const dz = camera.position.z - controls.target.z;
    const rad = Math.atan2(dx, dz);
    return Math.round(((rad * 180) / Math.PI + 360) % 360);
  };

  let lastAngleReport = 0;
  let lastReportedAngle = computeOrbitAngleDeg();

  const reportOrbitAngle = (force = false) => {
    if (!callbacks.onOrbitChange) return;
    const now = performance.now();
    if (!force && now - lastAngleReport < 64) return;
    const deg = computeOrbitAngleDeg();
    if (force || deg !== lastReportedAngle) {
      lastReportedAngle = deg;
      lastAngleReport = now;
      callbacks.onOrbitChange(deg);
    }
  };

  const computeDesiredLayout = () => {
    const w = container.clientWidth || window.innerWidth;
    const compact = w < 900;
    if (orbitMode) {
      return {
        pos: new THREE.Vector3(0, 0, 0),
        scale: compact ? 0.8 : 1.0,
      };
    }
    if (scrollStage <= 0.1) {
      return {
        pos: new THREE.Vector3(compact ? 0 : 2.38, compact ? -1.48 : 0.08, 0),
        scale: compact ? 0.56 : 0.76,
      };
    }
    const sway = Math.sin(scrollStage * 1.45) * (compact ? 0.25 : 2.35);
    return {
      pos: new THREE.Vector3(sway, compact ? 0.2 : 0.05, -2.9),
      scale: compact ? 0.56 : 0.72,
    };
  };

  // Scratch vectors reused every frame (zero GC churn!)
  const tmpObj = new THREE.Object3D();
  const tmpPos = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();
  const tempColor = new THREE.Color();

  const gl = renderer.getContext();
  const isWebGL2 =
    typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  let activeFence: WebGLSync | null = null;
  let pendingRender = false;
  let rafId = 0;
  let simTime = 0;
  let lastFrameTime = performance.now();

  const shouldAnimateContinuously = () => powerMode !== 'battery' && !isSoftwareGl;

  const afterDraw = () => {
    if (!isWebGL2 || !isSoftwareGl) return;
    const gl2 = gl as WebGL2RenderingContext;
    if (activeFence) {
      gl2.deleteSync(activeFence);
      activeFence = null;
    }
    activeFence = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl2.flush();
  };

  const applyAccentColors = (hex: number) => {
    rimLight.color.setHex(hex);
    fillLight.color.setHex(hex);
    accentEmissiveMat.color.setHex(hex);
    accentEmissiveMat.emissive.setHex(hex);
    emblemMat.color.setHex(hex);
    coreHaloMat.color.setHex(hex);
    deadEdgeMat.color.setHex(hex);
    droneMat.color.setHex(hex);
    tetherMat.color.setHex(hex);
    ringEntries.forEach((ring) => {
      (ring.tracerMesh.material as THREE.MeshBasicMaterial).color.setHex(hex);
      ring.comets.forEach((comet) => {
        (comet.arcMesh.material as THREE.MeshBasicMaterial).color.setHex(hex);
        comet.haloSprite.material.color.setHex(hex);
      });
    });
    satellites.forEach((sat) => {
      if (sat.haloSprite) {
        sat.haloSprite.material.color.setHex(hex);
      }
    });
    shockwaves.forEach((sw) => sw.material.color.setHex(hex));
  };

  const renderFrame = (now: number) => {
    rafId = 0;
    if (disposed) return;

    if (isSoftwareGl && isWebGL2 && activeFence) {
      const gl2 = gl as WebGL2RenderingContext;
      const status = gl2.clientWaitSync(activeFence, 0, 0);
      if (status === gl2.TIMEOUT_EXPIRED) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      gl2.deleteSync(activeFence);
      activeFence = null;
    }

    const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;

    const powerMul = powerMode === 'fast' ? 1.0 : powerMode === 'balanced' ? 0.56 : 0.0;
    const odMul = overdrive ? 2.15 : 1.0;
    const speedFactor = powerMul * odMul;
    simTime += dt * speedFactor;

    // Subtle spectrum cycle during Overdrive
    if (overdrive && powerMode !== 'battery') {
      const hue = (now * 0.00028) % 1;
      tempColor.setHSL(hue, 1.0, 0.55);
      applyAccentColors(tempColor.getHex());
    }

    explodeAmount += (targetExplode - explodeAmount) * Math.min(1, dt * 6);
    corePulseFlash = Math.max(0, corePulseFlash - dt * 2.4);
    cameraShake = Math.max(0, cameraShake - dt * 1.4);

    // Smooth astrolabe layout transition + subtle shockwave recoil
    const desired = computeDesiredLayout();
    rootGroup.position.lerp(desired.pos, Math.min(1, dt * 4.2));
    if (cameraShake > 0.005 && !isSoftwareGl) {
      rootGroup.position.x += (Math.random() - 0.5) * cameraShake * 0.35;
      rootGroup.position.y += (Math.random() - 0.5) * cameraShake * 0.35;
    }
    const nextScale = rootGroup.scale.x + (desired.scale - rootGroup.scale.x) * Math.min(1, dt * 4.2);
    rootGroup.scale.setScalar(nextScale);

    // Reactive core tilt towards pointer + flash boost on shockwave
    const targetTiltY = (hasPointer ? pointerNdc.x * 0.28 : 0) + Math.sin(simTime * 0.45) * 0.2;
    const targetTiltX = (hasPointer ? -pointerNdc.y * 0.2 : 0) + Math.cos(simTime * 0.35) * 0.08;
    coreGroup.rotation.y += (targetTiltY - coreGroup.rotation.y) * Math.min(1, dt * 5);
    coreGroup.rotation.x += (targetTiltX - coreGroup.rotation.x) * Math.min(1, dt * 5);

    coreHalo.scale.setScalar(
      4.05 + Math.sin(simTime * 1.6) * 0.2 + explodeAmount * 0.65 + corePulseFlash * 2.1,
    );
    coreHaloMat.opacity = Math.min(0.95, 0.44 + corePulseFlash * 0.48 + (overdrive ? 0.16 : 0));
    accentEmissiveMat.emissiveIntensity = 1.9 + corePulseFlash * 2.4 + (overdrive ? 0.9 : 0);

    innerGimbal.rotation.z = simTime * 0.34;
    innerGimbal.rotation.x = 0.25 + Math.sin(simTime * 0.35) * 0.14;
    innerGimbal.scale.setScalar(1 + explodeAmount * 0.22 + corePulseFlash * 0.06);

    outerGimbal.rotation.z = -simTime * 0.22;
    outerGimbal.rotation.y = simTime * 0.28;
    outerGimbal.scale.setScalar(1 + explodeAmount * 0.38 + corePulseFlash * 0.09);

    ringEntries.forEach((ring, idx) => {
      ring.group.scale.setScalar(1 + explodeAmount * (0.28 + idx * 0.18));
      ring.group.position.y = explodeAmount * (idx === 0 ? 0.4 : idx === 2 ? -0.45 : 0);
      ring.group.rotation.z = ring.baseTiltZ + simTime * ring.spinSpeed * 0.09;
      ring.comets.forEach((comet) => {
        comet.pivot.rotation.z += dt * speedFactor * comet.speed * 1.65;
      });
    });

    satellites.forEach((sat) => {
      const a = sat.baseAngle + simTime * sat.orbitSpeed;
      const r = sat.baseRadius * (1 + explodeAmount * 0.32);
      const bob = Math.sin(simTime * 1.2 + sat.bobOffset) * sat.bobAmp;
      sat.mesh.position.set(Math.cos(a) * r, Math.sin(a) * r, bob);
      const isHovered = hoveredSat === sat;
      const targetSatScale = isHovered ? 1.55 : overdrive ? 1.15 : 1.0;
      sat.mesh.scale.lerp(
        new THREE.Vector3(targetSatScale, targetSatScale, targetSatScale),
        Math.min(1, dt * 10),
      );
      sat.mesh.rotation.y += dt * (sat.project.status === 'alive' ? 0.9 : 0.35) * odMul;
      if (sat.haloMesh) {
        sat.haloMesh.rotation.z -= dt * 1.15 * odMul;
      }
    });

    // Update expanding shockwave rings
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life += dt;
      sw.radius += sw.speed * dt;
      sw.mesh.scale.setScalar(sw.radius);
      const t = sw.life / sw.maxLife;
      sw.material.opacity = Math.max(0, (1 - t) * 0.92);
      if (sw.life >= sw.maxLife) {
        rootGroup.remove(sw.mesh);
        sw.material.dispose();
        shockwaves.splice(i, 1);
      }
    }

    // Update 320 autonomous swarm drones with boids-style swirl / hunt / chaos + shockwave blasts!
    const swarmCfg = getSwarmConfig(swarmMode, overdrive);
    const stepDt = dt * powerMul;
    let tetherIdx = 0;

    if (stepDt > 0) {
      for (let i = 0; i < swarmCount; i++) {
        const i3 = i * 3;
        let px = swarmPos[i3];
        let py = swarmPos[i3 + 1];
        let pz = swarmPos[i3 + 2];
        let vx = swarmVel[i3];
        let vy = swarmVel[i3 + 1];
        let vz = swarmVel[i3 + 2];
        const ph = swarmPhase[i];

        const dist = Math.sqrt(px * px + py * py + pz * pz) + 0.001;
        const targetR = swarmCfg.preferredRadius * (1 + explodeAmount * 0.35);

        // Radial shell pull
        const shellForce = (targetR - dist) * swarmCfg.orbitPull;
        vx += (px / dist) * shellForce * stepDt;
        vy += (py / dist) * shellForce * stepDt;
        vz += (pz / dist) * shellForce * stepDt;

        // Tangential vortex swirl
        const swirl = swarmCfg.swirlStrength;
        vx += (-pz / dist) * swirl * stepDt;
        vz += (px / dist) * swirl * stepDt;
        vy += Math.sin(simTime * 2.2 + ph) * swarmCfg.jitterStrength * stepDt;

        // Chaos turbulence
        if (swarmMode === 'chaos') {
          vx += Math.cos(simTime * 5.2 + ph * 2.1) * swarmCfg.jitterStrength * stepDt;
          vz += Math.sin(simTime * 4.7 + ph * 1.7) * swarmCfg.jitterStrength * stepDt;
        }

        // Cursor / Tap target attraction
        if (hasPointer || swarmMode === 'hunt') {
          const tx = hasPointer ? swarmTargetLocal.x : Math.sin(simTime * 0.9) * 3.1;
          const ty = hasPointer ? swarmTargetLocal.y : Math.cos(simTime * 1.1) * 1.9;
          const tz = hasPointer ? swarmTargetLocal.z : Math.sin(simTime * 0.7) * 2.4;
          const dx = tx - px;
          const dy = ty - py;
          const dz = tz - pz;
          const tDist = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.15;
          const pull = swarmCfg.targetPull / (0.65 + tDist * 0.25);
          vx += (dx / tDist) * pull * stepDt;
          vy += (dy / tDist) * pull * stepDt;
          vz += (dz / tDist) * pull * stepDt;
        }

        // Physical blast from every active expanding shockwave ring
        for (let s = 0; s < shockwaves.length; s++) {
          const sw = shockwaves[s];
          const sx = px - sw.origin.x;
          const sy = py - sw.origin.y;
          const sz = pz - sw.origin.z;
          const sd = Math.sqrt(sx * sx + sy * sy + sz * sz) + 0.001;
          const impulse = computeShockwaveImpulse(sd, sw.radius, 1.35, sw.strength);
          if (impulse > 0) {
            vx += (sx / sd) * impulse * stepDt * 3.2;
            vy += (sy / sd) * impulse * stepDt * 3.2;
            vz += (sz / sd) * impulse * stepDt * 3.2;
          }
        }

        // Mild damping + velocity cap
        const damp = Math.pow(0.76, stepDt);
        vx *= damp;
        vy *= damp;
        vz *= damp;
        const clamped = clampVectorMagnitude(vx, vy, vz, swarmCfg.maxSpeed);
        vx = clamped[0];
        vy = clamped[1];
        vz = clamped[2];

        px += vx * stepDt * swarmCfg.speedMultiplier * 0.55;
        py += vy * stepDt * swarmCfg.speedMultiplier * 0.55;
        pz += vz * stepDt * swarmCfg.speedMultiplier * 0.55;

        // Soft containment sphere
        const nextDist = Math.sqrt(px * px + py * py + pz * pz);
        if (nextDist > 8.6) {
          const pullBack = 8.6 / nextDist;
          px *= pullBack;
          py *= pullBack;
          pz *= pullBack;
        }

        swarmPos[i3] = px;
        swarmPos[i3 + 1] = py;
        swarmPos[i3 + 2] = pz;
        swarmVel[i3] = vx;
        swarmVel[i3 + 1] = vy;
        swarmVel[i3 + 2] = vz;
      }
    }

    // Push drone transforms + update dynamic neural synapse tether lines
    for (let i = 0; i < swarmCount; i++) {
      const i3 = i * 3;
      const px = swarmPos[i3];
      const py = swarmPos[i3 + 1];
      const pz = swarmPos[i3 + 2];
      tmpPos.set(px, py, pz);
      tmpLook.set(px + swarmVel[i3], py + swarmVel[i3 + 1], pz + swarmVel[i3 + 2]);
      tmpObj.position.copy(tmpPos);
      tmpObj.lookAt(tmpLook);
      tmpObj.scale.setScalar(
        swarmScale[i] * (overdrive ? 1.25 : 1.0) * (1 + corePulseFlash * 0.35),
      );
      tmpObj.updateMatrix();
      swarmMesh.setMatrixAt(i, tmpObj.matrix);

      // Connect nearby fast drones to neighbor or central core
      if (tetherIdx < maxTethers && i % 4 === 0) {
        const dSq = px * px + py * py + pz * pz;
        if (dSq < 11.5) {
          const ni = ((i + 7) % swarmCount) * 3;
          const base = tetherIdx * 6;
          tetherPositions[base] = px;
          tetherPositions[base + 1] = py;
          tetherPositions[base + 2] = pz;
          if (dSq < 6.4) {
            tetherPositions[base + 3] = 0;
            tetherPositions[base + 4] = 0;
            tetherPositions[base + 5] = 0;
          } else {
            tetherPositions[base + 3] = swarmPos[ni];
            tetherPositions[base + 4] = swarmPos[ni + 1];
            tetherPositions[base + 5] = swarmPos[ni + 2];
          }
          tetherIdx += 1;
        }
      }
    }
    swarmMesh.instanceMatrix.needsUpdate = true;
    tetherGeo.setDrawRange(0, tetherIdx * 2);
    tetherGeo.attributes.position.needsUpdate = true;

    monolithGroup.rotation.y = simTime * 0.045;
    motes.rotation.y = -simTime * 0.025;

    if (camGoal) {
      camera.position.lerp(camGoal.pos, Math.min(1, dt * 6));
      controls.target.lerp(camGoal.target, Math.min(1, dt * 6));
      if (
        camera.position.distanceTo(camGoal.pos) < 0.04 &&
        controls.target.distanceTo(camGoal.target) < 0.04
      ) {
        camGoal = null;
      }
    }

    if (controls.enabled) {
      controls.update();
    }
    renderer.render(scene, camera);
    afterDraw();
    reportOrbitAngle();

    if (
      shouldAnimateContinuously() ||
      camGoal ||
      pendingRender ||
      shockwaves.length > 0 ||
      Math.abs(targetExplode - explodeAmount) > 0.005
    ) {
      pendingRender = false;
      rafId = requestAnimationFrame(renderFrame);
    }
  };

  function requestRender() {
    if (disposed) return;
    pendingRender = true;
    if (!rafId) {
      lastFrameTime = performance.now();
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  controls.addEventListener('change', () => {
    reportOrbitAngle();
    if (!shouldAnimateContinuously()) {
      requestRender();
    }
  });
  controls.addEventListener('start', () => {
    camGoal = null;
  });

  const handleVisibility = () => {
    if (document.hidden) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      requestRender();
    }
  };
  document.addEventListener('visibilitychange', handleVisibility);

  const resizeObserver = new ResizeObserver(() => {
    if (disposed) return;
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    if (w === 0 || h === 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    requestRender();
  });
  resizeObserver.observe(container);

  reportOrbitAngle(true);
  renderer.render(scene, camera);
  requestRender();

  const applyCameraPreset = (preset: CameraPreset) => {
    const compact = (container.clientWidth || window.innerWidth) < 900;
    const distScale = compact ? 1.24 : 1.0;
    if (preset === 'hero') {
      camGoal = {
        pos: new THREE.Vector3(
          compact ? 0 : 0.35,
          compact ? 0.65 : 0.85,
          (orbitMode ? 9.8 : 9.1) * distScale,
        ),
        target: new THREE.Vector3(0, 0, 0),
      };
    } else if (preset === 'front') {
      camGoal = {
        pos: new THREE.Vector3(0, 0.2, 9.2 * distScale),
        target: new THREE.Vector3(0, 0, 0),
      };
    } else if (preset === 'top') {
      camGoal = {
        pos: new THREE.Vector3(0, 10.6 * distScale, 0.85),
        target: new THREE.Vector3(0, 0, 0),
      };
    } else if (preset === 'close') {
      camGoal = {
        pos: new THREE.Vector3(0.45, 0.25, 4.9 * distScale),
        target: new THREE.Vector3(0, 0, 0),
      };
    }
    requestRender();
  };

  return {
    updateAccent(nextAccent: AccentId) {
      accentTheme = ACCENT_THEMES[nextAccent];
      applyAccentColors(accentTheme.threeHex);
      requestRender();
    },

    updatePowerMode(mode: PowerMode) {
      powerMode = mode;
      requestRender();
    },

    updateProjects(projects: readonly ProjectItem[]) {
      buildSatellites(projects);
      requestRender();
    },

    setExplode(value: number) {
      targetExplode = Math.max(0, Math.min(1, value));
      requestRender();
    },

    setCameraPreset(preset: CameraPreset) {
      applyCameraPreset(preset);
    },

    setOrbitMode(enabled: boolean) {
      orbitMode = enabled;
      applyInteractionMode(enabled);
      if (enabled) {
        applyCameraPreset('hero');
      } else {
        targetExplode = 0;
        const compact = (container.clientWidth || window.innerWidth) < 900;
        camGoal = {
          pos: new THREE.Vector3(compact ? 0 : 0.35, compact ? 0.65 : 0.85, compact ? 12.2 : 9.1),
          target: new THREE.Vector3(0, 0, 0),
        };
      }
      requestRender();
    },

    setScrollStage(stage: number) {
      scrollStage = stage;
      requestRender();
    },

    setSwarmMode(mode: SwarmMode) {
      swarmMode = mode;
      // Give drones a crisp scatter kick on every mode change!
      for (let i = 0; i < swarmCount; i++) {
        const i3 = i * 3;
        swarmVel[i3] += (Math.random() - 0.5) * 4.5;
        swarmVel[i3 + 1] += (Math.random() - 0.5) * 4.5;
        swarmVel[i3 + 2] += (Math.random() - 0.5) * 4.5;
      }
      corePulseFlash = 0.65;
      requestRender();
    },

    setOverdrive(enabled: boolean) {
      overdrive = enabled;
      if (!enabled) {
        applyAccentColors(accentTheme.threeHex);
      } else {
        spawnShockwave();
      }
      requestRender();
    },

    triggerShockwave(originX?: number, originY?: number) {
      spawnShockwave(originX, originY);
    },

    resetCamera() {
      targetExplode = 0;
      applyCameraPreset('hero');
    },

    getOrbitAngle() {
      return computeOrbitAngleDeg();
    },

    getSwarmCount() {
      return swarmCount;
    },

    dispose() {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pointermove', handleWindowPointerMove);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handleCanvasPointerDown);
      renderer.domElement.removeEventListener('pointermove', handleCanvasPointerMove);
      renderer.domElement.removeEventListener('pointerup', handleCanvasPointerUp);
      controls.dispose();
      clearSatellites();
      shockwaves.forEach((sw) => {
        rootGroup.remove(sw.mesh);
        sw.material.dispose();
      });
      disposables.forEach((d) => d.dispose());
      envTarget.dispose();
      if (isWebGL2 && activeFence) {
        (gl as WebGL2RenderingContext).deleteSync(activeFence);
        activeFence = null;
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
