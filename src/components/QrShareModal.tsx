import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Nfc,
  ScanLine,
  Share2,
  X,
} from 'lucide-react';
import { AGENT_PROFILE } from '../data/projects';

interface QrShareModalProps {
  open: boolean;
  accentHex: string;
  onClose: () => void;
  onScanText?: (text: string) => void;
}

export function QrShareModal({ open, accentHex, onClose, onScanText }: QrShareModalProps) {
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [shareUrl, setShareUrl] = useState<string>('https://agent69.github.io');
  const qrInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setStatusMsg('');
    const currentUrl =
      typeof window !== 'undefined' ? window.location.href : 'https://agent69.github.io';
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
      setStatusMsg('Link copied to clipboard.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setStatusMsg('Clipboard access blocked by browser.');
    }
  };

  const handleQuickShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Agent.69 — Personal Website',
          text: 'Project archive, FAQ, and interactive 3D terrain of Agent.69.',
          url: shareUrl,
        });
        setStatusMsg('Shared successfully.');
      } catch (err) {
        if ((err as DOMException)?.name !== 'AbortError') {
          setStatusMsg('Quick Share could not open.');
        }
      }
    } else {
      await handleCopy();
      setStatusMsg('System Share Sheet not available here—link copied instead.');
    }
  };

  const handleNfcWrite = async () => {
    if (typeof window !== 'undefined' && 'NDEFReader' in window) {
      try {
        const ReaderCtor = (window as unknown as { NDEFReader: new () => { write: (msg: unknown) => Promise<void> } }).NDEFReader;
        const ndef = new ReaderCtor();
        await ndef.write({
          records: [{ recordType: 'url', data: shareUrl }],
        });
        setStatusMsg('URL written to NFC tag.');
      } catch {
        setStatusMsg('NFC write canceled or unavailable.');
      }
    } else {
      setStatusMsg('Web NFC requires Android Chrome with NFC enabled.');
    }
  };

  const handleQrImageScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!('BarcodeDetector' in window)) {
      setStatusMsg('QR image scanning is not supported in this browser.');
      return;
    }
    try {
      const DetectorCtor = (
        window as unknown as {
          BarcodeDetector: new (opts: { formats: string[] }) => {
            detect: (img: ImageBitmap) => Promise<Array<{ rawValue?: string }>>;
          };
        }
      ).BarcodeDetector;
      const bitmap = await createImageBitmap(file);
      const detector = new DetectorCtor({ formats: ['qr_code'] });
      const results = await detector.detect(bitmap);
      bitmap.close?.();
      const val = results[0]?.rawValue;
      if (!val) {
        setStatusMsg('No QR code detected in that image.');
        return;
      }
      setStatusMsg(`Scanned: ${val.slice(0, 64)}`);
      onScanText?.(val);
    } catch {
      setStatusMsg('Could not read QR code from that image.');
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
      className="fixed inset-0 z-50 bg-black/88 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[#09090b] border border-white/15 p-6 space-y-5"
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
              Share &amp; Scan
            </h2>
            <p className="text-xs text-zinc-400">
              QR code, system Quick Share, Web NFC, and QR image scanning.
            </p>
          </div>
        </div>

        <div className="bg-black border border-white/10 p-4 flex items-center justify-center">
          {svgMarkup ? (
            <img
              src={`data:image/svg+xml;utf8,${encodeURIComponent(svgMarkup)}`}
              alt={`QR code linking to ${shareUrl}`}
              className="w-48 h-48"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-48 h-48 flex items-center justify-center text-xs text-zinc-400">
              Generating QR...
            </div>
          )}
        </div>

        <div className="bg-black border border-white/10 px-3 py-2 text-xs font-mono-tabular text-zinc-300 truncate">
          {shareUrl}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="bg-accent px-4 py-2.5 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer ring-accent"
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
            onClick={handleQuickShare}
            className="px-4 py-2.5 text-xs font-medium text-zinc-200 bg-black hover:border-accent border border-white/15 flex items-center justify-center gap-2 cursor-pointer ring-accent"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
            <span>Quick Share</span>
          </button>

          <button
            type="button"
            onClick={handleNfcWrite}
            className="px-4 py-2.5 text-xs font-medium text-zinc-200 bg-black hover:border-accent border border-white/15 flex items-center justify-center gap-2 cursor-pointer ring-accent"
          >
            <Nfc className="w-4 h-4" aria-hidden="true" />
            <span>Write NFC</span>
          </button>

          <button
            type="button"
            onClick={() => qrInputRef.current?.click()}
            className="px-4 py-2.5 text-xs font-medium text-zinc-200 bg-black hover:border-accent border border-white/15 flex items-center justify-center gap-2 cursor-pointer ring-accent"
          >
            <ScanLine className="w-4 h-4" aria-hidden="true" />
            <span>Scan QR Image</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleDownloadSvg}
          className="w-full py-2 text-xs font-medium text-zinc-400 hover:text-white border border-white/10 bg-black flex items-center justify-center gap-2 cursor-pointer ring-accent"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Save QR as SVG</span>
        </button>

        <input
          ref={qrInputRef}
          type="file"
          accept="image/*"
          onChange={handleQrImageScan}
          className="sr-only"
          aria-label="Upload QR code image to scan"
        />

        {statusMsg && (
          <p role="status" className="text-xs text-accent text-center">
            {statusMsg}
          </p>
        )}
      </div>
    </div>
  );
}
