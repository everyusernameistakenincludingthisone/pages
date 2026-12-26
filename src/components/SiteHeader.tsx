import { useState } from 'react';
import { Menu, QrCode, X } from 'lucide-react';
import { AGENT_PROFILE } from '../data/projects';

interface SiteHeaderProps {
  onOpenQr: () => void;
  onEnterOrbit: () => void;
}

const NAV_ITEMS = [
  { href: '#top', label: 'Overview' },
  { href: '#showcase', label: 'Work' },
  { href: '#archive', label: 'Archive' },
  { href: '#settings', label: 'Settings' },
];

export function SiteHeader({ onOpenQr, onEnterOrbit }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleOrbitClick = () => {
    setMenuOpen(false);
    onEnterOrbit();
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 h-14 sm:h-16 bg-black border-b border-white/10">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
          {/* Left Zone: Brand + User Jester Emblem */}
          <a
            href="#top"
            className="flex items-center gap-2.5 shrink-0 whitespace-nowrap ring-accent group"
          >
            <img
              src={AGENT_PROFILE.iconPath}
              alt="Agent.69 emblem"
              className="w-7 h-7 sm:w-8 sm:h-8 object-contain transition-transform duration-300 group-hover:scale-110"
              referrerPolicy="no-referrer"
            />
            <span className="font-display text-sm sm:text-base font-bold tracking-[0.14em] uppercase text-white">
              Agent<span className="text-accent">.69</span>
            </span>
          </a>

          {/* Center Zone: Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-xs font-mono-tabular uppercase tracking-[0.14em] text-zinc-400"
          >
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-white transition-colors whitespace-nowrap py-1 ring-accent"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={onEnterOrbit}
              className="text-accent hover:text-white transition-colors whitespace-nowrap py-1 cursor-pointer ring-accent"
            >
              3D Orbit
            </button>
          </nav>

          {/* Right Zone: Share QR + Mobile Circular Menu Button */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenQr}
              aria-label="Open QR share modal"
              className="h-9 px-3 sm:px-3.5 border border-white/15 bg-zinc-950 hover:border-accent hover:text-accent text-[11px] font-mono-tabular uppercase tracking-wider text-zinc-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ring-accent"
            >
              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Share QR</span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              className="md:hidden w-9 h-9 rounded-full border border-white/25 bg-black text-white hover:border-accent hover:text-accent flex items-center justify-center cursor-pointer transition-colors ring-accent"
            >
              {menuOpen ? (
                <X className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Full-bleed Jomor-style Mobile Navigation Overlay */}
      {menuOpen && (
        <div
          className="md:hidden fixed inset-0 z-30 bg-black pt-24 pb-10 px-6 flex flex-col justify-between animate-panel-rise"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <nav className="flex flex-col divide-y divide-white/10">
            {NAV_ITEMS.map((item, idx) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="py-5 flex items-baseline justify-between font-display text-4xl font-bold uppercase tracking-tight text-white hover:text-accent transition-colors"
              >
                <span>{item.label}</span>
                <span className="font-mono-tabular text-xs text-zinc-500">0{idx + 1}</span>
              </a>
            ))}
            <button
              type="button"
              onClick={handleOrbitClick}
              className="py-5 flex items-baseline justify-between font-display text-4xl font-bold uppercase tracking-tight text-accent text-left cursor-pointer"
            >
              <span>3D Orbit</span>
              <span className="font-mono-tabular text-xs text-zinc-500">05</span>
            </button>
          </nav>

          <p className="text-xs font-mono-tabular text-zinc-500 leading-relaxed">
            Perfection is the key to sex. Uncensored archive of Agent.69 builds across AI, solo,
            and co-built eras.
          </p>
        </div>
      )}
    </>
  );
}
