import { useEffect, useState } from 'react';
import { AlertTriangle, BedDouble, CalendarDays, DoorOpen, Loader2, Mail, Phone, Utensils, Wallet, X } from 'lucide-react';
import { SharedRoomFields } from './RoomFields';
import { useLanguage } from '../context/languageStore';
import api from '../api/client';

const formatRoomLabel = (roomNumber) =>
  /room/i.test(String(roomNumber || '')) ? roomNumber : `Room ${roomNumber}`;

const formatCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

export const ViewRoomModal = ({ room, onClose }) => {
  const { t } = useLanguage();
  const [occupantsResponse, setOccupantsResponse] = useState(null);
  const roomId = room?.id;
  const occupantsState =
    occupantsResponse?.roomId === roomId ? occupantsResponse : null;
  const occupants = occupantsState?.occupants || [];
  const loadingOccupants = Boolean(roomId && !occupantsState);
  const occupantError = occupantsState?.error || '';

  useEffect(() => {
    if (!roomId) return undefined;

    let active = true;
    api
      .get('/owner/tenants', { params: { roomId, status: 'Active' } })
      .then((res) => {
        if (active) {
          setOccupantsResponse({
            roomId,
            occupants: res.data?.data?.tenants || [],
            error: '',
          });
        }
      })
      .catch((err) => {
        if (active) {
          setOccupantsResponse({
            roomId,
            occupants: [],
            error: err.response?.data?.message || 'Unable to load room occupants.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [roomId]);

  if (!room) return null;

  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end justify-center">
      <div onClick={onClose} className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="view-room-title"
        className="relative z-10 max-h-[85vh] w-full overflow-y-auto rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-indigo-600 uppercase">
              {t('Room Details')}
            </p>
            <h2 id="view-room-title" className="text-lg font-bold text-slate-900">
              {formatRoomLabel(room.roomNumber)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Close room details')}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="flex items-center gap-1.5 text-xs text-slate-500">
              <DoorOpen className="h-3.5 w-3.5 text-indigo-600" /> {t('Room Type')}
            </dt>
            <dd className="mt-1 font-semibold text-slate-900">{t(room.roomType)}</dd>
          </div>

          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="flex items-center gap-1.5 text-xs text-slate-500">
              <BedDouble className="h-3.5 w-3.5 text-indigo-600" /> {t('Occupancy')}
            </dt>
            <dd className="mt-1 font-semibold text-slate-900">
              {room.occupiedBeds || 0}/{room.bedCapacity} {t('Beds')}
            </dd>
          </div>

          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="flex items-center gap-1.5 text-xs text-slate-500">
              <Wallet className="h-3.5 w-3.5 text-indigo-600" /> {t('Room Rent Only')}
            </dt>
            <dd className="mt-1 font-semibold text-indigo-600">{formatCurrency(room.roomRentOnly)}</dd>
          </div>

          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="flex items-center gap-1.5 text-xs text-slate-500">
              <Utensils className="h-3.5 w-3.5 text-indigo-600" /> {t('Food Rent')}
            </dt>
            <dd className="mt-1 font-semibold text-indigo-600">{formatCurrency(room.foodRent)}</dd>
          </div>
        </dl>

        <div className="mt-4">
          <p className="text-xs font-semibold text-slate-700">{t('Facilities')}</p>
          {room.facilities?.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {room.facilities.map((fac, idx) => (
                <span
                  key={fac.id || `${fac.name}-${idx}`}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  {fac.name}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-xs text-slate-400">{t('No facilities selected.')}</p>
          )}
        </div>

        <section className="mt-5" aria-busy={loadingOccupants}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              {t('Current Occupants')}
            </h3>
            {!loadingOccupants && !occupantError && (
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                {occupants.length} {t('People')}
              </span>
            )}
          </div>

          {loadingOccupants ? (
            <div className="mt-3 flex items-center justify-center rounded-xl bg-slate-50 py-5 text-xs text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
              {t('Loading occupants...')}
            </div>
          ) : occupantError ? (
            <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
              {t(occupantError)}
            </p>
          ) : occupants.length === 0 ? (
            <p className="mt-3 rounded-xl bg-slate-50 px-3 py-3 text-xs text-slate-500">
              {t('No active occupants in this room.')}
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {occupants.map((occupant) => (
                <article key={occupant.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {occupant.name}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                        <Phone className="h-3 w-3 shrink-0" />
                        {occupant.phone}
                      </p>
                      {occupant.email && (
                        <p className="mt-1 flex items-center gap-1.5 break-all text-xs text-slate-600">
                          <Mail className="h-3 w-3 shrink-0" />
                          {occupant.email}
                        </p>
                      )}
                    </div>
                    <p className="shrink-0 text-xs font-semibold text-indigo-700">
                      {formatCurrency(occupant.monthlyRent)}
                    </p>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-200 pt-2 text-[11px] text-slate-500">
                    {occupant.fatherName && (
                      <span>{t("Father's Name")}: {occupant.fatherName}</span>
                    )}
                    {occupant.joinDate && (
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3 w-3" />
                        {t('Joined on')} {occupant.joinDate}
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 h-11 w-full rounded-xl bg-indigo-600 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          {t('Close')}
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
  const { t } = useLanguage();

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
      setError('Room already exists in this PG.');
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
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end justify-center">
      <div
        onClick={() => !saving && onClose()}
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-room-title"
        className="relative z-10 max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <h2 id="edit-room-title" className="text-base font-bold text-slate-900">
            {t('Edit')} {formatRoomLabel(room.roomNumber)}
          </h2>
          <button
            type="button"
            onClick={() => !saving && onClose()}
            aria-label={t('Close edit modal')}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {t(error)}
            </div>
          )}

          <div>
            <label htmlFor="edit-room-number" className="block text-xs font-semibold text-slate-700">
              {t('Room Number')}
            </label>
            <input
              id="edit-room-number"
              type="text"
              value={values.roomNumber}
              onChange={(e) => updateField('roomNumber', e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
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
              className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {t('Cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-65"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('Updating...')}
                </>
              ) : (
                t('Save Changes')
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
  const { t } = useLanguage();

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
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-center justify-center p-4">
      <div
        onClick={() => !deleting && onClose()}
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-room-title"
        className="relative z-10 w-full rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 id="delete-room-title" className="text-base font-bold text-slate-900">
              {t('Delete')} {formatRoomLabel(room.roomNumber)}?
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {t('This will permanently remove this room from this PG. Occupied rooms cannot be deleted.')}
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
          >
            {t(error)}
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {t('Cancel')}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-65"
          >
            {deleting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {t('Deleting...')}
              </>
            ) : (
              t('Delete Room')
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
