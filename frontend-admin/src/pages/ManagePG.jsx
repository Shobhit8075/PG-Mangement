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

const AddPGModal = ({ open, onClose, onCreated }) => {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const handleClose = () => {
    if (saving) return;
    setName('');
    setAddress('');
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
      const res = await api.post('/pgs', { name: cleanName, address: cleanAddress });
      const created = res.data?.data?.pg;
      setName('');
      setAddress('');
      onCreated(created);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save PG. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div
        onClick={handleClose}
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-pg-title"
        className="relative z-10 w-full max-w-md rounded-t-3xl border border-[#E8EAE4] bg-[#FFFFFF] p-6 shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-[#E8EAE4] pb-3.5">
          <div>
            <h2 id="add-pg-title" className="text-lg font-bold text-[#263A30]">
              Add New PG
            </h2>
            <p className="text-xs text-[#68756D]">
              Public form link and QR code will be generated automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="rounded-full p-1.5 text-[#68756D] transition hover:bg-[#F7F6F0] hover:text-[#263A30]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="pg-name" className="block text-xs font-semibold text-[#263A30]">
              PG Name
            </label>
            <input
              id="pg-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sunrise PG"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E8EAE4] bg-[#F7F6F0]/60 px-3.5 text-sm text-[#263A30] placeholder:text-[#68756D]/60 focus:border-[#124C3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#124C3A]/15"
            />
          </div>

          <div>
            <label htmlFor="pg-address" className="block text-xs font-semibold text-[#263A30]">
              PG Address
            </label>
            <textarea
              id="pg-address"
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Indira Nagar, Lucknow"
              className="mt-1.5 w-full rounded-xl border border-[#E8EAE4] bg-[#F7F6F0]/60 px-3.5 py-2.5 text-sm text-[#263A30] placeholder:text-[#68756D]/60 focus:border-[#124C3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#124C3A]/15"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={saving}
              className="h-11 rounded-xl border border-[#E8EAE4] bg-white px-4 text-sm font-semibold text-[#263A30] transition hover:bg-[#F7F6F0]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#124C3A] px-5 text-sm font-semibold text-white transition hover:bg-[#267653] disabled:opacity-65"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save PG'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const PGCard = ({ pg, onSelect, onOpenQr, onOpenForm }) => {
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
      className="group cursor-pointer rounded-2xl border border-[#E8EAE4] bg-[#FFFFFF] p-4 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-[#124C3A]/35 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#124C3A]/20"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-bold text-[#263A30] group-hover:text-[#124C3A]">
            {pg.name}
          </h3>
          <p className="mt-0.5 flex items-start gap-1 text-xs text-[#68756D]">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#267653]" />
            <span className="line-clamp-2">{pg.address}</span>
          </p>
        </div>
        <ChevronRight className="mt-0.5 h-5 w-5 shrink-0 text-[#68756D] transition group-hover:translate-x-0.5 group-hover:text-[#124C3A]" />
      </div>

      {/* Middle Section: Rooms & Beds */}
      <div className="mt-3.5 grid grid-cols-2 gap-3 border-y border-[#E8EAE4] py-3">
        <div className="rounded-xl bg-[#F7F6F0] px-3 py-2">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#68756D]">
            <DoorOpen className="h-3.5 w-3.5 text-[#124C3A]" />
            Rooms
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-2 text-xs">
            <span className="font-bold text-[#263A30]">{pg.stats?.totalRooms ?? 0} Total</span>
            <span className="font-semibold text-[#267653]">{pg.stats?.availableRooms ?? 0} Available</span>
          </div>
        </div>

        <div className="rounded-xl bg-[#F7F6F0] px-3 py-2">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-[#68756D]">
            <BedDouble className="h-3.5 w-3.5 text-[#124C3A]" />
            Beds
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-2 text-xs">
            <span className="font-bold text-[#263A30]">{pg.stats?.totalBeds ?? 0} Total</span>
            <span className="font-semibold text-[#267653]">{pg.stats?.availableBeds ?? 0} Available</span>
          </div>
        </div>
      </div>

      {/* Bottom Section: Two Action Buttons Only */}
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenQr(pg);
          }}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#124C3A]/20 bg-[#F7F6F0] px-3 text-xs font-semibold text-[#124C3A] transition hover:bg-[#124C3A] hover:text-white"
        >
          <QrCode className="h-3.5 w-3.5" />
          Download QR
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenForm(pg);
          }}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#124C3A] px-3 text-xs font-semibold text-white transition hover:bg-[#267653]"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Open Form
        </button>
      </div>
    </article>
  );
};

