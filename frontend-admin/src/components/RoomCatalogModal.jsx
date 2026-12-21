import { useState } from 'react';
import { Plus, Settings2, Trash2, X } from 'lucide-react';
import api from '../api/client';
import { useLanguage } from '../context/languageStore';

const RoomCatalogModal = ({
  roomTypes,
  customRoomTypes,
  facilities,
  customFacilities,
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
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end justify-center">
      <button type="button" aria-label={t('Close room options')} onClick={onClose} className="fixed inset-0 bg-slate-950/45 backdrop-blur-[1px]" />
      <section role="dialog" aria-modal="true" aria-labelledby="room-catalog-title" className="relative z-10 max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl">
        <header className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><Settings2 className="h-4 w-4" /></span>
            <div>
              <h2 id="room-catalog-title" className="text-sm font-bold text-slate-900">{t('Room Types & Facilities')}</h2>
              <p className="mt-0.5 text-[10px] text-slate-500">{t('Customize the options available when adding rooms.')}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={t('Close')} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </header>

        {error && <p role="alert" className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{t(error)}</p>}

        <section className="rounded-2xl border border-slate-200 p-3.5">
          <div className="flex items-center justify-between gap-2"><div><h3 className="text-xs font-bold text-slate-900">{t('Room Types')}</h3><p className="mt-0.5 text-[10px] text-slate-500">{roomTypes.length} {t('available')}</p></div></div>
          <form onSubmit={addRoomType} className="mt-3 flex gap-2">
            <input value={roomTypeName} onChange={(event) => setRoomTypeName(event.target.value)} maxLength={40} placeholder={t('e.g. Family Room')} className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-400" />
            <button type="submit" disabled={saving || !roomTypeName.trim()} className="inline-flex h-10 items-center gap-1 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white disabled:opacity-50"><Plus className="h-3.5 w-3.5" />{t('Add')}</button>
          </form>
          <div className="mt-3 space-y-1.5">
            {roomTypes.map((name) => {
              const isCustom = customRoomTypes.includes(name);
              return <div key={name} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2"><span className="text-xs font-medium text-slate-700">{t(name)}</span>{isCustom && <button type="button" aria-label={`${t('Remove')} ${name}`} disabled={saving} onClick={() => runAction(() => api.delete('/owner/rooms/types', { params: { name } }))} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" /></button>}</div>;
            })}
          </div>
        </section>

        <section className="mt-3 rounded-2xl border border-slate-200 p-3.5">
          <div><h3 className="text-xs font-bold text-slate-900">{t('Facilities')}</h3><p className="mt-0.5 text-[10px] text-slate-500">{facilities.length} {t('available')}</p></div>
          <form onSubmit={addFacility} className="mt-3 flex gap-2">
            <input value={facilityName} onChange={(event) => setFacilityName(event.target.value)} maxLength={40} placeholder={t('e.g. Air Purifier')} className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-indigo-400" />
            <button type="submit" disabled={saving || !facilityName.trim()} className="inline-flex h-10 items-center gap-1 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white disabled:opacity-50"><Plus className="h-3.5 w-3.5" />{t('Add')}</button>
          </form>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {facilities.map((facility) => {
              const isCustom = customFacilities.some((item) => item.id === facility.id);
              return <span key={facility.id} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 py-1 pl-2.5 pr-1 text-[10px] font-medium text-slate-700">{t(facility.name)}{isCustom && <button type="button" aria-label={`${t('Remove')} ${facility.name}`} disabled={saving} onClick={() => runAction(() => api.delete(`/owner/facilities/${encodeURIComponent(facility.id)}`))} className="rounded-full p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"><X className="h-3 w-3" /></button>}</span>;
            })}
          </div>
        </section>
      </section>
    </div>
  );
};

export default RoomCatalogModal;
