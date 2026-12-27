import { useState } from 'react';
import { GripVertical, Menu, QrCode, X } from 'lucide-react';
import { NAV_TAB_META, reorderItems, type NavTabId } from '../data/theme';

interface SiteHeaderProps {
  navOrder: readonly NavTabId[];
  onReorderNav: (next: NavTabId[]) => void;
  onOpenQr: () => void;
  scrollProgress: number;
}

export function SiteHeader({
  navOrder,
  onReorderNav,
  onOpenQr,
  scrollProgress,
}: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const handleDrop = (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx) {
      setDragIdx(null);
      return;
    }
    onReorderNav(reorderItems(navOrder, dragIdx, targetIdx));
    setDragIdx(null);
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 h-14 sm:h-16 bg-black/94 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-8">
          {/* Zone 1: Clean single-element wordmark */}
          <a
            href="#top"
            className="font-display text-base sm:text-lg font-bold tracking-tight text-white hover:text-accent transition-colors whitespace-nowrap shrink-0 ring-accent"
          >
            Agent<span className="text-accent">.</span>69
          </a>

          {/* Zone 2: Movable / drag-reorderable navigation tabs */}
          <nav
            aria-label="Primary navigation (drag tabs to reorder)"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400"
          >
            {navOrder.map((id, idx) => {
              const item = NAV_TAB_META[id];
              return (
                <a
                  key={id}
                  href={item.href}
                  draggable
                  onDragStart={() => setDragIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDrop(idx)}
                  onDragEnd={() => setDragIdx(null)}
                  title="Drag to reorder tab"
                  className={`inline-flex items-center gap-1 hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 cursor-grab active:cursor-grabbing ring-accent ${
                    dragIdx === idx ? 'opacity-45 text-accent' : ''
                  }`}
                >
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (+ mobile menu trigger on small screens) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenQr}
              aria-label="Open Share and QR modal"
              className="h-9 px-3.5 bg-accent text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90 transition-opacity ring-accent"
            >
              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Share QR</span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              className="md:hidden w-9 h-9 border border-white/20 bg-black text-white hover:border-accent hover:text-accent flex items-center justify-center cursor-pointer transition-colors ring-accent"
            >
              {menuOpen ? (
                <X className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Hairline scroll progress indicator */}
        <div aria-hidden="true" className="h-[2px] w-full bg-white/5 overflow-hidden">
          <div
            className="h-full bg-accent origin-left transition-transform duration-100 ease-out"
            style={{ transform: `scaleX(${Math.max(0, Math.min(1, scrollProgress))})` }}
          />
        </div>
      </header>

      {menuOpen && (
        <div
          className="md:hidden fixed inset-0 z-30 bg-black pt-24 pb-10 px-6 flex flex-col justify-between animate-panel-rise"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <nav className="flex flex-col divide-y divide-white/10">
            {navOrder.map((id, idx) => {
              const item = NAV_TAB_META[id];
              return (
                <div key={id} className="flex items-center justify-between gap-4 py-4">
                  <a
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 flex items-baseline justify-between font-display text-3xl font-bold text-white hover:text-accent transition-colors"
                  >
                    <span>{item.label}</span>
                    <span className="font-mono-tabular text-xs text-zinc-500">0{idx + 1}</span>
                  </a>
                  <button
                    type="button"
                    aria-label={`Move ${item.label} tab up`}
                    disabled={idx === 0}
                    onClick={() => onReorderNav(reorderItems(navOrder, idx, idx - 1))}
                    className="p-2 text-zinc-500 hover:text-accent disabled:opacity-25 cursor-pointer"
                  >
                    <GripVertical className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </nav>

          <p className="text-xs text-zinc-500 leading-relaxed">
            Perfection is the key to sex. Swipe to scroll normally, and tap open space anywhere to
            send a wave across the 3D terrain.
          </p>
        </div>
      )}
    </>
  );
}
