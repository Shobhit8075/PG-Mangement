import { useEffect, useState } from 'react';
import { Check, Copy, Download, Loader2, X } from 'lucide-react';
import { downloadQrDataUrl, generatePGQrCardDataUrl } from '../utils/qrCard';
import { useLanguage } from '../context/languageStore';

const QrPreviewModal = ({ pg, onClose, onDownloaded }) => {
  const { t } = useLanguage();
  const [qrState, setQrState] = useState({ slug: '', dataUrl: '', formUrl: '', error: '' });
  const [copied, setCopied] = useState(false);

  const pgKey = pg ? pg.slug || pg.id : '';
  const loading = Boolean(pg) && qrState.slug !== pgKey;

  useEffect(() => {
    if (!pg) return undefined;
    let active = true;

    generatePGQrCardDataUrl(pg)
      .then(({ dataUrl, formUrl }) => {
        if (active) setQrState({ slug: pgKey, dataUrl, formUrl, error: '' });
      })
      .catch(() => {
        if (active) {
          setQrState({ slug: pgKey, dataUrl: '', formUrl: '', error: 'Failed to generate QR preview.' });
        }
      });

    return () => {
      active = false;
    };
  }, [pg, pgKey]);

  if (!pg) return null;

  const handleDownload = () => {
    if (!qrState.dataUrl) return;
    downloadQrDataUrl(qrState.dataUrl, pg.slug || pg.id);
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
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-modal-title"
        className="relative z-10 flex max-h-[90vh] w-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="min-w-0">
            <h2 id="qr-modal-title" className="truncate text-base font-bold text-slate-900">
              {pg.name}
            </h2>
            <p className="text-xs text-slate-500">{t('Scan directly or download QR poster')}</p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleDownload}
              disabled={loading || !qrState.dataUrl}
              title={t('Download QR PNG')}
              aria-label={t('Download QR PNG')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('Close QR preview')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto bg-slate-50 p-4">
          {loading ? (
            <div className="flex h-80 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
              {t('Preparing QR card...')}
            </div>
          ) : qrState.error ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-center text-xs text-rose-700">
              {t(qrState.error)}
            </div>
          ) : (
            <img
              src={qrState.dataUrl}
              alt={`${pg.name} ${t('QR Code Poster')}`}
              className="mx-auto w-full max-w-[320px] rounded-2xl shadow-sm"
            />
          )}
        </div>

        {!loading && qrState.formUrl && (
          <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-3">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-indigo-300"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-slate-500" />}
              <span className="truncate">{copied ? t('Form Link Copied') : t('Copy Form Link')}</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              <Download className="h-3.5 w-3.5" />
              {t('Save PNG')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default QrPreviewModal;
