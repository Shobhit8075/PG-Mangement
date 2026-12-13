import { BedDouble, Edit3, Eye, Trash2 } from 'lucide-react';

const formatRoomLabel = (roomNumber) =>
  /room/i.test(String(roomNumber || '')) ? roomNumber : `Room ${roomNumber}`;

const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

const RoomCard = ({ room, onView, onEdit, onDelete }) => (
  <article className="flex flex-col justify-between rounded-2xl border border-[#E8EAE4] bg-[#FFFFFF] p-4 shadow-2xs transition hover:border-[#124C3A]/30 hover:shadow-sm">
    <div>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[#263A30]">
            {formatRoomLabel(room.roomNumber)}
          </h3>
          <p className="text-xs font-medium text-[#267653]">{room.roomType}</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-lg bg-[#F7F6F0] px-2.5 py-1 text-xs font-semibold text-[#263A30]">
          <BedDouble className="h-3.5 w-3.5 text-[#124C3A]" />
          {room.bedCapacity} Beds
        </span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-[#F7F6F0] p-2.5 text-xs">
        <div>
          <p className="text-[#68756D]">Room Rent Only</p>
          <p className="mt-0.5 font-bold text-[#263A30]">{formatCurrency(room.roomRentOnly)}</p>
        </div>
        <div>
          <p className="text-[#68756D]">Food Rent</p>
          <p className="mt-0.5 font-bold text-[#263A30]">{formatCurrency(room.foodRent)}</p>
        </div>
      </div>

      <div className="mt-3">
        {room.facilities?.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {room.facilities.map((fac, idx) => (
              <span
                key={fac.id || `${fac.name}-${idx}`}
                className="rounded-md border border-[#E8EAE4] bg-[#FFFFFF] px-2 py-0.5 text-[11px] font-medium text-[#68756D]"
              >
                {fac.name}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-[11px] text-[#68756D]">No facilities selected</p>
        )}
      </div>
    </div>

    <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#E8EAE4] pt-3">
      <button
        type="button"
        onClick={() => onView(room)}
        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[#E8EAE4] bg-[#F7F6F0] text-xs font-semibold text-[#263A30] transition hover:border-[#124C3A]/30 hover:text-[#124C3A]"
      >
        <Eye className="h-3.5 w-3.5" />
        View
      </button>

      <button
        type="button"
        onClick={() => onEdit(room)}
        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[#124C3A]/20 bg-[#FFFFFF] text-xs font-semibold text-[#124C3A] transition hover:bg-[#124C3A] hover:text-white"
      >
        <Edit3 className="h-3.5 w-3.5" />
        Edit
      </button>

      <button
        type="button"
        onClick={() => onDelete(room)}
        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50/60 text-xs font-semibold text-red-600 transition hover:bg-red-600 hover:text-white"
      >
        <Trash2 className="h-3.5 w-3.5" />
        Delete
      </button>
    </div>
  </article>
);

export default RoomCard;
