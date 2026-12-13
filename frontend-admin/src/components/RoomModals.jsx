import { useState } from 'react';
import { AlertTriangle, BedDouble, DoorOpen, Loader2, Utensils, Wallet, X } from 'lucide-react';
import { SharedRoomFields } from './RoomFields';

const formatRoomLabel = (roomNumber) =>
  /room/i.test(String(roomNumber || '')) ? roomNumber : `Room ${roomNumber}`;

const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

export const ViewRoomModal = ({ room, onClose }) => {
  if (!room) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div onClick={onClose} className="fixed inset-0 bg-black/45 backdrop-blur-[1px]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="view-room-title"
        className="relative z-10 w-full max-w-md rounded-t-3xl border border-[#E8EAE4] bg-[#FFFFFF] p-6 shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-[#E8EAE4] pb-3.5">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-[#267653] uppercase">
              Room Details
            </p>
            <h2 id="view-room-title" className="text-lg font-bold text-[#263A30]">
              {formatRoomLabel(room.roomNumber)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close room details"
            className="rounded-full p-1.5 text-[#68756D] hover:bg-[#F7F6F0] hover:text-[#263A30]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-[#F7F6F0] p-3">
            <dt className="flex items-center gap-1.5 text-xs text-[#68756D]">
              <DoorOpen className="h-3.5 w-3.5 text-[#124C3A]" /> Room Type
            </dt>
            <dd className="mt-1 font-semibold text-[#263A30]">{room.roomType}</dd>
          </div>

          <div className="rounded-xl bg-[#F7F6F0] p-3">
            <dt className="flex items-center gap-1.5 text-xs text-[#68756D]">
              <BedDouble className="h-3.5 w-3.5 text-[#124C3A]" /> Bed Capacity
            </dt>
            <dd className="mt-1 font-semibold text-[#263A30]">{room.bedCapacity} Beds</dd>
          </div>

          <div className="rounded-xl bg-[#F7F6F0] p-3">
            <dt className="flex items-center gap-1.5 text-xs text-[#68756D]">
              <Wallet className="h-3.5 w-3.5 text-[#124C3A]" /> Room Rent Only
            </dt>
            <dd className="mt-1 font-semibold text-[#124C3A]">{formatCurrency(room.roomRentOnly)}</dd>
          </div>

          <div className="rounded-xl bg-[#F7F6F0] p-3">
            <dt className="flex items-center gap-1.5 text-xs text-[#68756D]">
              <Utensils className="h-3.5 w-3.5 text-[#124C3A]" /> Food Rent
            </dt>
            <dd className="mt-1 font-semibold text-[#124C3A]">{formatCurrency(room.foodRent)}</dd>
          </div>
        </dl>

        <div className="mt-4">
          <p className="text-xs font-semibold text-[#263A30]">Facilities</p>
          {room.facilities?.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {room.facilities.map((fac, idx) => (
                <span
                  key={fac.id || `${fac.name}-${idx}`}
                  className="rounded-lg border border-[#E8EAE4] bg-[#F7F6F0] px-2.5 py-1 text-xs font-medium text-[#263A30]"
                >
                  {fac.name}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-xs text-[#68756D]">No facilities selected.</p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 h-10 w-full rounded-xl bg-[#124C3A] text-sm font-semibold text-white transition hover:bg-[#267653]"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export const EditRoomModal = ({
  room,
  roomTypes,
  facilities,
  existingRoomNumbers,
  onClose,
  onSave,
}) => {
  const [values, setValues] = useState(() => ({
    roomNumber: room?.roomNumber || '',
    roomType: room?.roomType || roomTypes[0] || 'Single Sharing',
    bedCapacity: String(room?.bedCapacity ?? ''),
    roomRentOnly: String(room?.roomRentOnly ?? ''),
    foodRent: String(room?.foodRent ?? ''),
    facilities: (room?.facilities || []).map((f) => f.id).filter(Boolean),
  }));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (!room) return null;

  const updateField = (field, val) => setValues((prev) => ({ ...prev, [field]: val }));

  const toggleFacility = (id) => {
    setValues((prev) => ({
      ...prev,
      facilities: prev.facilities.includes(id)
        ? prev.facilities.filter((item) => item !== id)
        : [...prev.facilities, id],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const roomNumber = values.roomNumber.trim();
    const bedCapacity = Number(values.bedCapacity);
    const roomRentOnly = Number(values.roomRentOnly);
    const foodRent = Number(values.foodRent);

    if (!roomNumber) {
      setError('Room number is required.');
      return;
    }
    if (roomNumber !== room.roomNumber && existingRoomNumbers.has(roomNumber)) {
      setError(`Room ${roomNumber} already exists in this PG.`);
      return;
    }
    if (!Number.isInteger(bedCapacity) || bedCapacity < 1) {
      setError('Bed capacity must be a whole number of at least 1.');
      return;
    }
    if (values.roomRentOnly === '' || !Number.isFinite(roomRentOnly) || roomRentOnly < 0) {
      setError('Please enter a valid room rent (0 or more).');
      return;
    }
    if (values.foodRent === '' || !Number.isFinite(foodRent) || foodRent < 0) {
      setError('Please enter a valid food rent (0 or more).');
      return;
    }

    setError('');
    setSaving(true);
    try {
      await onSave(room.id, {
        roomNumber,
        roomType: values.roomType,
        bedCapacity,
        roomRentOnly,
        foodRent,
        facilities: values.facilities,
      });
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update room.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div
        onClick={() => !saving && onClose()}
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-room-title"
        className="relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[#E8EAE4] bg-[#FFFFFF] p-6 shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-[#E8EAE4] pb-3.5">
          <h2 id="edit-room-title" className="text-lg font-bold text-[#263A30]">
            Edit {formatRoomLabel(room.roomNumber)}
          </h2>
          <button
            type="button"
            onClick={() => !saving && onClose()}
            aria-label="Close edit modal"
            className="rounded-full p-1.5 text-[#68756D] hover:bg-[#F7F6F0] hover:text-[#263A30]"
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
            <label htmlFor="edit-room-number" className="block text-xs font-semibold text-[#263A30]">
              Room Number
            </label>
            <input
              id="edit-room-number"
              type="text"
              value={values.roomNumber}
              onChange={(e) => updateField('roomNumber', e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E8EAE4] bg-[#F7F6F0]/60 px-3.5 text-sm text-[#263A30] focus:border-[#124C3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#124C3A]/15"
            />
          </div>

          <SharedRoomFields
            values={values}
            onChange={updateField}
            roomTypes={roomTypes}
            facilities={facilities}
            onToggleFacility={toggleFacility}
            idPrefix="edit-room"
          />

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="h-10 rounded-xl border border-[#E8EAE4] bg-white px-4 text-sm font-semibold text-[#263A30] hover:bg-[#F7F6F0]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#124C3A] px-5 text-sm font-semibold text-white transition hover:bg-[#267653] disabled:opacity-65"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                'Save Changes'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const DeleteRoomDialog = ({ room, onClose, onConfirm }) => {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  if (!room) return null;

  const handleDelete = async () => {
    setError('');
    setDeleting(true);
    try {
      await onConfirm(room);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to delete room.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={() => !deleting && onClose()}
        className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-room-title"
        className="relative z-10 w-full max-w-sm rounded-3xl border border-[#E8EAE4] bg-[#FFFFFF] p-6 shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 id="delete-room-title" className="text-base font-bold text-[#263A30]">
              Delete {formatRoomLabel(room.roomNumber)}?
            </h2>
            <p className="mt-1 text-xs text-[#68756D]">
              This will permanently remove {formatRoomLabel(room.roomNumber)} from this PG. Occupied rooms cannot
              be deleted.
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {error}
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="h-10 rounded-xl border border-[#E8EAE4] bg-white px-4 text-xs font-semibold text-[#263A30] hover:bg-[#F7F6F0]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-65"
          >
            {deleting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Deleting...
              </>
            ) : (
              'Delete Room'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
