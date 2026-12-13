import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Plus } from 'lucide-react';
import api from '../api/client';
import { SharedRoomFields } from '../components/RoomFields';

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
      api.get(`/pgs/${encodeURIComponent(idOrSlug)}/rooms`),
      api.get('/rooms/types'),
      api.get('/facilities'),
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
      const res = await api.post(`/pgs/${encodeURIComponent(idOrSlug)}/rooms`, {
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
      const res = await api.post(`/pgs/${encodeURIComponent(idOrSlug)}/rooms/bulk`, {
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
    <div className="space-y-5 bg-[#F7F6F0] px-4 pt-4 pb-8 lg:px-0 lg:pt-0">
      <button
        type="button"
        onClick={() => navigate(`/pgs/${idOrSlug}`)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAE4] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#263A30] shadow-2xs transition hover:border-[#124C3A]/30 hover:text-[#124C3A]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-[#E8EAE4] bg-[#FFFFFF] py-16 text-sm text-[#68756D]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#124C3A]" />
          Loading room management...
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {loadError}
        </div>
      ) : (
        <>
          <header className="rounded-2xl bg-[#124C3A] px-5 py-5 text-white shadow-sm sm:px-6">
            <p className="text-[11px] font-semibold tracking-wider text-[#D6B779] uppercase">
              {pg?.name}
            </p>
            <h1 className="mt-0.5 text-xl font-bold tracking-tight sm:text-2xl">
              Room Management
            </h1>
            <p className="mt-1 text-xs text-emerald-100/85 sm:text-sm">
              Add and manage rooms for this PG.
            </p>
          </header>

          {/* Creation Tabs & Form */}
          <section className="rounded-2xl border border-[#E8EAE4] bg-[#FFFFFF] p-4 shadow-xs sm:p-6">
            <div
              role="tablist"
              aria-label="Room creation mode"
              className="grid w-full grid-cols-2 rounded-xl bg-[#F7F6F0] p-1"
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
                    className={`w-full rounded-lg px-4 py-2.5 text-center text-xs font-semibold transition sm:text-sm ${
                      active
                        ? 'bg-[#124C3A] text-white shadow-xs'
                        : 'text-[#68756D] hover:text-[#263A30]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {formError}
              </div>
            )}

            {activeTab === 'single' ? (
              <form onSubmit={handleSingleSubmit} className="mt-5 space-y-4" noValidate>
                <div>
                  <label htmlFor="single-room-number" className="block text-xs font-semibold text-[#263A30]">
                    Room Number
                  </label>
                  <input
                    id="single-room-number"
                    type="text"
                    value={singleForm.roomNumber}
                    onChange={(e) => updateSingle('roomNumber', e.target.value)}
                    placeholder="e.g. 101"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#E8EAE4] bg-[#F7F6F0]/60 px-3.5 text-sm text-[#263A30] placeholder:text-[#68756D]/60 focus:border-[#124C3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#124C3A]/15 sm:max-w-xs"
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

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#124C3A] px-5 text-sm font-semibold text-white transition hover:bg-[#267653] disabled:opacity-65"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Creating Room...
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" />
                        Create Room
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleMultiSubmit} className="mt-5 space-y-4" noValidate>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="multi-count" className="block text-xs font-semibold text-[#263A30]">
                      No. of Rooms
                    </label>
                    <input
                      id="multi-count"
                      type="number"
                      min="1"
                      step="1"
                      value={multiForm.numberOfRooms}
                      onChange={(e) => updateMulti('numberOfRooms', e.target.value)}
                      placeholder="e.g. 7"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#E8EAE4] bg-[#F7F6F0]/60 px-3.5 text-sm text-[#263A30] placeholder:text-[#68756D]/60 focus:border-[#124C3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#124C3A]/15"
                    />
                  </div>

                  <div>
                    <label htmlFor="multi-start" className="block text-xs font-semibold text-[#263A30]">
                      Room Start Number
                    </label>
                    <input
                      id="multi-start"
                      type="number"
                      min="1"
                      step="1"
                      value={multiForm.startNumber}
                      onChange={(e) => updateMulti('startNumber', e.target.value)}
                      placeholder="e.g. 101"
                      className="mt-1.5 h-11 w-full rounded-xl border border-[#E8EAE4] bg-[#F7F6F0]/60 px-3.5 text-sm text-[#263A30] placeholder:text-[#68756D]/60 focus:border-[#124C3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#124C3A]/15"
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

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#124C3A] px-5 text-sm font-semibold text-white transition hover:bg-[#267653] disabled:opacity-65"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Creating Rooms...
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" />
                        Create Rooms
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default PGRooms;
