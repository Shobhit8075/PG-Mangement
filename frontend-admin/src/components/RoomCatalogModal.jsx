import { useState } from 'react';
import { BedDouble, Plus, Settings2, Trash2, X } from 'lucide-react';
import api from '../api/client';
import { useLanguage } from '../context/languageStore';

const RoomCatalogModal = ({
  roomTypes,
  facilities,
  onCatalogChange,
  onClose,
}) => {
  const { t } = useLanguage();
  const [roomTypeName, setRoomTypeName] = useState('');
  const [facilityName, setFacilityName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const runAction = async (action) => {
    setSaving(true);
    setError('');
    try {
      const response = await action();
      onCatalogChange(response.data?.data || {});
    } catch (err) {
      setError(err.response?.data?.message || t('Unable to update room options.'));
    } finally {
      setSaving(false);
    }
  };

  const addRoomType = async (event) => {
    event.preventDefault();
    if (!roomTypeName.trim()) return;
    await runAction(() => api.post('/owner/rooms/types', { name: roomTypeName.trim() }));
    setRoomTypeName('');
  };

  const addFacility = async (event) => {
    event.preventDefault();
    if (!facilityName.trim()) return;
    await runAction(() => api.post('/owner/facilities', { name: facilityName.trim() }));
    setFacilityName('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-white">
      <section role="dialog" aria-modal="true" aria-labelledby="room-catalog-title" className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#f7f9fc] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <header className="sticky top-0 z-10 flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-4 py-3.5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Settings2 className="h-4 w-4" /></span>
            <div>
              <h2 id="room-catalog-title" className="text-sm font-bold text-slate-900">{t('Room Types & Facilities')}</h2>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={t('Close')} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-2xl">
        {error && <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700">{t(error)}</p>}

        <section className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_16px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><BedDouble className="h-5 w-5" /></span>
            <div><h3 className="text-sm font-bold text-slate-900">{t('Room Types')}</h3><p className="mt-0.5 text-[11px] text-slate-500">{roomTypes.length} {t('available')}</p></div>
          </div>
          <form onSubmit={addRoomType} className="mt-4 flex gap-2">
            <input value={roomTypeName} onChange={(event) => setRoomTypeName(event.target.value)} maxLength={40} placeholder={t('e.g. Family Room')} className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
            <button type="submit" disabled={saving || !roomTypeName.trim()} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"><Plus className="h-4 w-4" />{t('Add')}</button>
          </form>
          <div className="mt-4 space-y-2">
            {roomTypes.map((name) => {
              return <div key={name} className="flex min-h-11 items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2"><span className="text-sm font-medium text-slate-700">{t(name)}</span><button type="button" aria-label={`${t('Remove')} ${name}`} title={t('Remove')} disabled={saving} onClick={() => runAction(() => api.delete('/owner/rooms/types', { params: { name } }))} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button></div>;
            })}
          </div>
        </section>

        <section className="mt-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_4px_16px_rgba(15,23,42,0.04)] sm:p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600"><Settings2 className="h-5 w-5" /></span>
            <div><h3 className="text-sm font-bold text-slate-900">{t('Facilities')}</h3><p className="mt-0.5 text-[11px] text-slate-500">{facilities.length} {t('available')}</p></div>
          </div>
          <form onSubmit={addFacility} className="mt-4 flex gap-2">
            <input value={facilityName} onChange={(event) => setFacilityName(event.target.value)} maxLength={40} placeholder={t('e.g. Air Purifier')} className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100" />
            <button type="submit" disabled={saving || !facilityName.trim()} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"><Plus className="h-4 w-4" />{t('Add')}</button>
          </form>
          <div className="mt-4 grid grid-cols-1 gap-2 min-[390px]:grid-cols-2">
            {facilities.map((facility) => {
              return <div key={facility.id} className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/80 px-3"><span className="min-w-0 truncate text-xs font-medium text-slate-700">{t(facility.name)}</span><button type="button" aria-label={`${t('Remove')} ${facility.name}`} title={t('Remove')} disabled={saving} onClick={() => runAction(() => api.delete(`/owner/facilities/${encodeURIComponent(facility.id)}`))} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button></div>;
            })}
          </div>
        </section>
        </div>
        </div>
      </section>
    </div>
  );
};

export default RoomCatalogModal;