const ManagePG = () => {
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
      const res = await api.get('/pgs');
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
      .get('/pgs')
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
    ? pgs.filter((pg) => pg.name.toLowerCase().includes(normalizedQuery))
    : pgs;

  return (
    <div className="space-y-4 bg-[#F7F6F0] px-4 pt-4 pb-6 lg:px-0 lg:pt-0">
      {/* Back Button */}
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAE4] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#263A30] shadow-2xs transition hover:border-[#124C3A]/30 hover:text-[#124C3A]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      {/* Deep Emerald Green Header Card */}
      <header className="rounded-2xl bg-[#124C3A] px-5 py-5 text-white shadow-sm sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-[#D6B779] uppercase">
              PG Portfolio
            </p>
            <h1 className="mt-0.5 text-xl font-bold tracking-tight sm:text-2xl">Manage PG</h1>
            <p className="mt-1 text-xs text-emerald-100/85">
              View PG-wise room &amp; bed availability, share application forms, or download QR posters.
            </p>
          </div>
          <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#D6B779] sm:flex">
            <Building2 className="h-6 w-6" />
          </div>
        </div>
      </header>

      {/* Search Bar & + Add PG Button */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#68756D]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search PG by name..."
            aria-label="Search PG by name"
            className="h-11 w-full rounded-xl border border-[#E8EAE4] bg-[#FFFFFF] pr-9 pl-10 text-sm text-[#263A30] placeholder:text-[#68756D]/70 focus:border-[#124C3A] focus:outline-none focus:ring-2 focus:ring-[#124C3A]/15"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-[#68756D] hover:bg-[#F7F6F0] hover:text-[#263A30]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#124C3A] px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-[#267653]"
        >
          <Plus className="h-4 w-4" />
          Add PG
        </button>
      </div>

      {/* Feedback Banner */}
      {toast && (
        <div className="rounded-xl border border-[#267653]/25 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-[#124C3A]">
          {toast}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* PG Cards Grid */}
      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-[#E8EAE4] bg-[#FFFFFF] py-14 text-sm text-[#68756D]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#124C3A]" />
          Loading your PGs...
        </div>
      ) : pgs.length === 0 ? (
        <div className="rounded-2xl border border-[#E8EAE4] bg-[#FFFFFF] px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F7F6F0] text-[#124C3A]">
            <Building2 className="h-6 w-6" />
          </div>
          <h2 className="mt-3 text-base font-bold text-[#263A30]">No PGs added yet</h2>
          <p className="mt-1 text-xs text-[#68756D]">
            Add your first PG property to generate its QR code and public application form.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#124C3A] px-4 text-xs font-semibold text-white transition hover:bg-[#267653]"
          >
            <Plus className="h-4 w-4" />
            Add PG
          </button>
        </div>
      ) : filteredPgs.length === 0 ? (
        <div className="rounded-2xl border border-[#E8EAE4] bg-[#FFFFFF] px-6 py-10 text-center">
          <p className="text-sm font-semibold text-[#263A30]">
            No PGs found for &ldquo;{search.trim()}&rdquo;
          </p>
          <p className="mt-1 text-xs text-[#68756D]">Try another PG name or clear your search.</p>
          <button
            type="button"
            onClick={() => setSearch('')}
            className="mt-3 inline-flex h-9 items-center rounded-xl border border-[#E8EAE4] bg-[#F7F6F0] px-3.5 text-xs font-semibold text-[#124C3A] hover:bg-[#E8EAE4]"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredPgs.map((pg) => (
            <PGCard
              key={pg.id}
              pg={pg}
              onSelect={(item) => navigate(`/pgs/${item.slug || item.id}`)}
              onOpenQr={(item) => setSelectedQrPg(item)}
              onOpenForm={(item) =>
                navigate(`/apply/${item.slug}`, {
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
