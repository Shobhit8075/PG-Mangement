import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  Phone,
  Plus,
  Search,
  UserCheck,
  UserMinus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import api, { resolveAssetUrl } from '../api/client';
import { useLanguage } from '../context/languageStore';

const STATUS_BADGE = {
  Pending: 'bg-amber-50 text-amber-700',
  Approved: 'bg-emerald-50 text-emerald-700',
  Rejected: 'bg-rose-50 text-rose-700',
  Active: 'bg-emerald-50 text-emerald-700',
  Vacated: 'bg-slate-100 text-slate-600',
};

const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

const Applications = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [tab, setTab] = useState('applications');
  const [statusFilter, setStatusFilter] = useState('Pending');
  const [search, setSearch] = useState('');

  const [applications, setApplications] = useState([]);
  const [tenants, setTenants] = useState([]);
  const [pgs, setPgs] = useState([]);
  const [availableRooms, setAvailableRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [viewingApp, setViewingApp] = useState(null);
  const [approvingApp, setApprovingApp] = useState(null);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [includeFood, setIncludeFood] = useState(true);
  const [customRent, setCustomRent] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const [rejectingApp, setRejectingApp] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const [walkinOpen, setWalkinOpen] = useState(false);
  const [walkinForm, setWalkinForm] = useState({
    pgId: '',
    name: '',
    email: '',
    mobileNumber: '',
    fatherName: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [appsRes, tenantsRes] = await Promise.all([
        api.get('/owner/applications'),
        api.get('/owner/tenants', { params: { status: 'All' } }),
      ]);
      const loadedPgs = appsRes.data?.data?.pgs || [];
      setApplications(appsRes.data?.data?.applications || []);
      setPgs(loadedPgs);
      setAvailableRooms(appsRes.data?.data?.availableRooms || []);
      setTenants(tenantsRes.data?.data?.tenants || []);
      setWalkinForm((prev) => ({
        ...prev,
        pgId: prev.pgId || loadedPgs[0]?.id || '',
      }));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load applications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/owner/applications'),
      api.get('/owner/tenants', { params: { status: 'All' } }),
    ])
      .then(([appsRes, tenantsRes]) => {
        if (!active) return;
        const loadedPgs = appsRes.data?.data?.pgs || [];
        setApplications(appsRes.data?.data?.applications || []);
        setPgs(loadedPgs);
        setAvailableRooms(appsRes.data?.data?.availableRooms || []);
        setTenants(tenantsRes.data?.data?.tenants || []);
        setWalkinForm((prev) => ({
          ...prev,
          pgId: prev.pgId || loadedPgs[0]?.id || '',
        }));
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load applications.');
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
    const timer = setTimeout(() => setToast(''), 3400);
    return () => clearTimeout(timer);
  }, [toast]);

  const filteredApplications = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((app) => {
      const matchesStatus = statusFilter === 'All' || app.status === statusFilter;
      const matchesQ =
        !q ||
        app.name.toLowerCase().includes(q) ||
        app.mobileNumber.toLowerCase().includes(q) ||
        app.pgName.toLowerCase().includes(q);
      return matchesStatus && matchesQ;
    });
  }, [applications, statusFilter, search]);

  const filteredTenants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenants.filter((t) => {
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.phone.toLowerCase().includes(q) ||
        (t.pgName || '').toLowerCase().includes(q) ||
        (t.roomNumber || '').toLowerCase().includes(q)
      );
    });
  }, [tenants, search]);

  const roomsForApprovingPg = useMemo(() => {
    if (!approvingApp) return [];
    return availableRooms.filter((r) => r.pgId === approvingApp.pgId);
  }, [availableRooms, approvingApp]);

  const openApproveSheet = (app) => {
    const pgRooms = availableRooms.filter((r) => r.pgId === app.pgId);
    const first = pgRooms[0] || null;
    setApprovingApp(app);
    setSelectedRoomId(first?.id || '');
    setIncludeFood(true);
    setCustomRent(
      first ? String((Number(first.roomRentOnly) || 0) + (Number(first.foodRent) || 0)) : ''
    );
  };

  const handleRoomPickChange = (roomId) => {
    setSelectedRoomId(roomId);
    const r = roomsForApprovingPg.find((item) => item.id === roomId);
    if (r) {
      setCustomRent(
        String((Number(r.roomRentOnly) || 0) + (includeFood ? Number(r.foodRent) || 0 : 0))
      );
    }
  };

  const handleToggleIncludeFood = (checked) => {
    setIncludeFood(checked);
    const r = roomsForApprovingPg.find((item) => item.id === selectedRoomId);
    if (r) {
      setCustomRent(
        String((Number(r.roomRentOnly) || 0) + (checked ? Number(r.foodRent) || 0 : 0))
      );
    }
  };

  const handleApproveSubmit = async (e) => {
    e.preventDefault();
    if (!approvingApp || !selectedRoomId) return;
    setActionBusy(true);
    try {
      const res = await api.post(`/owner/applications/${approvingApp.id}/approve`, {
        roomId: selectedRoomId,
        includeFood,
        monthlyRent: Number(customRent) || 0,
      });
      setToast(res.data?.message || 'Application approved.');
      setApprovingApp(null);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to approve application.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectingApp) return;
    setActionBusy(true);
    try {
      const res = await api.post(`/owner/applications/${rejectingApp.id}/reject`, {
        reason: rejectReason.trim(),
      });
      setToast(res.data?.message || 'Application rejected.');
      setRejectingApp(null);
      setRejectReason('');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reject application.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleVacateTenant = async (tenant) => {
    setActionBusy(true);
    try {
      const res = await api.post(`/owner/tenants/${tenant.id}/vacate`);
      setToast(res.data?.message || 'Tenant vacated.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to vacate tenant.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleWalkinSubmit = async (e) => {
    e.preventDefault();
    setActionBusy(true);
    setError('');
    try {
      const res = await api.post('/owner/applications', walkinForm);
      setToast(res.data?.message || 'Walk-in application added.');
      setWalkinOpen(false);
      setWalkinForm({
        pgId: pgs[0]?.id || '',
        name: '',
        email: '',
        mobileNumber: '',
        fatherName: '',
      });
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add application.');
    } finally {
      setActionBusy(false);
    }
  };

  const pendingCount = applications.filter((a) => a.status === 'Pending').length;
  const activeTenantCount = tenants.filter((t) => t.status === 'Active').length;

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
              {t('Onboarding')}
            </p>
            <h1 className="mt-0.5 text-xl font-bold tracking-tight">{t('Applications & Residents')}</h1>
            <p className="mt-1 text-xs text-indigo-100/90">
              {t('Review QR form requests, assign beds, and manage active tenants.')}
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <Users className="h-5 w-5" />
          </div>
        </div>
      </header>

      {/* Main Switcher Tabs */}
      <div className="grid grid-cols-2 rounded-xl bg-slate-200/70 p-1">
        <button
          type="button"
          onClick={() => setTab('applications')}
          className={`rounded-lg py-2 text-xs font-semibold transition ${
            tab === 'applications'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t('Applications')} ({pendingCount} {t('Pending')})
        </button>
        <button
          type="button"
          onClick={() => setTab('tenants')}
          className={`rounded-lg py-2 text-xs font-semibold transition ${
            tab === 'tenants'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t('Residents')} ({activeTenantCount} {t('Active')})
        </button>
      </div>

      {/* Search + Walk-in Button */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(tab === 'applications' ? 'Search applicant or PG...' : 'Search resident or room...')}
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
        {tab === 'applications' && pgs.length > 0 && (
          <button
            type="button"
            onClick={() => setWalkinOpen(true)}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            {t('Walk-in')}
          </button>
        )}
      </div>

      {tab === 'applications' && (
        <div className="flex gap-2 overflow-x-auto pb-0.5">
          {['Pending', 'Approved', 'Rejected', 'All'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-300'
              }`}
            >
              {t(st)}
            </button>
          ))}
        </div>
      )}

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
          {t('Loading records...')}
        </div>
      ) : tab === 'applications' ? (
        filteredApplications.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <FileText className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-bold text-slate-900">{t('No applications found')}</p>
            <p className="mt-1 text-xs text-slate-500">
              {t('Share your PG QR code or add a walk-in tenant request.')}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredApplications.map((app) => (
              <article
                key={app.id}
                className="rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-slate-900">{app.name}</h3>
                    <p className="mt-0.5 truncate text-xs font-medium text-indigo-600">{app.pgName}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      STATUS_BADGE[app.status] || 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {t(app.status)}
                  </span>
                </div>

                <div className="mt-3 space-y-1 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    {app.mobileNumber}
                  </p>
                  <p className="truncate text-slate-500">
                    {t('Father')}: {app.fatherName} · {app.email}
                  </p>
                  {app.assignedRoomNumber && (
                    <p className="font-semibold text-emerald-700">
                      {t('Assigned')}: {t('Room')} {app.assignedRoomNumber}
                    </p>
                  )}
                </div>

                <div className="mt-3.5 flex items-center gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setViewingApp(app)}
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:border-indigo-300"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {t('Details')}
                  </button>
                  {app.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={() => openApproveSheet(app)}
                        className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t('Approve')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectingApp(app)}
                        className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-600 hover:bg-rose-600 hover:text-white"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {t('Reject')}
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )
      ) : filteredTenants.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <UserCheck className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-bold text-slate-900">{t('No residents yet')}</p>
          <p className="mt-1 text-xs text-slate-500">
            {t('Approve a pending application to assign a bed to a resident.')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTenants.map((tenant) => (
            <article key={tenant.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{tenant.name}</h3>
                  <p className="text-xs font-medium text-indigo-600">
                    {tenant.pgName} · {t('Room')} {tenant.roomNumber}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    STATUS_BADGE[tenant.status] || 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {t(tenant.status)}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
                <span>{tenant.phone}</span>
                <span className="font-bold text-slate-900">
                  {formatCurrency(tenant.monthlyRent)}/mo
                </span>
              </div>
              {tenant.status === 'Active' && (
                <div className="mt-3 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleVacateTenant(tenant)}
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-600 transition hover:bg-rose-600 hover:text-white"
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                    {t('Mark Vacated')}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* View Application Details & Aadhaar Modal */}
      {viewingApp && (
        <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end justify-center">
          <div onClick={() => setViewingApp(null)} className="fixed inset-0 bg-slate-900/45" />
          <div className="relative z-10 max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">{viewingApp.name}</h2>
                <p className="text-xs text-indigo-600">{viewingApp.pgName}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingApp(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between rounded-xl bg-slate-50 px-3 py-2">
                <dt className="text-slate-500">{t('Mobile')}</dt>
                <dd className="font-semibold text-slate-900">{viewingApp.mobileNumber}</dd>
              </div>
              <div className="flex justify-between rounded-xl bg-slate-50 px-3 py-2">
                <dt className="text-slate-500">{t('Email')}</dt>
                <dd className="font-semibold text-slate-900">{viewingApp.email}</dd>
              </div>
              <div className="flex justify-between rounded-xl bg-slate-50 px-3 py-2">
                <dt className="text-slate-500">{t("Father's Name")}</dt>
                <dd className="font-semibold text-slate-900">{viewingApp.fatherName}</dd>
              </div>
              {viewingApp.rejectionReason && (
                <div className="rounded-xl bg-rose-50 px-3 py-2 text-rose-700">
                  {t('Reason')}: {viewingApp.rejectionReason}
                </div>
              )}
            </dl>
            {(viewingApp.aadhaarFrontUrl || viewingApp.aadhaarBackUrl) && (
              <div className="mt-4 space-y-3">
                <p className="text-xs font-semibold text-slate-700">{t('Aadhaar Documents')}</p>
                {viewingApp.aadhaarFrontUrl && (
                  <img
                    src={resolveAssetUrl(viewingApp.aadhaarFrontUrl)}
                    alt={t('Aadhaar Front')}
                    className="h-40 w-full rounded-xl border border-slate-200 object-cover"
                  />
                )}
                {viewingApp.aadhaarBackUrl && (
                  <img
                    src={resolveAssetUrl(viewingApp.aadhaarBackUrl)}
                    alt={t('Aadhaar Back')}
                    className="h-40 w-full rounded-xl border border-slate-200 object-cover"
                  />
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Approve & Assign Room Sheet */}
      {approvingApp && (
        <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end justify-center">
          <div onClick={() => !actionBusy && setApprovingApp(null)} className="fixed inset-0 bg-slate-900/45" />
          <div className="relative z-10 w-full rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">{t('Approve & Assign Room')}</h2>
                <p className="text-xs text-slate-500">{approvingApp.name} · {approvingApp.pgName}</p>
              </div>
              <button
                type="button"
                onClick={() => !actionBusy && setApprovingApp(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {roomsForApprovingPg.length === 0 ? (
              <div className="mt-4 space-y-3">
                <p className="rounded-xl bg-amber-50 p-3 text-xs font-medium text-amber-800">
                  {t('No rooms with available beds found in')} {approvingApp.pgName}. {t('Add rooms first to approve this application.')}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const pgId = approvingApp.pgId;
                    setApprovingApp(null);
                    navigate(`/pgs/${pgId}/rooms`);
                  }}
                  className="h-11 w-full rounded-xl bg-indigo-600 text-xs font-semibold text-white"
                >
                  {t('Add Rooms to')} {approvingApp.pgName}
                </button>
              </div>
            ) : (
              <form onSubmit={handleApproveSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">{t('Select Room')} *</label>
                  <select
                    required
                    value={selectedRoomId}
                    onChange={(e) => handleRoomPickChange(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-indigo-500"
                  >
                    {roomsForApprovingPg.map((r) => (
                      <option key={r.id} value={r.id}>
                        {t('Room')} {r.roomNumber} ({t(r.roomType)}) · {r.bedCapacity - r.occupiedBeds} {t('bed(s) free')}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={includeFood}
                    onChange={(e) => handleToggleIncludeFood(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  {t('Include Food Rent in monthly total')}
                </label>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    {t('Monthly Rent')} (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={customRent}
                    onChange={(e) => setCustomRent(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-indigo-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={actionBusy}
                  className="h-11 w-full rounded-xl bg-emerald-600 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                >
                  {actionBusy ? t('Approving...') : t('Confirm & Assign Bed')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Reject Reason Sheet */}
      {rejectingApp && (
        <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end justify-center">
          <div onClick={() => !actionBusy && setRejectingApp(null)} className="fixed inset-0 bg-slate-900/45" />
          <div className="relative z-10 w-full rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl">
            <h2 className="text-base font-bold text-slate-900">{t('Reject Application?')}</h2>
            <p className="mt-1 text-xs text-slate-500">{rejectingApp.name} · {rejectingApp.pgName}</p>
            <form onSubmit={handleRejectSubmit} className="mt-4 space-y-4">
              <textarea
                rows={2}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={t('Optional reason (e.g. No beds available)')}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs outline-none focus:border-indigo-500"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRejectingApp(null)}
                  className="h-10 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  {t('Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={actionBusy}
                  className="h-10 rounded-xl bg-rose-600 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  {actionBusy ? t('Rejecting...') : t('Reject')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Walk-in Application Sheet */}
      {walkinOpen && (
        <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end justify-center">
          <div onClick={() => !actionBusy && setWalkinOpen(false)} className="fixed inset-0 bg-slate-900/45" />
          <div className="relative z-10 w-full rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">{t('Add Walk-in Application')}</h2>
              <button
                type="button"
                onClick={() => setWalkinOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleWalkinSubmit} className="mt-4 space-y-3">
              <select
                required
                value={walkinForm.pgId}
                onChange={(e) => setWalkinForm({ ...walkinForm, pgId: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500"
              >
                {pgs.map((pg) => (
                  <option key={pg.id} value={pg.id}>
                    {pg.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder={t('Applicant Full Name *')}
                value={walkinForm.name}
                onChange={(e) => setWalkinForm({ ...walkinForm, name: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500"
              />
              <input
                type="tel"
                required
                placeholder={t('Mobile Number *')}
                value={walkinForm.mobileNumber}
                onChange={(e) => setWalkinForm({ ...walkinForm, mobileNumber: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500"
              />
              <input
                type="email"
                placeholder={t('Email (Optional)')}
                value={walkinForm.email}
                onChange={(e) => setWalkinForm({ ...walkinForm, email: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500"
              />
              <input
                type="text"
                required
                placeholder={t("Father's Name *")}
                value={walkinForm.fatherName}
                onChange={(e) => setWalkinForm({ ...walkinForm, fatherName: e.target.value })}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={actionBusy}
                className="h-11 w-full rounded-xl bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                {actionBusy ? t('Saving...') : t('Save Application')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Applications;
