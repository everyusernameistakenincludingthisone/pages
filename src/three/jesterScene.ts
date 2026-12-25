import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { ProjectItem } from '../data/projects';
import type { PowerMode } from '../data/theme';

export type CameraPreset = 'hero' | 'front' | 'top' | 'close';

export interface JesterSceneCallbacks {
  onSelectProject: (projectId: string) => void;
  onHoverProject: (projectId: string | null) => void;
  onOrbitChange?: (azimuthDeg: number) => void;
  onContextError?: () => void;
}

export interface JesterSceneController {
  setAccentColor: (hex: number) => void;
  setPowerMode: (mode: PowerMode) => void;
  setExplode: (amount: number) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  setScrollProgress: (progress: number) => void;
  setOrbitMode: (enabled: boolean) => void;
  focusProject: (projectId: string | null) => void;
  dispose: () => void;
}

// Reusable scratch math objects outside render loop (zero per-frame GC)
const _scratchVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createBrushedBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const v = 110 + ((y * 37) % 36);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.35)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorGridTexture(accentHex: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  const c = new THREE.Color(accentHex);
  const rgb = `${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)}`;

  const cx = 256;
  const cy = 256;
  for (const r of [64, 128, 192, 246]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(${rgb}, ${r === 246 ? 0.3 : 0.14})`;
    ctx.lineWidth = r === 246 ? 2 : 1;
    ctx.stroke();
  }

  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 48, cy + Math.sin(a) * 48);
    ctx.lineTo(cx + Math.cos(a) * 246, cy + Math.sin(a) * 246);
    ctx.strokeStyle = `rgba(${rgb}, 0.11)`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMaskShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, -1.12);
  s.bezierCurveTo(0.32, -1.06, 0.56, -0.78, 0.7, -0.45);
  s.bezierCurveTo(0.84, -0.15, 0.94, 0.14, 0.9, 0.44);
  s.bezierCurveTo(0.86, 0.74, 0.68, 0.96, 0.42, 0.96);
  s.bezierCurveTo(0.22, 0.96, 0.08, 0.76, 0, 0.66);
  s.bezierCurveTo(-0.08, 0.76, -0.22, 0.96, -0.42, 0.96);
  s.bezierCurveTo(-0.68, 0.96, -0.86, 0.74, -0.9, 0.44);
  s.bezierCurveTo(-0.94, 0.14, -0.84, -0.15, -0.7, -0.45);
  s.bezierCurveTo(-0.56, -0.78, -0.32, -1.06, 0, -1.12);

  const leftEye = new THREE.Path();
  leftEye.moveTo(-0.64, 0.28);
  leftEye.bezierCurveTo(-0.46, 0.42, -0.22, 0.34, -0.12, 0.16);
  leftEye.bezierCurveTo(-0.28, 0.04, -0.52, 0.06, -0.64, 0.28);
  s.holes.push(leftEye);

  const rightEye = new THREE.Path();
  rightEye.moveTo(0.64, 0.28);
  rightEye.bezierCurveTo(0.46, 0.42, 0.22, 0.34, 0.12, 0.16);
  rightEye.bezierCurveTo(0.28, 0.04, 0.52, 0.06, 0.64, 0.28);
  s.holes.push(rightEye);

  const smile = new THREE.Path();
  smile.moveTo(-0.54, -0.26);
  smile.bezierCurveTo(-0.24, -0.52, 0.24, -0.52, 0.54, -0.26);
  smile.bezierCurveTo(0.3, -0.82, -0.3, -0.82, -0.54, -0.26);
  s.holes.push(smile);

  return s;
}

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  hero: { pos: [0.4, 1.15, 8.6], target: [0, 0, 0] },
  front: { pos: [0, 0.15, 7.6], target: [0, 0, 0] },
  top: { pos: [0, 8.8, 2.8], target: [0, 0, 0] },
  close: { pos: [1.0, 0.4, 4.4], target: [0, 0.05, 0] },
};

export function mountJesterScene(
  container: HTMLElement,
  projects: readonly ProjectItem[],
  initialAccentHex: number,
  initialPowerMode: PowerMode,
  callbacks: JesterSceneCallbacks,
): JesterSceneController {
  const isSoftwareGl = detectSoftwareWebGL();
  let currentPowerMode: PowerMode = initialPowerMode;
  let targetExplode = 0;
  let currentExplode = 0;
  let targetScroll = 0;
  let currentScroll = 0;
  let orbitMode = false;
  let hoveredProjectId: string | null = null;
  let selectedProjectId: string | null = null;
  let cameraTransitionActive = false;
  let disposed = false;

  const width = Math.max(container.clientWidth, 320);
  const height = Math.max(container.clientHeight, 320);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 1);

  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.touchAction = 'pan-y';
  renderer.domElement.setAttribute(
    'aria-label',
    'Interactive 3D Cybernetic Jester Core and Project Constellation',
  );
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  scene.fog = new THREE.FogExp2(0x000000, 0.022);

  // Studio IBL environment
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 120);
  camera.position.set(...CAMERA_PRESETS.hero.pos);

  // Full 360° OrbitControls — scroll wheel yields to page scroll until Orbit Mode is toggled on
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableRotate = true;
  controls.rotateSpeed = 0.85;
  controls.enablePan = false;
  controls.enableZoom = false; // Enabled in Orbit Mode so page scroll works naturally
  controls.minDistance = 3.2;
  controls.maxDistance = 15.0;
  controls.minPolarAngle = 0.12;
  controls.maxPolarAngle = Math.PI - 0.12;
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.07;
  controls.target.set(...CAMERA_PRESETS.hero.target);
  controls.update();

  // Lighting rig
  const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.55);
  keyLight.position.set(6, 6.5, 3.6);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.left = -6;
  keyLight.shadow.camera.right = 6;
  keyLight.shadow.camera.top = 6;
  keyLight.shadow.camera.bottom = -6;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x050508, 0.68);
  scene.add(hemiLight);

  const rimLight = new THREE.DirectionalLight(initialAccentHex, 1.45);
  rimLight.position.set(-5.5, 3.5, -5);
  scene.add(rimLight);

  const corePointLight = new THREE.PointLight(initialAccentHex, 2.8, 13, 1.8);
  corePointLight.position.set(-1.2, 0.4, 2.0);
  scene.add(corePointLight);

  // Disposable resource lists
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const bumpTex = createBrushedBumpTexture();
  const shadowTex = createContactShadowTexture();
  let gridTex = createFloorGridTexture(initialAccentHex);
  textures.push(bumpTex, shadowTex, gridTex);

  const maskFrontMat = new THREE.MeshPhysicalMaterial({
    color: initialAccentHex,
    emissive: initialAccentHex,
    emissiveIntensity: 0.14,
    metalness: 0.72,
    roughness: 0.24,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    bumpMap: bumpTex,
    bumpScale: 0.015,
  });

  const maskBackMat = new THREE.MeshStandardMaterial({
    color: 0x040507,
    metalness: 0.25,
    roughness: 0.82,
    bumpMap: bumpTex,
    bumpScale: 0.02,
  });

  const spireMat = new THREE.MeshStandardMaterial({
    color: 0x0d262e,
    metalness: 0.65,
    roughness: 0.34,
  });

  const bellTipMat = new THREE.MeshPhysicalMaterial({
    color: initialAccentHex,
    emissive: initialAccentHex,
    emissiveIntensity: 0.58,
    metalness: 0.88,
    roughness: 0.16,
    clearcoat: 0.9,
  });

  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xd4d4d8,
    metalness: 0.9,
    roughness: 0.22,
  });

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x565e70,
    emissive: 0x111827,
    emissiveIntensity: 0.45,
    metalness: 0.88,
    roughness: 0.22,
  });

  const orbitGlowMat = new THREE.MeshBasicMaterial({
    color: initialAccentHex,
    transparent: true,
    opacity: 0.62,
  });

  const aliveNodeMat = new THREE.MeshPhysicalMaterial({
    color: initialAccentHex,
    emissive: initialAccentHex,
    emissiveIntensity: 0.68,
    metalness: 0.25,
    roughness: 0.14,
    clearcoat: 1.0,
  });

  const deadNodeMat = new THREE.MeshStandardMaterial({
    color: 0x4b5263,
    emissive: 0x12151c,
    emissiveIntensity: 0.35,
    metalness: 0.72,
    roughness: 0.44,
  });

  const deadEdgeMat = new THREE.LineBasicMaterial({
    color: initialAccentHex,
    transparent: true,
    opacity: 0.42,
  });

  const monolithMat = new THREE.MeshStandardMaterial({
    color: 0x0b0d13,
    metalness: 0.78,
    roughness: 0.32,
    bumpMap: bumpTex,
    bumpScale: 0.02,
  });

  const wireframeMat = new THREE.LineBasicMaterial({
    color: initialAccentHex,
    transparent: true,
    opacity: 0.45,
  });

  materials.push(
    maskFrontMat,
    maskBackMat,
    spireMat,
    bellTipMat,
    collarMat,
    ringMat,
    orbitGlowMat,
    aliveNodeMat,
    deadNodeMat,
    deadEdgeMat,
    monolithMat,
    wireframeMat,
  );

  // Scroll choreography wrapper so camera orbit NEVER fights scroll transitions
  const scrollStage = new THREE.Group();
  scene.add(scrollStage);

  const rootGroup = new THREE.Group();
  scrollStage.add(rootGroup);

  const jesterCore = new THREE.Group();
  jesterCore.position.set(0, 0.2, 0);
  rootGroup.add(jesterCore);

  // 1. Sculpted Jester Mask
  const maskShape = createMaskShape();
  const maskGeo = new THREE.ExtrudeGeometry(maskShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 24,
  });
  maskGeo.center();
  geometries.push(maskGeo);

  const maskFrontMesh = new THREE.Mesh(maskGeo, maskFrontMat);
  maskFrontMesh.castShadow = !isSoftwareGl;
  maskFrontMesh.receiveShadow = true;
  maskFrontMesh.userData.baseZ = 0.08;
  jesterCore.add(maskFrontMesh);

  // 2. Obsidian backing plate
  const backPlateGeo = new THREE.CylinderGeometry(0.86, 0.62, 0.12, 24);
  backPlateGeo.rotateX(Math.PI / 2);
  geometries.push(backPlateGeo);
  const maskBackMesh = new THREE.Mesh(backPlateGeo, maskBackMat);
  maskBackMesh.position.set(0, -0.02, -0.14);
  maskBackMesh.userData.baseZ = -0.14;
  jesterCore.add(maskBackMesh);

  // 3. Nose bridge ridge
  const noseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.45, 0.17),
    new THREE.Vector3(0, 0.14, 0.24),
    new THREE.Vector3(0, -0.08, 0.22),
  ]);
  const crestGeo = new THREE.TubeGeometry(noseCurve, 12, 0.036, 8, false);
  geometries.push(crestGeo);
  const crestMesh = new THREE.Mesh(crestGeo, maskBackMat);
  crestMesh.userData.baseZ = 0.02;
  jesterCore.add(crestMesh);

  // 4-5. 9 Tapered Harlequin Spires + Collars + Bell Orbs
  const spiresGroup = new THREE.Group();
  jesterCore.add(spiresGroup);

  const spireTips: Array<{ group: THREE.Group; dir: THREE.Vector3 }> = [];
  const bellGeo = new THREE.SphereGeometry(0.085, 16, 16);
  const collarGeo = new THREE.TorusGeometry(0.06, 0.018, 8, 20);
  geometries.push(bellGeo, collarGeo);

  const spireCount = 9;
  for (let i = 0; i < spireCount; i += 1) {
    const baseAngle = (i / spireCount) * Math.PI * 2 + 0.2;
    const armGroup = new THREE.Group();
    const r0 = 0.62;
    const r1 = 1.42;
    const r2 = 2.08 + (i % 2) * 0.16;
    const twist = 0.56;

    const p0 = new THREE.Vector3(Math.cos(baseAngle) * r0, Math.sin(baseAngle) * r0, -0.1);
    const p1 = new THREE.Vector3(
      Math.cos(baseAngle + twist * 0.42) * r1,
      Math.sin(baseAngle + twist * 0.42) * r1,
      -0.02,
    );
    const p2 = new THREE.Vector3(
      Math.cos(baseAngle + twist) * r2,
      Math.sin(baseAngle + twist) * r2,
      0.06,
    );

    const curve = new THREE.CatmullRomCurve3([p0, p1, p2]);
    const tubeGeo = new THREE.TubeGeometry(curve, 20, 0.16, 8, false);
    const posAttr = tubeGeo.attributes.position;
    for (let v = 0; v < posAttr.count; v += 1) {
      const vx = posAttr.getX(v);
      const vy = posAttr.getY(v);
      const vz = posAttr.getZ(v);
      const dist = Math.hypot(vx, vy);
      const t = THREE.MathUtils.clamp((dist - r0) / (r2 - r0), 0, 1);
      const centerPt = curve.getPoint(t);
      const scale = THREE.MathUtils.lerp(1.15, 0.18, t);
      posAttr.setXYZ(
        v,
        centerPt.x + (vx - centerPt.x) * scale,
        centerPt.y + (vy - centerPt.y) * scale,
        centerPt.z + (vz - centerPt.z) * scale * 0.55,
      );
    }
    tubeGeo.computeVertexNormals();
    geometries.push(tubeGeo);

    const spireMesh = new THREE.Mesh(tubeGeo, spireMat);
    spireMesh.castShadow = !isSoftwareGl;
    armGroup.add(spireMesh);

    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.position.copy(p2);
    collar.lookAt(p1);
    armGroup.add(collar);

    const bell = new THREE.Mesh(bellGeo, bellTipMat);
    bell.position.copy(p2).addScaledVector(p2.clone().normalize(), 0.075);
    armGroup.add(bell);

    const dir = new THREE.Vector3(
      Math.cos(baseAngle + twist * 0.5),
      Math.sin(baseAngle + twist * 0.5),
      0,
    ).normalize();
    spireTips.push({ group: armGroup, dir });
    spiresGroup.add(armGroup);
  }

  // 6. 3 Visible Glowing Orbital Telemetry Rings + 18 Project Satellites
  const orbitConfigs = [
    { creator: 'ai' as const, radius: 2.9, tiltX: 0.42, tiltZ: -0.24, speed: 0.25 },
    { creator: 'me' as const, radius: 3.55, tiltX: -0.48, tiltZ: 0.32, speed: -0.19 },
    { creator: 'both' as const, radius: 4.15, tiltX: 0.22, tiltZ: 0.5, speed: 0.14 },
  ];

  const orbitGroups: Array<{
    group: THREE.Group;
    baseRadius: number;
    speed: number;
    ringMesh: THREE.Mesh;
    glowMesh: THREE.Mesh;
    sweepMesh: THREE.Mesh;
  }> = [];

  const aliveGeo = new THREE.OctahedronGeometry(0.21, 0);
  const deadGeo = new THREE.DodecahedronGeometry(0.17, 0);
  const deadEdgesGeo = new THREE.EdgesGeometry(deadGeo, 15);
  const nodeHaloGeo = new THREE.TorusGeometry(0.3, 0.018, 8, 28);
  geometries.push(aliveGeo, deadGeo, deadEdgesGeo, nodeHaloGeo);

  const interactableNodes: THREE.Mesh[] = [];
  const nodeMeta = new Map<
    string,
    {
      mesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
      isAlive: boolean;
      basePos: THREE.Vector3;
      radialDir: THREE.Vector3;
      halo?: THREE.Mesh;
    }
  >();

  for (const cfg of orbitConfigs) {
    const orbitGroup = new THREE.Group();
    orbitGroup.rotation.set(cfg.tiltX, 0, cfg.tiltZ);

    const ringGeo = new THREE.TorusGeometry(cfg.radius, 0.022, 10, 96);
    ringGeo.rotateX(Math.PI / 2);
    const glowGeo = new THREE.TorusGeometry(cfg.radius, 0.01, 8, 96);
    glowGeo.rotateX(Math.PI / 2);
    const sweepGeo = new THREE.TorusGeometry(cfg.radius, 0.028, 8, 42, Math.PI * 0.45);
    sweepGeo.rotateX(Math.PI / 2);
    geometries.push(ringGeo, glowGeo, sweepGeo);

    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    const glowMesh = new THREE.Mesh(glowGeo, orbitGlowMat);
    const sweepMesh = new THREE.Mesh(sweepGeo, bellTipMat);
    orbitGroup.add(ringMesh, glowMesh, sweepMesh);

    const groupProjects = projects.filter((p) => p.creator === cfg.creator);
    groupProjects.forEach((project, idx) => {
      const angle = (idx / Math.max(groupProjects.length, 1)) * Math.PI * 2;
      const isAlive = project.status === 'alive';
      const nodeMat = (isAlive ? aliveNodeMat : deadNodeMat).clone();
      materials.push(nodeMat);

      const nodeMesh = new THREE.Mesh(isAlive ? aliveGeo : deadGeo, nodeMat);
      const px = Math.cos(angle) * cfg.radius;
      const pz = Math.sin(angle) * cfg.radius;
      nodeMesh.position.set(px, 0, pz);
      nodeMesh.castShadow = !isSoftwareGl;
      nodeMesh.userData.projectId = project.id;
      nodeMesh.layers.enable(1);

      let halo: THREE.Mesh | undefined;
      if (isAlive) {
        halo = new THREE.Mesh(nodeHaloGeo, bellTipMat);
        halo.rotation.x = Math.PI / 2;
        nodeMesh.add(halo);
      } else {
        const edgeOutline = new THREE.LineSegments(deadEdgesGeo, deadEdgeMat);
        nodeMesh.add(edgeOutline);
      }

      orbitGroup.add(nodeMesh);
      interactableNodes.push(nodeMesh);
      nodeMeta.set(project.id, {
        mesh: nodeMesh,
        mat: nodeMat,
        isAlive,
        basePos: new THREE.Vector3(px, 0, pz),
        radialDir: new THREE.Vector3(px, 0, pz).normalize(),
        halo,
      });
    });

    rootGroup.add(orbitGroup);
    orbitGroups.push({
      group: orbitGroup,
      baseRadius: cfg.radius,
      speed: cfg.speed,
      ringMesh,
      glowMesh,
      sweepMesh,
    });
  }

  // 7. Ambient Scroll-Corridor 3D Objects (Cybernetic Monoliths & Wireframe Relics)
  const monolithBodyGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.2, 6);
  const monolithCoreGeo = new THREE.BoxGeometry(0.08, 1.5, 0.08);
  const monolithRingGeo = new THREE.TorusGeometry(0.36, 0.02, 8, 24);
  const relicGeo = new THREE.OctahedronGeometry(0.42, 0);
  const relicEdgesGeo = new THREE.EdgesGeometry(relicGeo, 15);
  geometries.push(monolithBodyGeo, monolithCoreGeo, monolithRingGeo, relicGeo, relicEdgesGeo);

  const monolithGroup = new THREE.Group();
  scene.add(monolithGroup);

  const floatingRelics: Array<{ group: THREE.Group; baseY: number; speed: number; phase: number }> = [];
  const monolithPositions: Array<[number, number, number, number]> = [
    [-5.8, -1.5, -3.5, 0.3],
    [6.1, -3.2, -4.2, -0.4],
    [-6.2, -6.4, -2.8, 0.5],
    [5.6, -8.5, -3.2, -0.25],
  ];

  monolithPositions.forEach(([x, y, z, rotZ], i) => {
    const mGroup = new THREE.Group();
    mGroup.position.set(x, y, z);
    mGroup.rotation.z = rotZ;

    const body = new THREE.Mesh(monolithBodyGeo, monolithMat);
    const core = new THREE.Mesh(monolithCoreGeo, bellTipMat);
    const collar = new THREE.Mesh(monolithRingGeo, collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.55;
    const cage = new THREE.LineSegments(relicEdgesGeo, wireframeMat);
    cage.position.y = 1.45;

    mGroup.add(body, core, collar, cage);
    monolithGroup.add(mGroup);
    floatingRelics.push({ group: mGroup, baseY: y, speed: 0.45 + i * 0.12, phase: i * 1.4 });
  });

  // 8. Grounded telemetry floor & contact shadow
  const floorGeo = new THREE.CircleGeometry(7.8, 64);
  floorGeo.rotateX(-Math.PI / 2);
  geometries.push(floorGeo);

  const floorGridMat = new THREE.MeshBasicMaterial({
    map: gridTex,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  materials.push(floorGridMat);

  const floorMesh = new THREE.Mesh(floorGeo, floorGridMat);
  floorMesh.position.set(0, -2.6, 0);
  rootGroup.add(floorMesh);

  const shadowGeo = new THREE.CircleGeometry(2.6, 32);
  shadowGeo.rotateX(-Math.PI / 2);
  geometries.push(shadowGeo);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });
  materials.push(shadowMat);
  const contactShadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadowMesh.position.set(0, -2.58, 0);
  rootGroup.add(contactShadowMesh);

  const plinthGeo = new THREE.TorusGeometry(2.3, 0.045, 10, 64);
  plinthGeo.rotateX(Math.PI / 2);
  geometries.push(plinthGeo);
  const plinthMesh = new THREE.Mesh(plinthGeo, maskBackMat);
  plinthMesh.position.set(0, -2.56, 0);
  rootGroup.add(plinthMesh);

  // 9. Instanced data motes across full 3D space
  const moteCount = 180;
  const moteGeo = new THREE.OctahedronGeometry(0.035, 0);
  const moteMat = new THREE.MeshBasicMaterial({ color: initialAccentHex });
  geometries.push(moteGeo);
  materials.push(moteMat);
  const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < moteCount; i += 1) {
    const r = 4.6 + (i % 9) * 0.72;
    const theta = (i * 2.39996) % (Math.PI * 2);
    const y = ((i % 25) - 12) * 0.48;
    dummy.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r);
    const s = 0.65 + (i % 5) * 0.22;
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    motes.setMatrixAt(i, dummy.matrix);
  }
  motes.instanceMatrix.needsUpdate = true;
  motes.computeBoundingSphere();
  scene.add(motes);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  let frameId = 0;
  let renderBusy = false;
  let renderDirty = false;
  let lastTime = performance.now();
  let elapsed = 0;
  let continuousLoopRunning = false;
  let cursorParallaxX = 0;
  let cursorParallaxY = 0;
  let isDesktopLayout = width >= 1024;
  if (!isDesktopLayout) {
    camera.position.set(0.15, 2.0, 11.2);
    controls.update();
  }

  function shouldRunContinuousLoop(): boolean {
    if (disposed) return false;
    if (currentPowerMode === 'battery') return false;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    return true;
  }

  function applySceneTransforms(dt: number, animate: boolean) {
    currentExplode = THREE.MathUtils.damp(currentExplode, targetExplode, 7, dt);
    currentScroll = THREE.MathUtils.damp(currentScroll, targetScroll, 6, dt);

    // Choreography on scrollStage (moves hero right on desktop, centered low below mobile hero, then weaves per chapter!)
    const heroWeight = Math.max(0, 1 - currentScroll * 3.4);
    const chapterSweepX = orbitMode
      ? 0
      : isDesktopLayout
        ? heroWeight * 2.05 + (1 - heroWeight) * Math.sin(currentScroll * Math.PI * 3.2) * 1.35
        : 0;
    const targetStageY = orbitMode
      ? 0
      : isDesktopLayout
        ? currentScroll * 0.55
        : heroWeight * -0.95 + (1 - heroWeight) * 0.2;
    const targetStageZ = orbitMode ? 0 : -currentScroll * 1.35;
    const targetStageYaw = orbitMode ? 0 : currentScroll * 0.85;

    scrollStage.position.x = THREE.MathUtils.damp(scrollStage.position.x, chapterSweepX, 6, dt);
    scrollStage.position.y = THREE.MathUtils.damp(scrollStage.position.y, targetStageY, 6, dt);
    scrollStage.position.z = THREE.MathUtils.damp(scrollStage.position.z, targetStageZ, 6, dt);
    scrollStage.rotation.y = THREE.MathUtils.damp(scrollStage.rotation.y, targetStageYaw, 5, dt);

    // Scroll-driven monolith corridor traversal
    monolithGroup.position.y = currentScroll * 8.2;
    for (let i = 0; i < floatingRelics.length; i += 1) {
      const relic = floatingRelics[i];
      if (animate) {
        relic.group.rotation.y += dt * relic.speed;
        relic.group.position.y = relic.baseY + Math.sin(elapsed * 0.9 + relic.phase) * 0.25;
      }
    }

    // Explode layers
    const activeExplode = Math.min(1, currentExplode + (orbitMode ? 0 : currentScroll * 0.14));
    maskFrontMesh.position.z = (maskFrontMesh.userData.baseZ as number) + activeExplode * 0.65;
    maskBackMesh.position.z = (maskBackMesh.userData.baseZ as number) - activeExplode * 0.55;
    crestMesh.position.z = (crestMesh.userData.baseZ as number) + activeExplode * 0.95;

    for (let i = 0; i < spireTips.length; i += 1) {
      const tip = spireTips[i];
      tip.group.position.copy(tip.dir).multiplyScalar(activeExplode * 0.72);
    }

    nodeMeta.forEach((meta, id) => {
      const isSelected = id === selectedProjectId;
      const isHovered = id === hoveredProjectId;
      const targetScale = isSelected ? 1.6 : isHovered ? 1.35 : 1.0;
      const nextScale = THREE.MathUtils.damp(meta.mesh.scale.x, targetScale, 10, dt);
      meta.mesh.scale.setScalar(nextScale);
      meta.mesh.position.copy(meta.basePos).addScaledVector(meta.radialDir, activeExplode * 0.55);

      if (meta.halo) {
        meta.halo.rotation.z = elapsed * 1.3;
      }
      if (animate) {
        meta.mesh.rotation.y += dt * (meta.isAlive ? 1.35 : 0.5);
      }
    });

    for (let i = 0; i < orbitGroups.length; i += 1) {
      const og = orbitGroups[i];
      const ringScale = 1 + (activeExplode * 0.55) / og.baseRadius;
      og.ringMesh.scale.setScalar(ringScale);
      og.glowMesh.scale.setScalar(ringScale);
      og.sweepMesh.scale.setScalar(ringScale);
      if (animate) {
        og.group.rotation.y += dt * og.speed * (currentPowerMode === 'balanced' ? 0.65 : 1);
      }
    }

    if (animate) {
      jesterCore.position.y = 0.2 + Math.sin(elapsed * 1.35) * 0.08;
      jesterCore.rotation.y =
        Math.sin(elapsed * 0.45) * 0.16 + cursorParallaxX * 0.14;
      jesterCore.rotation.x = cursorParallaxY * 0.08;
      motes.rotation.y += dt * 0.035;
    }

    if (cameraTransitionActive) {
      const factor = 1 - Math.exp(-5.5 * dt);
      camera.position.lerp(_targetCamPos, factor);
      controls.target.lerp(_targetLookAt, factor);
      if (
        camera.position.distanceTo(_targetCamPos) < 0.03 &&
        controls.target.distanceTo(_targetLookAt) < 0.03
      ) {
        camera.position.copy(_targetCamPos);
        controls.target.copy(_targetLookAt);
        cameraTransitionActive = false;
      }
    }

    controls.update();
  }

  function afterDraw(cb: () => void) {
    if (disposed) return;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function requestRender() {
    if (disposed || continuousLoopRunning) return;
    if (renderBusy) {
      renderDirty = true;
      return;
    }
    renderBusy = true;
    frameId = requestAnimationFrame(() => {
      if (disposed) return;
      renderDirty = false;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      applySceneTransforms(dt, false);
      renderer.render(scene, camera);
      const stillTransitioning =
        cameraTransitionActive ||
        Math.abs(currentExplode - targetExplode) > 0.005 ||
        Math.abs(currentScroll - targetScroll) > 0.005;
      const done = () => {
        renderBusy = false;
        if (renderDirty || stillTransitioning) requestRender();
      };
      if (isSoftwareGl) afterDraw(done);
      else done();
    });
  }

  function tick() {
    if (disposed || !continuousLoopRunning) return;
    const now = performance.now();
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;
    applySceneTransforms(dt, true);
    renderer.render(scene, camera);
    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  function syncLoopMode() {
    cancelAnimationFrame(frameId);
    window.clearTimeout(frameId);
    if (shouldRunContinuousLoop()) {
      continuousLoopRunning = true;
      lastTime = performance.now();
      tick();
    } else {
      continuousLoopRunning = false;
      requestRender();
    }
  }

  const onControlStart = () => {
    cameraTransitionActive = false;
  };
  const onControlChange = () => {
    const azDeg = Math.round(THREE.MathUtils.radToDeg(controls.getAzimuthalAngle()));
    callbacks.onOrbitChange?.(azDeg);
    if (!continuousLoopRunning) requestRender();
  };
  controls.addEventListener('start', onControlStart);
  controls.addEventListener('change', onControlChange);

  let lastMoveTime = 0;
  let pointerDownPos = { x: 0, y: 0 };

  const updatePointer = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };

  const onPointerDown = (e: PointerEvent) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  const onWindowPointerMove = (e: PointerEvent) => {
    cursorParallaxX = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
    cursorParallaxY = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;

    const now = performance.now();
    if (now - lastMoveTime < 45) return;
    lastMoveTime = now;
    updatePointer(e);
    _raycaster.setFromCamera(_pointer, camera);
    _raycaster.layers.set(1);
    const hits = _raycaster.intersectObjects(interactableNodes, false);
    const hitId = hits.length > 0 ? (hits[0].object.userData.projectId as string) : null;
    if (hitId !== hoveredProjectId) {
      hoveredProjectId = hitId;
      renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
      callbacks.onHoverProject(hitId);
      if (!continuousLoopRunning) requestRender();
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (dist > 6) return;
    updatePointer(e);
    _raycaster.setFromCamera(_pointer, camera);
    _raycaster.layers.set(1);
    const hits = _raycaster.intersectObjects(interactableNodes, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData.projectId as string;
      selectedProjectId = id;
      callbacks.onSelectProject(id);
      if (!continuousLoopRunning) requestRender();
    }
  };

  renderer.domElement.style.cursor = 'grab';
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointermove', onWindowPointerMove);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(frameId);
    window.clearTimeout(frameId);
    callbacks.onContextError?.();
  };
  const onContextRestored = () => {
    syncLoopMode();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

  const resizeObserver = new ResizeObserver((entries) => {
    if (disposed) return;
    const entry = entries[0];
    if (!entry) return;
    const w = Math.max(Math.round(entry.contentRect.width), 100);
    const h = Math.max(Math.round(entry.contentRect.height), 100);
    isDesktopLayout = w >= 1024;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (!continuousLoopRunning) requestRender();
  });
  resizeObserver.observe(container);

  syncLoopMode();

  return {
    setAccentColor(hex: number) {
      maskFrontMat.color.setHex(hex);
      maskFrontMat.emissive.setHex(hex);
      bellTipMat.color.setHex(hex);
      bellTipMat.emissive.setHex(hex);
      aliveNodeMat.color.setHex(hex);
      aliveNodeMat.emissive.setHex(hex);
      orbitGlowMat.color.setHex(hex);
      deadEdgeMat.color.setHex(hex);
      wireframeMat.color.setHex(hex);
      nodeMeta.forEach((meta) => {
        if (meta.isAlive) {
          meta.mat.color.setHex(hex);
          meta.mat.emissive.setHex(hex);
        }
      });
      rimLight.color.setHex(hex);
      corePointLight.color.setHex(hex);
      moteMat.color.setHex(hex);
      const nextGrid = createFloorGridTexture(hex);
      floorGridMat.map = nextGrid;
      floorGridMat.needsUpdate = true;
      gridTex.dispose();
      gridTex = nextGrid;
      if (!continuousLoopRunning) requestRender();
    },
    setPowerMode(mode: PowerMode) {
      currentPowerMode = mode;
      syncLoopMode();
    },
    setExplode(amount: number) {
      targetExplode = THREE.MathUtils.clamp(amount, 0, 1);
      if (!continuousLoopRunning) requestRender();
    },
    setCameraPreset(preset: CameraPreset) {
      const p = CAMERA_PRESETS[preset];
      if (!isDesktopLayout && preset === 'hero') {
        _targetCamPos.set(0.15, 2.0, 11.2);
      } else {
        _targetCamPos.set(...p.pos);
      }
      _targetLookAt.set(...p.target);
      cameraTransitionActive = true;
      if (!continuousLoopRunning) requestRender();
    },
    setScrollProgress(progress: number) {
      targetScroll = THREE.MathUtils.clamp(progress, 0, 1);
      if (!continuousLoopRunning) requestRender();
    },
    setOrbitMode(enabled: boolean) {
      orbitMode = enabled;
      controls.enableZoom = enabled;
      renderer.domElement.style.touchAction = enabled ? 'none' : 'pan-y';
      if (enabled) {
        cameraTransitionActive = false;
      }
      if (!continuousLoopRunning) requestRender();
    },
    focusProject(projectId: string | null) {
      selectedProjectId = projectId;
      if (projectId) {
        const meta = nodeMeta.get(projectId);
        if (meta) {
          meta.mesh.getWorldPosition(_scratchVec);
          _targetLookAt.copy(_scratchVec).multiplyScalar(0.35);
          _targetCamPos.copy(_scratchVec).normalize().multiplyScalar(6.5);
          _targetCamPos.y = Math.max(1.2, _targetCamPos.y + 1.0);
          cameraTransitionActive = true;
        }
      }
      if (!continuousLoopRunning) requestRender();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointermove', onWindowPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      gridTex.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
