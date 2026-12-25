import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ArrowLeft, Check, Copy, Download, X } from 'lucide-react';
import { AGENT_PROFILE } from '../data/projects';

interface QrShareModalProps {
  open: boolean;
  accentHex: string;
  onClose: () => void;
}

export function QrShareModal({ open, accentHex, onClose }: QrShareModalProps) {
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [shareUrl, setShareUrl] = useState<string>('https://agent69.github.io');

  useEffect(() => {
    if (!open) return;
    const currentUrl = typeof window !== 'undefined' ? window.location.href : 'https://agent69.github.io';
    setShareUrl(currentUrl);
    QRCode.toString(
      currentUrl,
      {
        type: 'svg',
        margin: 2,
        width: 220,
        color: {
          dark: accentHex,
          light: '#000000',
        },
      },
      (err, svg) => {
        if (!err && svg) {
          setSvgMarkup(svg);
        }
      },
    );
  }, [open, accentHex]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handleDownloadSvg = () => {
    if (!svgMarkup) return;
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'agent69-qr.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-zinc-950 border border-white/15 edgerunner-cut p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-zinc-300 hover:text-accent flex items-center gap-1.5 cursor-pointer py-1 ring-accent"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR share dialog"
            className="text-zinc-400 hover:text-white p-1.5 cursor-pointer ring-accent"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <img
            src={AGENT_PROFILE.iconPath}
            alt="Agent.69 Jester Emblem"
            className="w-10 h-10 object-contain"
            referrerPolicy="no-referrer"
          />
          <div>
            <h2 id="qr-modal-title" className="font-display text-xl font-bold text-white">
              Share Agent.69
            </h2>
            <p className="text-xs text-zinc-400">
              Scan this QR code to open the archive on mobile or another screen.
            </p>
          </div>
        </div>

        <div className="bg-black border border-white/10 p-4 flex items-center justify-center">
          {svgMarkup ? (
            <img
              src={`data:image/svg+xml;utf8,${encodeURIComponent(svgMarkup)}`}
              alt={`QR code linking to ${shareUrl}`}
              className="w-52 h-52"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-52 h-52 flex items-center justify-center text-xs text-zinc-400">
              Generating QR...
            </div>
          )}
        </div>

        <div className="bg-black border border-white/10 px-3 py-2 text-xs font-mono-tabular text-zinc-300 truncate">
          {shareUrl}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 bg-accent px-4 py-2.5 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer ring-accent"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Copy Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadSvg}
            className="px-4 py-2.5 text-xs font-medium text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-white/15 flex items-center gap-2 cursor-pointer ring-accent"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Save SVG</span>
          </button>
        </div>
      </div>
    </div>
  );
}
