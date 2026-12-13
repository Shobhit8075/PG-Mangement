import { Check } from 'lucide-react';
import { useLanguage } from '../context/languageStore';

export const FacilitySelector = ({ facilities, selectedIds, onToggle, idPrefix = 'fac' }) => {
  const { t } = useLanguage();
  return <div>
    <span className="block text-xs font-semibold text-slate-700">{t('Facilities')}</span>
    {facilities.length === 0 ? (
      <p className="mt-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
        {t('No facilities available yet.')}
      </p>
    ) : (
      <div className="mt-2 grid grid-cols-2 gap-2">
        {facilities.map((facility) => {
          const checked = selectedIds.includes(facility.id);
          const inputId = `${idPrefix}-${facility.id}`;
          return (
            <label
              key={facility.id}
              htmlFor={inputId}
              className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                checked
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300'
              }`}
            >
              <input
                id={inputId}
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(facility.id)}
                className="sr-only"
              />
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                  checked
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-300 bg-white'
                }`}
              >
                {checked && <Check className="h-3 w-3" />}
              </span>
              <span className="truncate">{facility.name}</span>
            </label>
          );
        })}
      </div>
    )}
  </div>;
};

export const SharedRoomFields = ({
  values,
  onChange,
  roomTypes,
  facilities,
  onToggleFacility,
  idPrefix = 'room',
}) => {
  const { t } = useLanguage();
  return <>
    <div className="grid grid-cols-2 gap-3">
      <div>
        <label htmlFor={`${idPrefix}-type`} className="block text-xs font-semibold text-slate-700">
          {t('Room Type')}
        </label>
        <select
          id={`${idPrefix}-type`}
          value={values.roomType}
          onChange={(e) => onChange('roomType', e.target.value)}
          className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
        >
          {roomTypes.map((type) => (
            <option key={type} value={type}>
              {t(type)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${idPrefix}-capacity`} className="block text-xs font-semibold text-slate-700">
          {t('Bed Capacity')}
        </label>
        <input
          id={`${idPrefix}-capacity`}
          type="number"
          min="1"
          step="1"
          value={values.bedCapacity}
          onChange={(e) => onChange('bedCapacity', e.target.value)}
          placeholder={t('e.g. 2')}
          className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-rent`} className="block text-xs font-semibold text-slate-700">
          {t('Room Rent')} (₹)
        </label>
        <input
          id={`${idPrefix}-rent`}
          type="number"
          min="0"
          step="1"
          value={values.roomRentOnly}
          onChange={(e) => onChange('roomRentOnly', e.target.value)}
          placeholder={t('e.g. 6500')}
          className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-food`} className="block text-xs font-semibold text-slate-700">
          {t('Food Rent')} (₹)
        </label>
        <input
          id={`${idPrefix}-food`}
          type="number"
          min="0"
          step="1"
          value={values.foodRent}
          onChange={(e) => onChange('foodRent', e.target.value)}
          placeholder={t('e.g. 2500')}
          className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
      </div>
    </div>

    <FacilitySelector
      facilities={facilities}
      selectedIds={values.facilities}
      onToggle={onToggleFacility}
      idPrefix={`${idPrefix}-fac`}
    />
  </>;
};
