import { useEffect, useState } from 'react';
import { Check, Copy, Download, Loader2, X } from 'lucide-react';
import { downloadQrDataUrl, generatePGQrCardDataUrl } from '../utils/qrCard';

const QrPreviewModal = ({ pg, onClose, onDownloaded }) => {
  const [qrState, setQrState] = useState({ slug: '', dataUrl: '', formUrl: '', error: '' });
  const [copied, setCopied] = useState(false);

  const loading = Boolean(pg) && qrState.slug !== pg.slug;

  useEffect(() => {
    if (!pg) return undefined;
    let active = true;

    generatePGQrCardDataUrl(pg)
      .then(({ dataUrl, formUrl }) => {
        if (active) setQrState({ slug: pg.slug, dataUrl, formUrl, error: '' });
      })
      .catch(() => {
        if (active) {
          setQrState({ slug: pg.slug, dataUrl: '', formUrl: '', error: 'Failed to generate QR preview.' });
        }
      });

    return () => {
      active = false;
    };
  }, [pg]);

  if (!pg) return null;

  const handleDownload = () => {
    if (!qrState.dataUrl) return;
    downloadQrDataUrl(qrState.dataUrl, pg.slug);
    onDownloaded?.(pg.name);
  };

  const handleCopyLink = async () => {
    if (!qrState.formUrl || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(qrState.formUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures on restricted contexts
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-modal-title"
        className="relative z-10 flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-[#E8EAE4] bg-[#FFFFFF] shadow-2xl"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E8EAE4] px-5 py-3.5">
          <div className="min-w-0">
            <h2 id="qr-modal-title" className="truncate text-base font-bold text-[#263A30]">
              {pg.name}
            </h2>
            <p className="text-xs text-[#68756D]">Scan directly or download QR poster</p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleDownload}
              disabled={loading || !qrState.dataUrl}
              title="Download QR PNG"
              aria-label="Download QR PNG"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#124C3A] text-white transition hover:bg-[#267653] disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close QR preview"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8EAE4] text-[#68756D] transition hover:bg-[#F7F6F0] hover:text-[#263A30]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scannable QR Card Preview */}
        <div className="overflow-y-auto bg-[#F7F6F0] p-4">
          {loading ? (
            <div className="flex h-80 items-center justify-center rounded-2xl border border-[#E8EAE4] bg-white text-sm text-[#68756D]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#124C3A]" />
              Preparing QR card...
            </div>
          ) : qrState.error ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-center text-xs text-red-700">
              {qrState.error}
            </div>
          ) : (
            <img
              src={qrState.dataUrl}
              alt={`${pg.name} QR Code Poster`}
              className="mx-auto w-full max-w-[340px] rounded-2xl shadow-sm"
            />
          )}
        </div>

        {/* Bottom Copy Link & Download Bar */}
        {!loading && qrState.formUrl && (
          <div className="flex items-center justify-between gap-2 border-t border-[#E8EAE4] bg-white px-4 py-3">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E8EAE4] bg-[#F7F6F0] px-3 py-2 text-xs font-semibold text-[#263A30] transition hover:border-[#124C3A]/30"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#267653]" /> : <Copy className="h-3.5 w-3.5 text-[#68756D]" />}
              <span className="truncate">{copied ? 'Form Link Copied' : 'Copy Form Link'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#124C3A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#267653]"
            >
              <Download className="h-3.5 w-3.5" />
              Save PNG
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default QrPreviewModal;
