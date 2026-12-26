import { useRef, useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import type { ProjectItem } from '../data/projects';
import {
  ACCENT_LIST,
  type AccentId,
  type OrientationMode,
  type PowerMode,
  type UserPreferences,
} from '../data/theme';
import { parseArchiveImport, serializeArchive } from '../utils/archive';

interface SettingsPanelProps {
  preferences: UserPreferences;
  projects: readonly ProjectItem[];
  onChangePreferences: (next: UserPreferences) => void;
  onImportArchive: (projects: ProjectItem[], prefs: UserPreferences) => void;
  onResetArchive: () => void;
}

const SPECIFICATIONS = [
  { name: 'HTML5 Living Standard', role: 'Semantic document structure, landmarks, and metadata' },
  { name: 'CSS Color & Custom Properties (W3C)', role: 'AMOLED black surface palette and live 6-accent theme switching' },
  { name: 'ECMAScript 2022 & TypeScript', role: 'Strict typed application logic, state, and unit-tested archive parsers' },
  { name: 'WebGL 2.0 & Three.js', role: 'Interactive 3D topographic ridges, instanced monolith grid, and wireframe terrain' },
  { name: 'WAI-ARIA 1.2 & WCAG 2.1 AA', role: 'Keyboard focus rings, screen-reader labels, high-contrast typography' },
  { name: 'RFC 8259 JSON', role: 'Portable backup export and schema-validated archive import' },
  { name: 'ISO/IEC 18004 QR Code', role: 'Client-side SVG QR generation for instant mobile handoff' },
  { name: 'Web Storage API (localStorage)', role: 'Persistent local accent, power mode, and archive preferences' },
  { name: 'GitHub Pages & GitHub Actions', role: 'Static bundle deployment via relative base paths and automated CI/CD' },
];

export function SettingsPanel({
  preferences,
  projects,
  onChangePreferences,
  onImportArchive,
  onResetArchive,
}: SettingsPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMessage, setImportMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleAccent = (accent: AccentId) => {
    onChangePreferences({ ...preferences, accent });
  };

  const handlePower = (powerMode: PowerMode) => {
    onChangePreferences({ ...preferences, powerMode });
  };

  const handleOrientation = (orientation: OrientationMode) => {
    onChangePreferences({ ...preferences, orientation });
  };

  const handleExport = () => {
    const json = serializeArchive(projects, preferences);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'agent69-archive.json';
    a.click();
    URL.revokeObjectURL(url);
    setImportMessage({ type: 'success', text: 'Exported agent69-archive.json.' });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseArchiveImport(text);
      if (!parsed.ok) {
        setImportMessage({ type: 'error', text: parsed.error });
      } else {
        onImportArchive(parsed.projects, parsed.preferences);
        setImportMessage({
          type: 'success',
          text: `Imported ${parsed.projects.length} entries and preferences.`,
        });
      }
    } catch {
      setImportMessage({ type: 'error', text: 'Could not read selected file.' });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <section id="settings" aria-labelledby="settings-heading" className="py-16 border-t border-white/10">
      <div className="space-y-10">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-mono-tabular text-accent">04. System Preferences</div>
          <h2 id="settings-heading" className="font-display text-2xl sm:text-3xl font-bold text-white">
            Settings, Guide &amp; Specifications
          </h2>
          <p className="text-sm text-zinc-400">
            Tune accent color, 3D power pacing, layout orientation, and archive backups.
          </p>
        </div>

        {/* Controls Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Accent Color Selector */}
          <div className="bg-[#111114]/92 border border-white/10 p-6 space-y-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">Accent Color</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Applies across UI highlights, the 3D terrain ridge lines, and alive horizon monoliths.
              </p>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2" role="group" aria-label="Accent color">
              {ACCENT_LIST.map((item) => {
                const active = preferences.accent === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleAccent(item.id)}
                    aria-pressed={active}
                    className={`px-3 py-2.5 text-xs font-medium border flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap ring-accent ${
                      active
                        ? 'border-accent bg-accent-soft text-white'
                        : 'border-white/10 bg-black text-zinc-300 hover:border-white/30'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 shrink-0"
                      style={{ backgroundColor: item.hex }}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Power Mode */}
          <div className="bg-[#111114]/92 border border-white/10 p-6 space-y-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">Power Mode</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Control 3D motion and background animations to conserve battery.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Power mode">
              {(
                [
                  { id: 'fast', label: 'Fast', desc: 'Full 3D motion' },
                  { id: 'balanced', label: 'Balanced', desc: 'Moderate motion' },
                  { id: 'battery', label: 'Battery Saver', desc: 'Static on-demand 3D' },
                ] as const
              ).map((mode) => {
                const active = preferences.powerMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => handlePower(mode.id)}
                    aria-pressed={active}
                    className={`p-3 text-left border cursor-pointer transition-colors ring-accent ${
                      active
                        ? 'border-accent bg-accent-soft text-white'
                        : 'border-white/10 bg-black text-zinc-300 hover:border-white/30'
                    }`}
                  >
                    <div className="text-xs font-semibold whitespace-nowrap">{mode.label}</div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">{mode.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Layout Orientation Toggle */}
          <div className="bg-[#111114]/92 border border-white/10 p-6 space-y-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Orientation Layout
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Follow device rotation automatically or lock the reading grid to Portrait or Landscape.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Layout orientation">
              {(
                [
                  { id: 'auto', label: 'Auto' },
                  { id: 'landscape', label: 'Landscape' },
                  { id: 'portrait', label: 'Portrait' },
                ] as const
              ).map((opt) => {
                const active = preferences.orientation === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleOrientation(opt.id)}
                    aria-pressed={active}
                    className={`px-3 py-2.5 text-xs font-medium border cursor-pointer transition-colors whitespace-nowrap ring-accent ${
                      active
                        ? 'border-accent bg-accent-soft text-white'
                        : 'border-white/10 bg-black text-zinc-300 hover:border-white/30'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Data Portability */}
          <div className="bg-[#111114]/92 border border-white/10 p-6 space-y-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-white">
                Import &amp; Export Archive
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Download your project history and settings as JSON, or restore from a saved file.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleExport}
                className="bg-accent px-4 py-2 text-xs font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap ring-accent"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Export JSON</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 text-xs font-medium text-zinc-200 bg-black hover:bg-zinc-900 border border-white/15 flex items-center gap-2 cursor-pointer whitespace-nowrap ring-accent"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Import JSON</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onResetArchive();
                  setImportMessage({ type: 'success', text: 'Restored default Agent.69 archive.' });
                }}
                className="px-4 py-2 text-xs font-medium text-zinc-400 hover:text-white bg-black border border-white/10 flex items-center gap-2 cursor-pointer whitespace-nowrap ring-accent"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Defaults</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Import archive JSON file"
              />
            </div>

            {importMessage && (
              <p
                role="status"
                className={`text-xs ${
                  importMessage.type === 'error' ? 'text-red-400' : 'text-accent'
                }`}
              >
                {importMessage.text}
              </p>
            )}
          </div>
        </div>

        {/* Plain-English User Guide */}
        <div className="bg-[#111114]/92 border border-white/10 p-6 sm:p-8 space-y-4">
          <h3 className="font-display text-xl font-bold text-white">User Guide</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-zinc-300 leading-relaxed">
            <div className="space-y-2">
              <h4 className="font-semibold text-white">Interactive 3D Terrain</h4>
              <p>
                Move your cursor across the page to raise the 3D topographic surface beneath your
                hand, and tap any open space (or press <strong>Space</strong>) to send a seismic
                wave across the ridges and monolith columns. Press <strong>M</strong> to switch
                between <strong>Ridges</strong>, <strong>Blocks</strong>, and{' '}
                <strong>Wireframe</strong>, or <strong>H</strong> to toggle relief height.
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold text-white">Browsing, Colors &amp; Battery</h4>
              <p>
                Use the filter buttons above the project grid to view only Alive or Dead builds,
                switch between Made by AI, Made by Me, and Made by Both, or search by keyword. In
                Settings, pick any of the six accent colors, switch to Battery Saver on low battery,
                or scan the Share QR code to open this site on your phone.
              </p>
            </div>
          </div>
        </div>

        {/* Specifications List (at the very end of Settings) */}
        <div className="bg-[#111114]/92 border border-white/10 p-6 sm:p-8 space-y-4">
          <h3 className="font-display text-xl font-bold text-white">Specifications</h3>
          <dl className="divide-y divide-white/10">
            {SPECIFICATIONS.map((spec) => (
              <div
                key={spec.name}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-6 text-sm"
              >
                <dt className="font-mono-tabular text-zinc-200 font-medium">{spec.name}</dt>
                <dd className="text-zinc-400">{spec.role}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
