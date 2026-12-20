import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { DoorOpen, MapPin, Plus } from 'lucide-react';
import api from '../api/client';
import RoomCard from '../components/RoomCard';
import Skeleton from '../components/Skeleton';
import { DeleteRoomDialog, EditRoomModal, ViewRoomModal } from '../components/RoomModals';
import { useLanguage } from '../context/languageStore';

const DEFAULT_ROOM_TYPES = ['Single Sharing', 'Double Sharing', 'Triple Sharing'];

const sortRooms = (list) =>
  [...list].sort((a, b) =>
    String(a.roomNumber).localeCompare(String(b.roomNumber), undefined, { numeric: true })
  );

const PGDetails = () => {
  const { t } = useLanguage();
  const { idOrSlug } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [state, setState] = useState({
    key: '',
    pg: null,
    rooms: [],
    roomTypes: DEFAULT_ROOM_TYPES,
    facilities: [],
    error: '',
  });
  const [toast, setToast] = useState(() => location.state?.toast || '');
  const [viewingRoom, setViewingRoom] = useState(null);
  const [editingRoom, setEditingRoom] = useState(null);
  const [deletingRoom, setDeletingRoom] = useState(null);

  const loading = state.key !== idOrSlug;
  const pg = loading ? null : state.pg;
  const rooms = useMemo(() => (loading ? [] : state.rooms), [loading, state.rooms]);
  const roomTypes = state.roomTypes;
  const facilities = state.facilities;
  const error = loading ? '' : state.error;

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
        setState({
          key: idOrSlug,
          pg: roomsRes.data?.data?.pg || null,
          rooms: sortRooms(roomsRes.data?.data?.rooms || []),
          roomTypes:
            Array.isArray(fetchedTypes) && fetchedTypes.length > 0
              ? fetchedTypes
              : DEFAULT_ROOM_TYPES,
          facilities: facRes.data?.data?.facilities || [],
          error: '',
        });
      })
      .catch((err) => {
        if (!active) return;
        setState({
          key: idOrSlug,
          pg: null,
          rooms: [],
          roomTypes: DEFAULT_ROOM_TYPES,
          facilities: [],
          error: err.response?.data?.message || 'Unable to load PG details.',
        });
      });

    return () => {
      active = false;
    };
  }, [idOrSlug]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const existingRoomNumbers = useMemo(
    () => new Set(rooms.map((r) => String(r.roomNumber).trim())),
    [rooms]
  );

  const handleUpdateRoom = async (roomId, payload) => {
    const res = await api.put(
      `/owner/pgs/${encodeURIComponent(idOrSlug)}/rooms/${roomId}`,
      payload
    );
    const updated = res.data?.data?.room;
    if (updated) {
      setState((prev) => ({
        ...prev,
        rooms: sortRooms(prev.rooms.map((r) => (r.id === roomId ? updated : r))),
      }));
    }
    setToast(res.data?.message || 'Room updated successfully.');
  };

  const handleDeleteRoom = async (room) => {
    const res = await api.delete(`/owner/pgs/${encodeURIComponent(idOrSlug)}/rooms/${room.id}`);
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.filter((r) => r.id !== room.id),
    }));
    setToast(res.data?.message || 'Room deleted successfully.');
  };

  return (
    <div className="space-y-4 p-4 pb-8">
      {loading ? (
        <div className="space-y-4" aria-busy="true">
          <section className="rounded-2xl border border-slate-200 bg-white p-4">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="mt-3 h-3 w-full" />
            <Skeleton className="mt-2 h-3 w-3/4" />
            <Skeleton className="mt-4 h-10 w-full rounded-xl" />
          </section>
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-20 rounded-2xl" />
            <Skeleton className="h-20 rounded-2xl" />
          </div>
          <div className="space-y-3">
            {Array.from({ length: 2 }, (_, index) => (
              <div key={index} className="rounded-2xl border border-slate-200 bg-white p-4">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="mt-3 h-3 w-2/3" />
                <Skeleton className="mt-4 h-10 w-full rounded-xl" />
              </div>
            ))}
          </div>
        </div>
      ) : error || !pg ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
          {t(error || 'PG not found.')}
        </div>
      ) : (
        <>
          <section className="space-y-3">
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">{pg.name}</h1>
              <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-500">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{pg.address}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/pgs/${pg.slug || pg.id}/rooms`)}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              {t('Add Rooms')}
            </button>
          </section>

          {toast && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-700">
              {t(toast)}
            </div>
          )}

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              {t('Rooms')} ({rooms.length})
            </h2>

            {rooms.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <DoorOpen className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900">{t('No rooms added yet')}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {t('Tap Add Rooms above to create rooms for')} {pg.name}.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {rooms.map((room) => (
                  <RoomCard
                    key={room.id}
                    room={room}
                    onView={setViewingRoom}
                    onEdit={setEditingRoom}
                    onDelete={setDeletingRoom}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <ViewRoomModal room={viewingRoom} onClose={() => setViewingRoom(null)} />

      <EditRoomModal
        key={editingRoom?.id || 'edit-closed'}
        room={editingRoom}
        roomTypes={roomTypes}
        facilities={facilities}
        existingRoomNumbers={existingRoomNumbers}
        onClose={() => setEditingRoom(null)}
        onSave={handleUpdateRoom}
      />

      <DeleteRoomDialog
        key={deletingRoom?.id || 'delete-closed'}
        room={deletingRoom}
        onClose={() => setDeletingRoom(null)}
        onConfirm={handleDeleteRoom}
      />
    </div>
  );
};

export default PGDetails;
