import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, DoorOpen, Loader2, MapPin, Plus } from 'lucide-react';
import api from '../api/client';
import RoomCard from '../components/RoomCard';
import { DeleteRoomDialog, EditRoomModal, ViewRoomModal } from '../components/RoomModals';

const DEFAULT_ROOM_TYPES = ['Single Sharing', 'Double Sharing', 'Triple Sharing'];

const sortRooms = (list) =>
  [...list].sort((a, b) =>
    String(a.roomNumber).localeCompare(String(b.roomNumber), undefined, { numeric: true })
  );

const PGDetails = () => {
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
      api.get(`/pgs/${encodeURIComponent(idOrSlug)}/rooms`),
      api.get('/rooms/types'),
      api.get('/facilities'),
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
      `/pgs/${encodeURIComponent(idOrSlug)}/rooms/${roomId}`,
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
    const res = await api.delete(`/pgs/${encodeURIComponent(idOrSlug)}/rooms/${room.id}`);
    setState((prev) => ({
      ...prev,
      rooms: prev.rooms.filter((r) => r.id !== room.id),
    }));
    setToast(res.data?.message || 'Room deleted successfully.');
  };

  return (
    <div className="space-y-5 bg-[#F7F6F0] px-4 pt-4 pb-8 lg:px-0 lg:pt-0">
      <button
        type="button"
        onClick={() => navigate('/properties')}
        className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8EAE4] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#263A30] shadow-2xs transition hover:border-[#124C3A]/30 hover:text-[#124C3A]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-[#E8EAE4] bg-[#FFFFFF] py-14 text-sm text-[#68756D]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#124C3A]" />
          Loading PG details...
        </div>
      ) : error || !pg ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {error || 'PG not found.'}
        </div>
      ) : (
        <>
          <header className="rounded-2xl bg-[#124C3A] px-5 py-5 text-white shadow-sm sm:px-6 sm:py-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-wider text-[#D6B779] uppercase">
                  PG Details
                </p>
                <h1 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">{pg.name}</h1>
                <p className="mt-1.5 flex items-start gap-1.5 text-xs text-emerald-100/85 sm:text-sm">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D6B779]" />
                  <span>{pg.address}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/pgs/${pg.slug || pg.id}/rooms`)}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#D6B779] px-4 text-sm font-semibold text-[#124C3A] shadow-xs transition hover:bg-[#e1c68d]"
              >
                <Plus className="h-4 w-4" />
                Add Rooms
              </button>
            </div>
          </header>

          {toast && (
            <div className="rounded-xl border border-[#267653]/25 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-[#124C3A]">
              {toast}
            </div>
          )}

          {/* Created Rooms Listing */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#263A30]">
              Rooms ({rooms.length})
            </h2>

            {rooms.length === 0 ? (
              <div className="rounded-2xl border border-[#E8EAE4] bg-[#FFFFFF] px-6 py-10 text-center">
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F7F6F0] text-[#124C3A]">
                  <DoorOpen className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-[#263A30]">No rooms added yet</p>
                <p className="mt-1 text-xs text-[#68756D]">
                  Click &ldquo;Add Rooms&rdquo; above to create rooms for {pg.name}.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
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
