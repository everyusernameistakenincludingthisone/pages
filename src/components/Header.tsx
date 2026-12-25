import { useState } from 'react';
import { Menu, QrCode, X } from 'lucide-react';
import { AGENT_PROFILE } from '../data/projects';

export type ActiveSection = 'overview' | 'observatory' | 'archive' | 'settings';

interface HeaderProps {
  activeSection: ActiveSection;
  onNavigate: (section: ActiveSection) => void;
  onOpenQrShare: () => void;
}

export function Header({ activeSection, onNavigate, onOpenQrShare }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ id: ActiveSection; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'observatory', label: '3D Orbit' },
    { id: 'archive', label: 'Archive' },
    { id: 'settings', label: 'Settings' },
  ];

  const handleSelect = (section: ActiveSection) => {
    setMobileMenuOpen(false);
    onNavigate(section);
  };

  return (
    <header className="sticky top-0 z-30 bg-black/90 border-b border-white/10 pointer-events-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        <a
          href="#overview"
          onClick={(e) => {
            e.preventDefault();
            handleSelect('overview');
          }}
          className="flex items-center gap-3 whitespace-nowrap shrink-0 ring-accent rounded-sm"
        >
          <img
            src={AGENT_PROFILE.iconPath}
            alt="Agent.69 Jester Emblem"
            width={30}
            height={30}
            referrerPolicy="no-referrer"
            className="w-7 h-7 sm:w-8 sm:h-8 object-contain"
          />
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Agent.69
          </span>
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8">
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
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

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenQrShare}
            className="bg-accent edgerunner-cut-sm px-3.5 sm:px-4 py-2 text-xs font-semibold tracking-wide flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-90 ring-accent"
          >
            <QrCode className="w-4 h-4" aria-hidden="true" />
            <span>Share QR</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden w-10 h-10 rounded-full border border-white/20 bg-zinc-950 text-white flex items-center justify-center cursor-pointer ring-accent"
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4 text-accent" aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-white/10 bg-black px-4 py-4 flex flex-col gap-1"
        >
          {navItems.map((item, idx) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full text-left px-3 py-3 flex items-center justify-between text-base font-display font-semibold cursor-pointer border-b border-white/5 ${
                  isActive ? 'text-accent' : 'text-zinc-200 hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                <span className="text-xs font-mono-tabular text-zinc-500">
                  {String(idx + 1).padStart(2, '0')}
                </span>
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
