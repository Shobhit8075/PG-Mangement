import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BedDouble,
  Building2,
  ChevronRight,
  DoorOpen,
  ExternalLink,
  Loader2,
  MapPin,
  Plus,
  QrCode,
  Search,
  X,
} from 'lucide-react';
import api from '../api/client';
import QrPreviewModal from '../components/QrPreviewModal';
import { useLanguage } from '../context/languageStore';

const AddPGModal = ({ open, onClose, onCreated }) => {
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [type, setType] = useState('Co-living');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleClose = () => {
    if (saving) return;
    setName('');
    setAddress('');
    setType('Co-living');
    setError('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanAddress = address.trim();

    if (cleanName.length < 2) {
      setError('Please enter a PG name (at least 2 characters).');
      return;
    }
    if (cleanAddress.length < 4) {
      setError('Please enter a valid PG address.');
      return;
    }

    setError('');
    setSaving(true);
    try {
      const res = await api.post('/owner/pgs', { name: cleanName, address: cleanAddress, type });
      const created = res.data?.data?.pg;
      setName('');
      setAddress('');
      setType('Co-living');
      onCreated(created);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save PG. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end justify-center">
      <div
        onClick={handleClose}
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-pg-title"
        className="relative z-10 w-full rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div>
            <h2 id="add-pg-title" className="text-base font-bold text-slate-900">
              {t('Add New PG')}
            </h2>
            <p className="text-xs text-slate-500">
              {t('Public form link and QR code will be generated automatically.')}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={t('Close modal')}
            className="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="pg-name" className="block text-xs font-semibold text-slate-700">
              {t('PG Name *')}
            </label>
            <input
              id="pg-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('e.g. Sunrise PG')}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label htmlFor="pg-type" className="block text-xs font-semibold text-slate-700">
              {t('PG Category')}
            </label>
            <select
              id="pg-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
            >
              <option value="Co-living">{t('Co-living')}</option>
              <option value="Boys">{t('Boys')}</option>
              <option value="Girls">{t('Girls')}</option>
            </select>
          </div>

          <div>
            <label htmlFor="pg-address" className="block text-xs font-semibold text-slate-700">
              {t('PG Address *')}
            </label>
            <textarea
              id="pg-address"
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t('e.g. Indira Nagar, Lucknow')}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={saving}
              className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              {t('Cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-65"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('Saving...')}
                </>
              ) : (
                t('Save PG')
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const PGCard = ({ pg, onSelect, onOpenQr, onOpenForm }) => {
  const { t } = useLanguage();
  return (
    <article
      onClick={() => onSelect(pg)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(pg);
        }
      }}
      role="button"
      tabIndex={0}
      className="group cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-indigo-300 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-100"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-base font-bold text-slate-900 group-hover:text-indigo-600">
              {pg.name}
            </h3>
            {pg.type && (
              <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                {t(pg.type)}
              </span>
            )}
          </div>
          <p className="mt-1 flex items-start gap-1 text-xs text-slate-500">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />
            <span className="line-clamp-2">{pg.address}</span>
          </p>
        </div>
        <ChevronRight className="mt-0.5 h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" />
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-2.5 border-y border-slate-100 py-3">
        <div className="rounded-xl bg-slate-50 px-3 py-2">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <DoorOpen className="h-3.5 w-3.5 text-indigo-600" />
            {t('Rooms')}
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-2 text-xs">
            <span className="font-bold text-slate-900">{pg.stats?.totalRooms ?? 0} {t('Total')}</span>
            <span className="font-semibold text-emerald-600">{pg.stats?.availableRooms ?? 0} {t('Free')}</span>
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 px-3 py-2">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
            <BedDouble className="h-3.5 w-3.5 text-indigo-600" />
            {t('Beds')}
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-2 text-xs">
            <span className="font-bold text-slate-900">{pg.stats?.totalBeds ?? 0} {t('Total')}</span>
            <span className="font-semibold text-emerald-600">{pg.stats?.availableBeds ?? 0} {t('Free')}</span>
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenQr(pg);
          }}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
        >
          <QrCode className="h-3.5 w-3.5" />
          {t('Download QR')}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenForm(pg);
          }}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white transition hover:bg-indigo-700"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          {t('Open Form')}
        </button>
      </div>
    </article>
  );
};

const ManagePG = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [pgs, setPgs] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedQrPg, setSelectedQrPg] = useState(null);
  const [toast, setToast] = useState(() => location.state?.toast || '');

  const loadPGs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/owner/pgs');
      setPgs(res.data?.data?.pgs || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load PGs.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('/owner/pgs')
      .then((res) => {
        if (active) setPgs(res.data?.data?.pgs || []);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load PGs.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handlePGCreated = (newPg) => {
    if (newPg) {
      setPgs((prev) => [newPg, ...prev]);
      setToast(`${newPg.name} added successfully.`);
    } else {
      loadPGs();
    }
  };

  const normalizedQuery = search.trim().toLowerCase();
  const filteredPgs = normalizedQuery
    ? pgs.filter(
        (pg) =>
          pg.name.toLowerCase().includes(normalizedQuery) ||
          (pg.address || '').toLowerCase().includes(normalizedQuery)
      )
    : pgs;

  return (
    <div className="space-y-4 p-4">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('Back')}
      </button>

      {/* Indigo Header Card */}
      <header className="rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-700 p-5 text-white shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-indigo-200 uppercase">
              {t('PG Portfolio')}
            </p>
            <h1 className="mt-0.5 text-xl font-bold tracking-tight">{t('Manage PGs')}</h1>
            <p className="mt-1 text-xs text-indigo-100/90">
              {t('Manage room & bed availability, share application forms, and download QR posters.')}
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white">
            <Building2 className="h-5 w-5" />
          </div>
        </div>
      </header>

      {/* Search Bar & + Add PG Button */}
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('Search PG...')}
            aria-label={t('Search PG by name')}
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-9 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label={t('Clear search')}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          {t('Add PG')}
        </button>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
          {t(toast)}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {t(error)}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-14 text-sm text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
          {t('Loading your PGs...')}
        </div>
      ) : pgs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Building2 className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-base font-bold text-slate-900">{t('No PGs added yet')}</h2>
          <p className="mt-1 text-xs text-slate-500">
            {t('Add your first PG property to generate its QR code and public application form.')}
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            {t('Add PG')}
          </button>
        </div>
      ) : filteredPgs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center">
          <p className="text-sm font-semibold text-slate-900">
            {t('No PGs found for')} &ldquo;{search.trim()}&rdquo;
          </p>
          <p className="mt-1 text-xs text-slate-500">{t('Try another PG name or clear your search.')}</p>
          <button
            type="button"
            onClick={() => setSearch('')}
            className="mt-3 inline-flex h-9 items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-indigo-600 hover:bg-slate-100"
          >
            {t('Clear Search')}
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPgs.map((pg) => (
            <PGCard
              key={pg.id}
              pg={pg}
              onSelect={(item) => navigate(`/pgs/${item.slug || item.id}`)}
              onOpenQr={(item) => setSelectedQrPg(item)}
              onOpenForm={(item) =>
                navigate(`/apply/${item.slug || item.id}`, {
                  state: { fromAdmin: true, returnTo: location.pathname },
                })
              }
            />
          ))}
        </div>
      )}

      <AddPGModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={handlePGCreated}
      />

      <QrPreviewModal
        pg={selectedQrPg}
        onClose={() => setSelectedQrPg(null)}
        onDownloaded={(pgName) => setToast(`QR code downloaded for ${pgName}.`)}
      />
    </div>
  );
};

export default ManagePG;
