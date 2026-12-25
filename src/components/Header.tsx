import { QrCode } from 'lucide-react';
import { AGENT_PROFILE } from '../data/projects';

export type ActiveSection = 'overview' | 'observatory' | 'archive' | 'settings';

interface HeaderProps {
  activeSection: ActiveSection;
  onNavigate: (section: ActiveSection) => void;
  onOpenQrShare: () => void;
}

export function Header({ activeSection, onNavigate, onOpenQrShare }: HeaderProps) {
  const navItems: Array<{ id: ActiveSection; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'observatory', label: '3D Orbit' },
    { id: 'archive', label: 'Archive' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-black/90 border-b border-white/10 pointer-events-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        <a
          href="#overview"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('overview');
          }}
          className="flex items-center gap-3 whitespace-nowrap shrink-0 ring-accent rounded-sm"
        >
          <img
            src={AGENT_PROFILE.iconPath}
            alt="Agent.69 Jester Emblem"
            width={32}
            height={32}
            referrerPolicy="no-referrer"
            className="w-8 h-8 object-contain"
          />
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Agent.69
          </span>
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ring-accent cursor-pointer ${
                  isActive
                    ? 'text-accent border-accent'
                    : 'text-zinc-400 border-transparent hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenQrShare}
            className="bg-accent edgerunner-cut-sm px-4 py-2 text-xs font-semibold tracking-wide flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-90 ring-accent"
          >
            <QrCode className="w-4 h-4" aria-hidden="true" />
            <span>Share QR</span>
          </button>
        </div>
      </div>

      <nav
        aria-label="Mobile navigation"
        className="md:hidden flex items-center justify-around border-t border-white/10 px-2 h-10 bg-black/95"
      >
        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`text-xs font-medium px-2 py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                isActive ? 'text-accent' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
