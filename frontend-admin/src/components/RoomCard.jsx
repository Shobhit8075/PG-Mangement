import { BedDouble, Edit3, Eye, Trash2 } from 'lucide-react';
import { useLanguage } from '../context/languageStore';

const formatRoomLabel = (roomNumber) =>
  /room/i.test(String(roomNumber || '')) ? roomNumber : `Room ${roomNumber}`;

const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

const RoomCard = ({ room, pgLabel, onView, onEdit, onDelete }) => {
  const { t } = useLanguage();
  const occupied = Number(room.occupiedBeds || 0);
  const capacity = Number(room.bedCapacity || 0);
  const freeBeds = Math.max(0, capacity - occupied);

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-indigo-300 hover:shadow-sm">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {formatRoomLabel(room.roomNumber)}
            </h3>
            <p className="text-xs font-medium text-indigo-600">
              {t(room.roomType)}
              {pgLabel ? ` · ${pgLabel}` : ''}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              freeBeds > 0
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            <BedDouble className="h-3.5 w-3.5" />
            {occupied}/{capacity} {t('Beds')}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs">
          <div>
            <p className="text-slate-500">{t('Room Rent Only')}</p>
            <p className="mt-0.5 font-bold text-slate-900">{formatCurrency(room.roomRentOnly)}</p>
          </div>
          <div>
            <p className="text-slate-500">{t('Food Rent')}</p>
            <p className="mt-0.5 font-bold text-slate-900">{formatCurrency(room.foodRent)}</p>
          </div>
        </div>

        <div className="mt-3">
          {room.facilities?.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {room.facilities.map((fac, idx) => (
                <span
                  key={fac.id || `${fac.name}-${idx}`}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                >
                  {fac.name}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-slate-400">{t('No facilities selected')}</p>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => onView(room)}
          className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600"
        >
          <Eye className="h-3.5 w-3.5" />
          {t('View')}
        </button>

        <button
          type="button"
          onClick={() => onEdit(room)}
          className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/70 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-600 hover:text-white"
        >
          <Edit3 className="h-3.5 w-3.5" />
          {t('Edit')}
        </button>

        <button
          type="button"
          onClick={() => onDelete(room)}
          className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-600 transition hover:bg-rose-600 hover:text-white"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {t('Delete')}
        </button>
      </div>
    </article>
  );
};

export default RoomCard;
