import { useEffect, useRef } from 'react';

interface SparkOverlayProps {
  accentHex: string;
  enabled: boolean;
  overdrive: boolean;
  burstKey: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

/**
 * Fully non-blocking (pointer-events-none) spark trail & tap shockwave ripple canvas.
 * Never interferes with Android touch scrolling or clicking DOM buttons.
 */
export function SparkOverlay({ accentHex, enabled, overdrive, burstKey }: SparkOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const accentRef = useRef(accentHex);
  const overdriveRef = useRef(overdrive);
  const spawnBurstRef = useRef<((x: number, y: number, count?: number) => void) | null>(null);

  accentRef.current = accentHex;
  overdriveRef.current = overdrive;

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sparks: Spark[] = [];
    const ripples: Ripple[] = [];
    let rafId = 0;
    let lastTime = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ensureLoop = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const addSparks = (x: number, y: number, count: number) => {
      const speedMul = overdriveRef.current ? 1.55 : 1;
      for (let i = 0; i < count; i++) {
        if (sparks.length > 180) sparks.shift();
        const angle = Math.random() * Math.PI * 2;
        const speed = (48 + Math.random() * 190) * speedMul;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.45,
          size: 1.5 + Math.random() * 2.5,
        });
      }
      ensureLoop();
    };

    const addRipple = (x: number, y: number, maxR = 110) => {
      ripples.push({
        x,
        y,
        radius: 6,
        maxRadius: overdriveRef.current ? maxR * 1.45 : maxR,
        alpha: 0.85,
      });
      ensureLoop();
    };

    spawnBurstRef.current = (x, y, count = 22) => {
      addSparks(x, y, count);
      addRipple(x, y, 160);
    };

    const tick = (now: number) => {
      rafId = 0;
      const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));
      lastTime = now;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      const color = accentRef.current;

      // Draw expanding tap/burst ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += Math.max(0, (r.maxRadius - r.radius) * Math.min(1, dt * 7.5)) + dt * 45;
        r.alpha -= dt * 1.55;
        if (r.alpha <= 0.02 || r.radius >= r.maxRadius) {
          ripples.splice(i, 1);
          continue;
        }
        const safeRadius = Math.max(1, r.radius);
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = Math.max(0, r.alpha * 0.55);
        ctx.lineWidth = overdriveRef.current ? 2 : 1.3;
        ctx.beginPath();
        ctx.arc(r.x, r.y, safeRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw flying sparks
      ctx.fillStyle = color;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        s.vx *= Math.pow(0.18, dt);
        s.vy *= Math.pow(0.18, dt);
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const alpha = Math.max(0, 1 - s.life / s.maxLife);
        const safeSize = Math.max(0.5, s.size * alpha + 0.5);
        ctx.globalAlpha = alpha * 0.85;
        ctx.beginPath();
        ctx.arc(s.x, s.y, safeSize, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (sparks.length > 0 || ripples.length > 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    let lastMove = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return; // Keep Android swiping silky zero-overhead
      const now = performance.now();
      if (now - lastMove < 26) return;
      lastMove = now;
      addSparks(e.clientX, e.clientY, overdriveRef.current ? 3 : 1);
    };

    const onPointerDown = (e: PointerEvent) => {
      addSparks(e.clientX, e.clientY, overdriveRef.current ? 18 : 10);
      addRipple(e.clientX, e.clientY, e.pointerType === 'touch' ? 95 : 120);
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      spawnBurstRef.current = null;
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [enabled]);

  useEffect(() => {
    if (burstKey > 0 && spawnBurstRef.current) {
      spawnBurstRef.current(window.innerWidth * 0.5, window.innerHeight * 0.5, 34);
    }
  }, [burstKey]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-50"
    />
  );
}
