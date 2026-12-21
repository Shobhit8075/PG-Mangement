import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, DoorOpen, Loader2, Plus, Search, Settings2, X } from 'lucide-react';
import api from '../api/client';
import RoomCard from '../components/RoomCard';
import { DeleteRoomDialog, EditRoomModal, ViewRoomModal } from '../components/RoomModals';
import { useLanguage } from '../context/languageStore';
import ThemedDropdown from '../components/ThemedDropdown';
import RoomCatalogModal from '../components/RoomCatalogModal';

const DEFAULT_ROOM_TYPES = ['Single Sharing', 'Double Sharing', 'Triple Sharing'];

const Rooms = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [pgs, setPgs] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [roomTypes, setRoomTypes] = useState(DEFAULT_ROOM_TYPES);
  const [facilities, setFacilities] = useState([]);
  const [customRoomTypes, setCustomRoomTypes] = useState([]);
  const [customFacilities, setCustomFacilities] = useState([]);
  const [pgFilter, setPgFilter] = useState('All');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [viewingRoom, setViewingRoom] = useState(null);
  const [editingRoom, setEditingRoom] = useState(null);
  const [deletingRoom, setDeletingRoom] = useState(null);
  const [pickPgModalOpen, setPickPgModalOpen] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/owner/rooms', {
        params: {
          ...(pgFilter !== 'All' ? { pgId: pgFilter } : {}),
          ...(availabilityFilter !== 'all' ? { availability: availabilityFilter } : {}),
        },
      }),
      api.get('/owner/rooms/types'),
      api.get('/owner/facilities'),
    ])
      .then(([roomsRes, typesRes, facRes]) => {
        if (!active) return;
        const fetchedTypes = typesRes.data?.data?.roomTypes;
        setPgs(roomsRes.data?.data?.pgs || []);
        setRooms(roomsRes.data?.data?.rooms || []);
        if (Array.isArray(fetchedTypes) && fetchedTypes.length > 0) {
          setRoomTypes(fetchedTypes);
        }
        setFacilities(facRes.data?.data?.facilities || []);
        setCustomRoomTypes(typesRes.data?.data?.customRoomTypes || []);
        setCustomFacilities(facRes.data?.data?.customFacilities || []);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load rooms.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [pgFilter, availabilityFilter]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter(
      (r) =>
        String(r.roomNumber).toLowerCase().includes(q) ||
        String(r.pgName || '').toLowerCase().includes(q) ||
        String(r.roomType || '').toLowerCase().includes(q)
    );
  }, [rooms, search]);

  const stats = useMemo(() => {
    let totalBeds = 0;
    let occupiedBeds = 0;
    for (const r of rooms) {
      totalBeds += Number(r.bedCapacity) || 0;
      occupiedBeds += Number(r.occupiedBeds) || 0;
    }
    return {
      totalRooms: rooms.length,
      availableBeds: Math.max(0, totalBeds - occupiedBeds),
      occupiedBeds,
    };
  }, [rooms]);

  const editingRoomNumbers = useMemo(() => {
    if (!editingRoom) return new Set();
    return new Set(
      rooms
        .filter((r) => r.pgId === editingRoom.pgId)
        .map((r) => String(r.roomNumber).trim())
    );
  }, [rooms, editingRoom]);

  const handleAddRoomsAction = () => {
    if (pgs.length === 0) {
      navigate('/pg-management');
      return;
    }
    if (pgFilter !== 'All') {
      const target = pgs.find((p) => p.id === pgFilter);
      navigate(`/pgs/${target?.slug || pgFilter}/rooms`);
      return;
    }
    if (pgs.length === 1) {
      navigate(`/pgs/${pgs[0].slug || pgs[0].id}/rooms`);
      return;
    }
    setPickPgModalOpen(true);
  };

  const handleUpdateRoom = async (roomId, payload) => {
    const res = await api.put(
      `/owner/pgs/${encodeURIComponent(editingRoom.pgId)}/rooms/${roomId}`,
      payload
    );
    const updated = res.data?.data?.room;
    if (updated) {
      setRooms((prev) =>
        prev.map((r) => (r.id === roomId ? { ...r, ...updated } : r))
      );
    }
    setToast(res.data?.message || 'Room updated successfully.');
  };

  const handleDeleteRoom = async (room) => {
    const res = await api.delete(
      `/owner/pgs/${encodeURIComponent(room.pgId)}/rooms/${room.id}`
    );
    setRooms((prev) => prev.filter((r) => r.id !== room.id));
    setToast(res.data?.message || 'Room deleted successfully.');
  };

  return (
    <div className="space-y-4 p-4">
      <div className="grid grid-cols-3 gap-2.5">
        {[
          [t('Rooms'), stats.totalRooms, 'text-slate-900'],
          [t('Free Beds'), stats.availableBeds, 'text-emerald-600'],
          [t('Occupied'), stats.occupiedBeds, 'text-indigo-600'],
        ].map(([label, val, color]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-3 text-center">
            <p className="text-[11px] font-medium text-slate-500">{label}</p>
            <p className={`mt-1 text-lg font-bold ${color}`}>{val}</p>
          </div>
        ))}
      </div>

      {/* Filters + Add button */}
      <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('Search room or PG...')}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pr-8 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={handleAddRoomsAction}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            {t('Add Rooms')}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <ThemedDropdown
            value={pgFilter}
            onChange={(e) => setPgFilter(e.target.value)}
            size="sm"
            buttonClassName="font-medium"
          >
            <option value="All">{t('All PGs')}</option>
            {pgs.map((pg) => (
              <option key={pg.id} value={pg.id}>
                {pg.name}
              </option>
            ))}
          </ThemedDropdown>

          <ThemedDropdown
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            size="sm"
            buttonClassName="font-medium"
          >
            <option value="all">{t('All Availability')}</option>
            <option value="available">{t('Beds Available')}</option>
            <option value="full">{t('Fully Occupied')}</option>
          </ThemedDropdown>
        </div>
        <button type="button" onClick={() => setCatalogOpen(true)} className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-100 bg-indigo-50/70 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-50">
          <Settings2 className="h-3.5 w-3.5" />{t('Manage Room Types & Facilities')}
        </button>
      </div>

      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
          {t(toast)}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {t(error)}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-12 text-sm text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-indigo-600" />
          {t('Loading rooms...')}
        </div>
      ) : filteredRooms.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <DoorOpen className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-bold text-slate-900">
            {pgs.length === 0 ? t('Add a PG first') : t('No matching rooms found')}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {pgs.length === 0
              ? t('Create a PG property before setting up rooms.')
              : t('Add rooms or adjust your filters above.')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRooms.map((room) => (
            <RoomCard
              key={room.id}
              room={room}
              pgLabel={room.pgName}
              onView={setViewingRoom}
              onEdit={setEditingRoom}
              onDelete={setDeletingRoom}
            />
          ))}
        </div>
      )}

      {/* Pick PG Modal when adding rooms with All PGs selected */}
      {pickPgModalOpen && (
        <div className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end justify-center">
          <div
            onClick={() => setPickPgModalOpen(false)}
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full rounded-t-3xl border-t border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">{t('Select PG')}</h2>
                <p className="text-xs text-slate-500">{t('Choose which PG to add rooms to')}</p>
              </div>
              <button
                type="button"
                onClick={() => setPickPgModalOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2">
              {pgs.map((pg) => (
                <button
                  key={pg.id}
                  type="button"
                  onClick={() => {
                    setPickPgModalOpen(false);
                    navigate(`/pgs/${pg.slug || pg.id}/rooms`);
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-indigo-300 hover:bg-indigo-50/40"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                    <Building2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{pg.name}</p>
                    <p className="truncate text-xs text-slate-500">{pg.address}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <ViewRoomModal room={viewingRoom} onClose={() => setViewingRoom(null)} />

      <EditRoomModal
        key={editingRoom?.id || 'edit-closed'}
        room={editingRoom}
        roomTypes={roomTypes}
        facilities={facilities}
        existingRoomNumbers={editingRoomNumbers}
        onClose={() => setEditingRoom(null)}
        onSave={handleUpdateRoom}
      />

      <DeleteRoomDialog
        key={deletingRoom?.id || 'delete-closed'}
        room={deletingRoom}
        onClose={() => setDeletingRoom(null)}
        onConfirm={handleDeleteRoom}
      />

      {catalogOpen && (
        <RoomCatalogModal
          roomTypes={roomTypes}
          customRoomTypes={customRoomTypes}
          facilities={facilities}
          customFacilities={customFacilities}
          onCatalogChange={(data) => {
            if (Array.isArray(data.roomTypes)) setRoomTypes(data.roomTypes);
            if (Array.isArray(data.customRoomTypes)) setCustomRoomTypes(data.customRoomTypes);
            if (Array.isArray(data.facilities)) setFacilities(data.facilities);
            if (Array.isArray(data.customFacilities)) setCustomFacilities(data.customFacilities);
          }}
          onClose={() => setCatalogOpen(false)}
        />
      )}
    </div>
  );
};

export default Rooms;
