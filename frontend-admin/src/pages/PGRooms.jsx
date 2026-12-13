import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Plus } from 'lucide-react';
import api from '../api/client';
import { SharedRoomFields } from '../components/RoomFields';
import { useLanguage } from '../context/languageStore';

const DEFAULT_ROOM_TYPES = ['Single Sharing', 'Double Sharing', 'Triple Sharing'];

const makeSingleInitial = (defaultType) => ({
  roomNumber: '',
  roomType: defaultType,
  bedCapacity: '',
  roomRentOnly: '',
  foodRent: '',
  facilities: [],
});

const makeMultiInitial = (defaultType) => ({
  numberOfRooms: '',
  startNumber: '',
  roomType: defaultType,
  bedCapacity: '',
  roomRentOnly: '',
  foodRent: '',
  facilities: [],
});

const PGRooms = () => {
  const { t } = useLanguage();
  const { idOrSlug } = useParams();
  const navigate = useNavigate();

  const [pg, setPg] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [roomTypes, setRoomTypes] = useState(DEFAULT_ROOM_TYPES);
  const [facilities, setFacilities] = useState([]);
  const [loadedKey, setLoadedKey] = useState('');
  const [loadError, setLoadError] = useState('');

  const [activeTab, setActiveTab] = useState('single');
  const [singleForm, setSingleForm] = useState(() => makeSingleInitial(DEFAULT_ROOM_TYPES[0]));
  const [multiForm, setMultiForm] = useState(() => makeMultiInitial(DEFAULT_ROOM_TYPES[0]));
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loading = loadedKey !== idOrSlug;

  useEffect(() => {
    let active = true;

    Promise.all([
      api.get(`/owner/pgs/${encodeURIComponent(idOrSlug)}/rooms`),
      api.get('/owner/rooms/types'),
      api.get('/owner/facilities'),
    ])
      .then(([roomsRes, typesRes, facRes]) => {
        if (!active) return;
        const fetchedTypes = typesRes.data?.data?.roomTypes;
        const validTypes =
          Array.isArray(fetchedTypes) && fetchedTypes.length > 0
            ? fetchedTypes
            : DEFAULT_ROOM_TYPES;

        setPg(roomsRes.data?.data?.pg || null);
        setRooms(roomsRes.data?.data?.rooms || []);
        setRoomTypes(validTypes);
        setFacilities(facRes.data?.data?.facilities || []);
        setSingleForm((prev) => ({ ...prev, roomType: validTypes[0] }));
        setMultiForm((prev) => ({ ...prev, roomType: validTypes[0] }));
        setLoadError('');
        setLoadedKey(idOrSlug);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err.response?.data?.message || 'Unable to load PG room setup.');
        setLoadedKey(idOrSlug);
      });

    return () => {
      active = false;
    };
  }, [idOrSlug]);

  const existingRoomNumbers = useMemo(
    () => new Set(rooms.map((r) => String(r.roomNumber).trim())),
    [rooms]
  );

  const updateSingle = (field, value) => {
    if (formError) setFormError('');
    setSingleForm((prev) => ({ ...prev, [field]: value }));
  };

  const updateMulti = (field, value) => {
    if (formError) setFormError('');
    setMultiForm((prev) => ({ ...prev, [field]: value }));
  };

  const toggleFacility = (setter) => (id) => {
    if (formError) setFormError('');
    setter((prev) => ({
      ...prev,
      facilities: prev.facilities.includes(id)
        ? prev.facilities.filter((item) => item !== id)
        : [...prev.facilities, id],
    }));
  };

  const validateSharedNumbers = (form) => {
    const bedCapacity = Number(form.bedCapacity);
    const roomRentOnly = Number(form.roomRentOnly);
    const foodRent = Number(form.foodRent);

    if (!Number.isInteger(bedCapacity) || bedCapacity < 1 || bedCapacity > 50) {
      return 'Bed capacity must be a whole number between 1 and 50.';
    }
    if (form.roomRentOnly === '' || !Number.isFinite(roomRentOnly) || roomRentOnly < 0) {
      return 'Please enter a valid room rent (0 or more).';
    }
    if (form.foodRent === '' || !Number.isFinite(foodRent) || foodRent < 0) {
      return 'Please enter a valid food rent (0 or more).';
    }
    return null;
  };

  const handleSingleSubmit = async (e) => {
    e.preventDefault();
    const roomNumber = singleForm.roomNumber.trim();
    if (!roomNumber) {
      setFormError('Please enter a room number.');
      return;
    }
    if (existingRoomNumbers.has(roomNumber)) {
      setFormError(`Room ${roomNumber} already exists in this PG.`);
      return;
    }
    const sharedErr = validateSharedNumbers(singleForm);
    if (sharedErr) {
      setFormError(sharedErr);
      return;
    }

    setFormError('');
    setSubmitting(true);
    try {
      const res = await api.post(`/owner/pgs/${encodeURIComponent(idOrSlug)}/rooms`, {
        roomNumber,
        roomType: singleForm.roomType,
        bedCapacity: Number(singleForm.bedCapacity),
        roomRentOnly: Number(singleForm.roomRentOnly),
        foodRent: Number(singleForm.foodRent),
        facilities: singleForm.facilities,
      });

      navigate(`/pgs/${idOrSlug}`, {
        replace: true,
        state: { toast: res.data?.message || 'Room created successfully.' },
      });
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create room.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMultiSubmit = async (e) => {
    e.preventDefault();
    const count = Number(multiForm.numberOfRooms);
    const startNumber = Number(multiForm.startNumber);

    if (!Number.isInteger(count) || count < 1 || count > 200) {
      setFormError('No. of Rooms must be a whole number between 1 and 200.');
      return;
    }
    if (!Number.isInteger(startNumber) || startNumber < 1) {
      setFormError('Room Start Number must be a positive whole number.');
      return;
    }

    const conflicts = [];
    for (let i = 0; i < count; i += 1) {
      const num = String(startNumber + i);
      if (existingRoomNumbers.has(num)) conflicts.push(num);
    }
    if (conflicts.length > 0) {
      setFormError(`Cannot create rooms. Room number(s) already exist: ${conflicts.join(', ')}.`);
      return;
    }

    const sharedErr = validateSharedNumbers(multiForm);
    if (sharedErr) {
      setFormError(sharedErr);
      return;
    }

    setFormError('');
    setSubmitting(true);
    try {
      const res = await api.post(`/owner/pgs/${encodeURIComponent(idOrSlug)}/rooms/bulk`, {
        numberOfRooms: count,
        startNumber,
        roomType: multiForm.roomType,
        bedCapacity: Number(multiForm.bedCapacity),
        roomRentOnly: Number(multiForm.roomRentOnly),
        foodRent: Number(multiForm.foodRent),
        facilities: multiForm.facilities,
      });

      navigate(`/pgs/${idOrSlug}`, {
        replace: true,
        state: { toast: res.data?.message || `${count} rooms created successfully.` },
      });
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create rooms.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 p-4 pb-8">
      <button
        type="button"
        onClick={() => navigate(`/pgs/${idOrSlug}`)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-600"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('Back')}
      </button>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
          {t('Loading room setup...')}
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
          {t(loadError)}
        </div>
      ) : (
        <>
          <header className="rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-700 p-5 text-white shadow-sm">
            <p className="text-[11px] font-semibold tracking-wider text-indigo-200 uppercase">
              {pg?.name}
            </p>
            <h1 className="mt-0.5 text-xl font-bold tracking-tight">{t('Room Management')}</h1>
            <p className="mt-1 text-xs text-indigo-100/90">
              {t('Add single or bulk rooms for this PG property.')}
            </p>
          </header>

          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <div
              role="tablist"
              aria-label={t('Room creation mode')}
              className="grid w-full grid-cols-2 rounded-xl bg-slate-100 p-1"
            >
              {[
                { key: 'single', label: 'Single Room' },
                { key: 'multiple', label: 'Multiple Rooms' },
              ].map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setActiveTab(tab.key);
                      setFormError('');
                    }}
                    className={`w-full rounded-lg px-3 py-2 text-center text-xs font-semibold transition ${
                      active
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t(tab.label)}
                  </button>
                );
              })}
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                {t(formError)}
              </div>
            )}

            {activeTab === 'single' ? (
              <form onSubmit={handleSingleSubmit} className="mt-5 space-y-4" noValidate>
                <div>
                  <label htmlFor="single-room-number" className="block text-xs font-semibold text-slate-700">
                    {t('Room Number')} *
                  </label>
                  <input
                    id="single-room-number"
                    type="text"
                    value={singleForm.roomNumber}
                    onChange={(e) => updateSingle('roomNumber', e.target.value)}
                    placeholder={t('e.g. 101')}
                    className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                </div>

                <SharedRoomFields
                  values={singleForm}
                  onChange={updateSingle}
                  roomTypes={roomTypes}
                  facilities={facilities}
                  onToggleFacility={toggleFacility(setSingleForm)}
                  idPrefix="single"
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-65"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t('Creating Room...')}
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      {t('Create Room')}
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleMultiSubmit} className="mt-5 space-y-4" noValidate>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="multi-count" className="block text-xs font-semibold text-slate-700">
                      {t('No. of Rooms')} *
                    </label>
                    <input
                      id="multi-count"
                      type="number"
                      min="1"
                      step="1"
                      value={multiForm.numberOfRooms}
                      onChange={(e) => updateMulti('numberOfRooms', e.target.value)}
                      placeholder={t('e.g. 7')}
                      className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>

                  <div>
                    <label htmlFor="multi-start" className="block text-xs font-semibold text-slate-700">
                      {t('Start Number')} *
                    </label>
                    <input
                      id="multi-start"
                      type="number"
                      min="1"
                      step="1"
                      value={multiForm.startNumber}
                      onChange={(e) => updateMulti('startNumber', e.target.value)}
                      placeholder={t('e.g. 101')}
                      className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                    />
                  </div>
                </div>

                <SharedRoomFields
                  values={multiForm}
                  onChange={updateMulti}
                  roomTypes={roomTypes}
                  facilities={facilities}
                  onToggleFacility={toggleFacility(setMultiForm)}
                  idPrefix="multi"
                />

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-65"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t('Creating Rooms...')}
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      {t('Create Rooms')}
                    </>
                  )}
                </button>
              </form>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default PGRooms;
