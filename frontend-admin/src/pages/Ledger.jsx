import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  Loader2,
  Plus,
  ReceiptIndianRupee,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import api from '../api/client';
import { useLanguage } from '../context/languageStore';

const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

const PAYMENT_METHODS = ['UPI', 'Cash', 'Bank Transfer', 'Card'];

const Ledger = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [entries, setEntries] = useState([]);
  const [summary, setSummary] = useState({
    totalCollected: 0,
    todayCollected: 0,
    pendingTotal: 0,
    pendingCount: 0,
    paidCount: 0,
  });
  const [pgs, setPgs] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState(false);

  const [collectTarget, setCollectTarget] = useState(null);
  const [collectMethod, setCollectMethod] = useState('UPI');
  const [collectNotes, setCollectNotes] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [entryForm, setEntryForm] = useState({
    pgId: '',
    tenantId: '',
    tenantName: '',
    roomNumber: '',
    title: 'Monthly Rent',
    amount: '',
    status: 'Pending',
    paymentMethod: 'UPI',
  });

  const loadLedger = useCallback(async (st = statusFilter, q = search) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/owner/ledger', {
        params: {
          ...(st !== 'All' ? { status: st } : {}),
          ...(q.trim() ? { search: q.trim() } : {}),
        },
      });
      const data = res.data?.data || {};
      const loadedPgs = data.pgs || [];
      setEntries(data.entries || []);
      setSummary(
        data.summary || {
          totalCollected: 0,
          todayCollected: 0,
          pendingTotal: 0,
          pendingCount: 0,
          paidCount: 0,
        }
      );
      setPgs(loadedPgs);
      setTenants(data.tenants || []);
      setEntryForm((prev) => ({
        ...prev,
        pgId: prev.pgId || loadedPgs[0]?.id || '',
      }));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load ledger.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    let active = true;
    api
      .get('/owner/ledger', {
        params: {
          ...(statusFilter !== 'All' ? { status: statusFilter } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      })
      .then((res) => {
        if (!active) return;
        const data = res.data?.data || {};
        const loadedPgs = data.pgs || [];
        setEntries(data.entries || []);
        setSummary(
          data.summary || {
            totalCollected: 0,
            todayCollected: 0,
            pendingTotal: 0,
            pendingCount: 0,
            paidCount: 0,
          }
        );
        setPgs(loadedPgs);
        setTenants(data.tenants || []);
        setEntryForm((prev) => ({
          ...prev,
          pgId: prev.pgId || loadedPgs[0]?.id || '',
        }));
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load ledger.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, search]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleGenerateMonthly = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await api.post('/owner/ledger/generate-monthly');
      setToast(res.data?.message || 'Monthly dues updated.');
      await loadLedger(statusFilter, search);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not generate monthly dues.');
    } finally {
      setBusy(false);
    }
  };

  const handleCollectSubmit = async (e) => {
    e.preventDefault();
    if (!collectTarget) return;
    setBusy(true);
    setError('');
    try {
      const res = await api.patch(`/owner/ledger/${collectTarget.id}/pay`, {
        paymentMethod: collectMethod,
        notes: collectNotes.trim(),
      });
      setToast(res.data?.message || 'Payment collected.');
      setCollectTarget(null);
      setCollectNotes('');
      await loadLedger(statusFilter, search);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to mark payment.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteEntry = async (entry) => {
    setBusy(true);
    setError('');
    try {
      const res = await api.delete(`/owner/ledger/${entry.id}`);
      setToast(res.data?.message || 'Pending entry deleted.');
      await loadLedger(statusFilter, search);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete entry.');
    } finally {
      setBusy(false);
    }
  };

  const handleTenantSelect = (tid) => {
    const t = tenants.find((item) => item.id === tid);
    if (t) {
      setEntryForm((prev) => ({
        ...prev,
        tenantId: t.id,
        pgId: t.pgId,
        tenantName: t.name,
        roomNumber: t.roomNumber,
        amount: String(t.monthlyRent || prev.amount),
      }));
    } else {
      setEntryForm((prev) => ({ ...prev, tenantId: '' }));
    }
  };

  const handleCreateEntry = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api.post('/owner/ledger', {
        ...entryForm,
        amount: Number(entryForm.amount),
      });
      setToast(res.data?.message || 'Ledger entry added.');
      setAddOpen(false);
      setEntryForm({
        pgId: pgs[0]?.id || '',
        tenantId: '',
        tenantName: '',
        roomNumber: '',
        title: 'Monthly Rent',
        amount: '',
        status: 'Pending',
        paymentMethod: 'UPI',
      });
      await loadLedger(statusFilter, search);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save ledger entry.');
    } finally {
      setBusy(false);
    }
  };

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

      <header className="rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-700 p-5 text-white shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-indigo-200 uppercase">
              {t('Rent & Fees')}
            </p>
            <h1 className="mt-0.5 text-xl font-bold tracking-tight">{t('Ledger & Payments')}</h1>
            <p className="mt-1 text-xs text-indigo-100/90">
              {t('Track rent dues, generate monthly invoices, and record fee collections.')}
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <ReceiptIndianRupee className="h-5 w-5" />
          </div>
        </div>
      </header>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-3">
          <p className="text-[11px] font-medium text-slate-500">{t('Collected')}</p>
          <p className="mt-1 truncate text-base font-bold text-emerald-600">
            {formatCurrency(summary.totalCollected)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3">
          <p className="text-[11px] font-medium text-slate-500">{t('Pending')}</p>
          <p className="mt-1 truncate text-base font-bold text-amber-600">
            {formatCurrency(summary.pendingTotal)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-3">
          <p className="text-[11px] font-medium text-slate-500">{t('Today')}</p>
          <p className="mt-1 truncate text-base font-bold text-indigo-600">
            {formatCurrency(summary.todayCollected)}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={handleGenerateMonthly}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60"
        >
          <CalendarPlus className="h-4 w-4" />
          {t('Generate Dues')}
        </button>
        <button
          type="button"
          disabled={pgs.length === 0}
          onClick={() => setAddOpen(true)}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          {t('Record Entry')}
        </button>
      </div>

      {/* Search & Status Filter */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('Search tenant, room, or title...')}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-8 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1 text-slate-400"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex gap-2">
          {['All', 'Pending', 'Paid'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-300'
              }`}
            >
              {t(st)}
            </button>
          ))}
        </div>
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
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-12 text-sm text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
          {t('Loading ledger...')}
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <ReceiptIndianRupee className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-bold text-slate-900">{t('No ledger entries yet')}</p>
          <p className="mt-1 text-xs text-slate-500">
            {t('Record a payment or generate monthly rent dues for your active residents.')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <article key={entry.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-bold text-slate-900">{entry.tenantName}</h3>
                  <p className="truncate text-xs text-slate-500">
                    {entry.pgName}
                    {entry.roomNumber ? ` · Room ${entry.roomNumber}` : ''}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    entry.status === 'Paid'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {t(entry.status)}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                <div>
                  <p className="font-semibold text-slate-700">{entry.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {entry.status === 'Paid'
                      ? `${t('Paid')} ${entry.paidDate} · ${t(entry.paymentMethod || 'UPI')}`
                      : `${t('Due')}: ${entry.dueDate}`}
                  </p>
                </div>
                <p className="text-sm font-bold text-slate-900">{formatCurrency(entry.amount)}</p>
              </div>

              {entry.status === 'Pending' && (
                <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setCollectTarget(entry);
                      setCollectMethod('UPI');
                      setCollectNotes('');
                    }}
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 text-xs font-semibold text-white transition hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t('Collect Payment')}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDeleteEntry(entry)}
                    aria-label={t('Delete pending entry')}
                    className="inline-flex h-8 w-9 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Collect Payment Sheet */}
      {collectTarget && (
        <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end justify-center">
          <div onClick={() => !busy && setCollectTarget(null)} className="fixed inset-0 bg-slate-900/45" />
          <div className="relative z-10 w-full rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">{t('Collect Payment')}</h2>
                <p className="text-xs text-slate-500">
                  {collectTarget.tenantName} · {formatCurrency(collectTarget.amount)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => !busy && setCollectTarget(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCollectSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">{t('Payment Method')}</label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {PAYMENT_METHODS.map((method) => (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setCollectMethod(method)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        collectMethod === method
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 text-slate-600 hover:border-indigo-300'
                      }`}
                    >
                      {t(method)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">{t('Notes')} ({t('Optional')})</label>
                <input
                  type="text"
                  value={collectNotes}
                  onChange={(e) => setCollectNotes(e.target.value)}
                  placeholder={t('Transaction ref / remarks')}
                  className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="h-11 w-full rounded-xl bg-emerald-600 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                {busy ? t('Recording...') : `${t('Mark as Paid')} ${formatCurrency(collectTarget.amount)}`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Record New Ledger Entry Sheet */}
      {addOpen && (
        <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end justify-center">
          <div onClick={() => !busy && setAddOpen(false)} className="fixed inset-0 bg-slate-900/45" />
          <div className="relative z-10 max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">{t('Record Rent / Fee Entry')}</h2>
              <button
                type="button"
                onClick={() => !busy && setAddOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEntry} className="mt-4 space-y-3">
              {tenants.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t('Select Resident (Optional)')}
                  </label>
                  <select
                    value={entryForm.tenantId}
                    onChange={(e) => handleTenantSelect(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500"
                  >
                    <option value="">{t('Custom / Manual Tenant')}</option>
                    {tenants.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} (Room {t.roomNumber} · {t.pgName})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700">{t('PG Property')} *</label>
                <select
                  required
                  value={entryForm.pgId}
                  onChange={(e) => setEntryForm({ ...entryForm, pgId: e.target.value })}
                  className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500"
                >
                  {pgs.map((pg) => (
                    <option key={pg.id} value={pg.id}>
                      {pg.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder={`${t('Tenant Name')} *`}
                  value={entryForm.tenantName}
                  onChange={(e) => setEntryForm({ ...entryForm, tenantName: e.target.value })}
                  className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500"
                />
                <input
                  type="text"
                  placeholder={t('Room No.')}
                  value={entryForm.roomNumber}
                  onChange={(e) => setEntryForm({ ...entryForm, roomNumber: e.target.value })}
                  className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder={t('Title (e.g. Monthly Rent)')}
                  value={entryForm.title}
                  onChange={(e) => setEntryForm({ ...entryForm, title: e.target.value })}
                  className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500"
                />
                <input
                  type="number"
                  min="1"
                  required
                  placeholder={`${t('Amount')} (₹) *`}
                  value={entryForm.amount}
                  onChange={(e) => setEntryForm({ ...entryForm, amount: e.target.value })}
                  className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={entryForm.status}
                  onChange={(e) => setEntryForm({ ...entryForm, status: e.target.value })}
                  className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500"
                >
                  <option value="Pending">{t('Mark Pending Due')}</option>
                  <option value="Paid">{t('Already Paid')}</option>
                </select>
                {entryForm.status === 'Paid' && (
                  <select
                    value={entryForm.paymentMethod}
                    onChange={(e) => setEntryForm({ ...entryForm, paymentMethod: e.target.value })}
                    className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <button
                type="submit"
                disabled={busy}
                className="h-11 w-full rounded-xl bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                {busy ? t('Saving...') : t('Save Entry')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Ledger;
