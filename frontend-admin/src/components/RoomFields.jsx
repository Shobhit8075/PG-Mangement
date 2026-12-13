import { Check } from 'lucide-react';

export const FacilitySelector = ({ facilities, selectedIds, onToggle, idPrefix = 'fac' }) => (
  <div>
    <span className="block text-xs font-semibold text-[#263A30]">Facilities</span>
    {facilities.length === 0 ? (
      <p className="mt-1.5 rounded-xl border border-[#E8EAE4] bg-[#F7F6F0] px-3.5 py-2.5 text-xs text-[#68756D]">
        No facilities available yet in Facility Management.
      </p>
    ) : (
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {facilities.map((facility) => {
          const checked = selectedIds.includes(facility.id);
          const inputId = `${idPrefix}-${facility.id}`;
          return (
            <label
              key={facility.id}
              htmlFor={inputId}
              className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                checked
                  ? 'border-[#124C3A] bg-[#124C3A]/8 text-[#124C3A]'
                  : 'border-[#E8EAE4] bg-[#F7F6F0]/60 text-[#263A30] hover:border-[#267653]/40'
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
                    ? 'border-[#124C3A] bg-[#124C3A] text-white'
                    : 'border-[#68756D]/40 bg-white'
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
  </div>
);

export const SharedRoomFields = ({
  values,
  onChange,
  roomTypes,
  facilities,
  onToggleFacility,
  idPrefix = 'room',
}) => (
  <>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor={`${idPrefix}-type`} className="block text-xs font-semibold text-[#263A30]">
          Room Type
        </label>
        <select
          id={`${idPrefix}-type`}
          value={values.roomType}
          onChange={(e) => onChange('roomType', e.target.value)}
          className="mt-1.5 h-11 w-full rounded-xl border border-[#E8EAE4] bg-[#F7F6F0]/60 px-3.5 text-sm text-[#263A30] focus:border-[#124C3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#124C3A]/15"
        >
          {roomTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${idPrefix}-capacity`} className="block text-xs font-semibold text-[#263A30]">
          Bed Capacity
        </label>
        <input
          id={`${idPrefix}-capacity`}
          type="number"
          min="1"
          step="1"
          value={values.bedCapacity}
          onChange={(e) => onChange('bedCapacity', e.target.value)}
          placeholder="e.g. 2"
          className="mt-1.5 h-11 w-full rounded-xl border border-[#E8EAE4] bg-[#F7F6F0]/60 px-3.5 text-sm text-[#263A30] placeholder:text-[#68756D]/60 focus:border-[#124C3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#124C3A]/15"
        />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-rent`} className="block text-xs font-semibold text-[#263A30]">
          Room Rent Only (₹)
        </label>
        <input
          id={`${idPrefix}-rent`}
          type="number"
          min="0"
          step="1"
          value={values.roomRentOnly}
          onChange={(e) => onChange('roomRentOnly', e.target.value)}
          placeholder="e.g. 6500"
          className="mt-1.5 h-11 w-full rounded-xl border border-[#E8EAE4] bg-[#F7F6F0]/60 px-3.5 text-sm text-[#263A30] placeholder:text-[#68756D]/60 focus:border-[#124C3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#124C3A]/15"
        />
      </div>

      <div>
        <label htmlFor={`${idPrefix}-food`} className="block text-xs font-semibold text-[#263A30]">
          Food Rent (₹)
        </label>
        <input
          id={`${idPrefix}-food`}
          type="number"
          min="0"
          step="1"
          value={values.foodRent}
          onChange={(e) => onChange('foodRent', e.target.value)}
          placeholder="e.g. 2500"
          className="mt-1.5 h-11 w-full rounded-xl border border-[#E8EAE4] bg-[#F7F6F0]/60 px-3.5 text-sm text-[#263A30] placeholder:text-[#68756D]/60 focus:border-[#124C3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#124C3A]/15"
        />
      </div>
    </div>

    <FacilitySelector
      facilities={facilities}
      selectedIds={values.facilities}
      onToggle={onToggleFacility}
      idPrefix={`${idPrefix}-fac`}
    />
  </>
);
