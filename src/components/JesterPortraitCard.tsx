import { useState, type MouseEvent } from 'react';
import { AGENT_PROFILE } from '../data/projects';

interface JesterPortraitCardProps {
  onRipple: () => void;
  totalBuilds: number;
  aliveBuilds: number;
}

export function JesterPortraitCard({
  onRipple,
  totalBuilds,
  aliveBuilds,
}: JesterPortraitCardProps) {
  const [pose, setPose] = useState<{ rx: number; ry: number; sx: number; sy: number; active: boolean }>({
    rx: 0,
    ry: 0,
    sx: 50,
    sy: 50,
    active: false,
  });

  const handleMouseMove = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setPose({
      rx: (0.5 - py) * 14,
      ry: (px - 0.5) * 16,
      sx: px * 100,
      sy: py * 100,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setPose({ rx: 0, ry: 0, sx: 50, sy: 50, active: false });
  };

  return (
    <button
      type="button"
      onClick={onRipple}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-label="Agent.69 emblem card — click to send a seismic ripple across the 3D terrain"
      className="group relative w-full max-w-md lg:max-w-none aspect-square bg-[#0d0d10] border border-white/15 hover:border-accent p-6 sm:p-8 flex flex-col justify-between text-left cursor-pointer overflow-hidden transition-colors duration-200 ring-accent"
      style={{
        transform: pose.active
          ? `perspective(1000px) rotateX(${pose.rx}deg) rotateY(${pose.ry}deg)`
          : 'perspective(1000px) rotateX(0deg) rotateY(0deg)',
        transition: pose.active
          ? 'transform 90ms ease-out, border-color 180ms ease'
          : 'transform 420ms cubic-bezier(0.16, 1, 0.3, 1), border-color 180ms ease',
      }}
    >
      {/* Subtle architectural corner crosshair ticks (zero circles, zero rings) */}
      <span aria-hidden="true" className="absolute top-3 left-3 w-3 h-px bg-white/30 group-hover:bg-accent transition-colors" />
      <span aria-hidden="true" className="absolute top-3 left-3 w-px h-3 bg-white/30 group-hover:bg-accent transition-colors" />
      <span aria-hidden="true" className="absolute top-3 right-3 w-3 h-px bg-white/30 group-hover:bg-accent transition-colors" />
      <span aria-hidden="true" className="absolute top-3 right-3 w-px h-3 bg-white/30 group-hover:bg-accent transition-colors" />
      <span aria-hidden="true" className="absolute bottom-3 left-3 w-3 h-px bg-white/30 group-hover:bg-accent transition-colors" />
      <span aria-hidden="true" className="absolute bottom-3 left-3 w-px h-3 bg-white/30 group-hover:bg-accent transition-colors" />
      <span aria-hidden="true" className="absolute bottom-3 right-3 w-3 h-px bg-white/30 group-hover:bg-accent transition-colors" />
      <span aria-hidden="true" className="absolute bottom-3 right-3 w-px h-3 bg-white/30 group-hover:bg-accent transition-colors" />

      {/* Linear angled specular sheen responding to cursor */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
        style={{
          background: `linear-gradient(125deg, transparent 20%, rgba(var(--accent-rgb), 0.14) ${pose.sx}%, transparent 80%)`,
        }}
      />

      {/* Top quiet unboxed metadata */}
      <div className="relative z-10 flex items-center justify-between text-xs font-mono-tabular text-zinc-400">
        <span>Agent.69</span>
        <span>
          {aliveBuilds} Alive / {totalBuilds} Total
        </span>
      </div>

      {/* Crisp user-attached Jester emblem floating seamlessly with zero black box seam */}
      <div className="flex-1 flex items-center justify-center py-4 mix-blend-lighten">
        <img
          src={AGENT_PROFILE.iconPath}
          alt="Agent.69 Jester mask emblem"
          referrerPolicy="no-referrer"
          className="w-52 h-52 sm:w-68 sm:h-68 object-contain transition-transform duration-300 ease-out group-hover:scale-105"
          style={{
            transform: pose.active
              ? `translate3d(${(pose.sx - 50) * 0.18}px, ${(pose.sy - 50) * 0.18}px, 32px)`
              : 'translate3d(0, 0, 0)',
          }}
        />
      </div>

      {/* Bottom hairline editorial caption */}
      <div className="relative z-10 pt-4 border-t border-white/10 flex items-center justify-between gap-4 text-xs">
        <span className="text-zinc-300 font-medium">Tap card to ripple terrain</span>
        <span className="font-mono-tabular text-accent">GitHub Pages</span>
      </div>
    </button>
  );
}
