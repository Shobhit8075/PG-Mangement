import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Building2,
  MapPin,
  BedDouble,
  Star,
  LayoutGrid,
  List,
  CheckCircle,
  Ban,
  Trash2,
} from "lucide-react";
import { useAdmin } from "../context/adminStore";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";
import SlideOver from "../components/SlideOver";
import { formatDate, formatINR } from "../utils/formatters";

const AMENITY_OPTIONS = [
  "Wi-Fi",
  "AC",
  "Meals",
  "Laundry",
  "CCTV",
  "Power Backup",
  "Gym",
  "Biometric",
  "Parking",
  "Housekeeping",
];

const EMPTY_PG = {
  name: "",
  ownerId: "",
  city: "",
  area: "",
  type: "Co-living",
  totalBeds: 60,
  occupiedBeds: 0,
  minRent: 8000,
  maxRent: 14000,
  amenities: ["Wi-Fi", "Meals", "CCTV"],
  status: "Pending Review",
};

const PgManagement = () => {
  const { pgs, owners, addPg, updatePg, setPgStatus, deletePg, addToast } =
    useAdmin();

  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [viewMode, setViewMode] = useState("grid");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_PG);
  const [selectedPgId, setSelectedPgId] = useState(null);

  const cities = useMemo(
    () => ["All", ...Array.from(new Set(pgs.map((p) => p.city))).sort()],
    [pgs]
  );

  const filteredPgs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pgs.filter((pg) => {
      const matchesQ =
        !q ||
        pg.name.toLowerCase().includes(q) ||
        pg.city.toLowerCase().includes(q) ||
        pg.area.toLowerCase().includes(q) ||
        pg.ownerName.toLowerCase().includes(q);
      const matchesCity = cityFilter === "All" || pg.city === cityFilter;
      const matchesType = typeFilter === "All" || pg.type === typeFilter;
      const matchesStatus = statusFilter === "All" || pg.status === statusFilter;
      return matchesQ && matchesCity && matchesType && matchesStatus;
    });
  }, [pgs, search, cityFilter, typeFilter, statusFilter]);

  const metrics = useMemo(() => {
    const totalBeds = pgs.reduce((sum, p) => sum + p.totalBeds, 0);
    const occupiedBeds = pgs.reduce((sum, p) => sum + p.occupiedBeds, 0);
    const occupancy = totalBeds ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
    const pending = pgs.filter((p) => p.status === "Pending Review").length;
    return { total: pgs.length, totalBeds, occupancy, pending };
  }, [pgs]);

  const selectedPg = useMemo(
    () => pgs.find((p) => p.id === selectedPgId) || null,
    [pgs, selectedPgId]
  );

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_PG,
      ownerId: owners[0]?.id || "",
    });
    setModalOpen(true);
  };

  const openEditModal = (pg) => {
    setEditingId(pg.id);
    setForm({
      name: pg.name,
      ownerId: pg.ownerId,
      city: pg.city,
      area: pg.area,
      type: pg.type,
      totalBeds: pg.totalBeds,
      occupiedBeds: pg.occupiedBeds,
      minRent: pg.minRent,
      maxRent: pg.maxRent,
      amenities: pg.amenities || [],
      status: pg.status,
    });
    setModalOpen(true);
  };

  const toggleAmenity = (amenity) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.city.trim() || !form.area.trim()) {
      addToast("Property name, city, and area are required", "error");
      return;
    }
    const totalBeds = Number(form.totalBeds) || 1;
    const occupiedBeds = Math.min(Number(form.occupiedBeds) || 0, totalBeds);
    const owner = owners.find((o) => o.id === form.ownerId);

    if (editingId) {
      updatePg(editingId, {
        ...form,
        totalBeds,
        occupiedBeds,
        minRent: Number(form.minRent) || 0,
        maxRent: Number(form.maxRent) || 0,
        ownerName: owner ? owner.name : undefined,
      });
    } else {
      addPg({
        ...form,
        totalBeds,
        occupiedBeds,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          ["Total PG Buildings", metrics.total, "text-slate-900"],
          ["Total Bed Capacity", metrics.totalBeds, "text-indigo-600"],
          ["Avg Bed Occupancy", `${metrics.occupancy}%`, "text-emerald-600"],
          ["Pending Verification", metrics.pending, "text-amber-600"],
        ].map(([label, val, color]) => (
          <div
            key={label}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5"
          >
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className={`mt-1 text-2xl font-bold ${color}`}>{val}</p>
          </div>
        ))}
      </div>

      {/* Filters & View Toggle */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search PG, area, owner..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>

          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none"
          >
            {cities.map((c) => (
              <option key={c} value={c}>
                {c === "All" ? "All Cities" : c}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none"
          >
            <option value="All">All Types</option>
            <option value="Boys">Boys</option>
            <option value="Girls">Girls</option>
            <option value="Co-living">Co-living</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Approved">Approved</option>
            <option value="Pending Review">Pending Review</option>
            <option value="Suspended">Suspended</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-2.5 lg:justify-end">
          <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`rounded-lg p-1.5 transition ${
                viewMode === "grid"
                  ? "bg-white text-indigo-600 shadow-xs"
                  : "text-slate-500"
              }`}
              aria-label="Grid view"
            >
              <LayoutGrid size={16} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`rounded-lg p-1.5 transition ${
                viewMode === "table"
                  ? "bg-white text-indigo-600 shadow-xs"
                  : "text-slate-500"
              }`}
              aria-label="Table view"
            >
              <List size={16} />
            </button>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Plus size={16} />
            Add PG
          </button>
        </div>
      </div>

      {/* Grid or Table View */}
      {filteredPgs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
          <Building2 size={32} className="mx-auto text-slate-300" />
          <p className="mt-2 text-sm font-semibold text-slate-700">
            No PG buildings found
          </p>
          <p className="text-xs text-slate-500">
            Try clearing your filters or register a new PG property.
          </p>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredPgs.map((pg) => {
            const pct = pg.totalBeds
              ? Math.round((pg.occupiedBeds / pg.totalBeds) * 100)
              : 0;
            return (
              <div
                key={pg.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-200 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                      {pg.type}
                    </span>
                    <StatusBadge status={pg.status} />
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedPgId(pg.id)}
                    className="mt-3 text-left"
                  >
                    <h3 className="text-base font-bold text-slate-900 hover:text-indigo-600">
                      {pg.name}
                    </h3>
                  </button>

                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin size={13} />
                    {pg.area}, {pg.city}
                  </p>

                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-slate-600">
                        <BedDouble size={14} className="text-slate-400" />
                        Occupancy ({pg.occupiedBeds}/{pg.totalBeds} beds)
                      </span>
                      <span className="font-bold text-slate-900">{pct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 80
                            ? "bg-emerald-500"
                            : pct >= 50
                            ? "bg-indigo-500"
                            : "bg-amber-400"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(pg.amenities || []).slice(0, 4).map((am) => (
                      <span
                        key={am}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                      >
                        {am}
                      </span>
                    ))}
                    {(pg.amenities || []).length > 4 && (
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                        +{pg.amenities.length - 4}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs">
                  <div>
                    <p className="font-semibold text-slate-800">
                      {formatINR(pg.minRent)} – {formatINR(pg.maxRent)}
                    </p>
                    <p className="text-slate-500">Owner: {pg.ownerName}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {pg.status === "Pending Review" && (
                      <button
                        type="button"
                        onClick={() => setPgStatus(pg.id, "Approved")}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1.5 font-semibold text-white hover:bg-emerald-700"
                      >
                        Approve
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedPgId(pg.id)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Inspect
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">PG Building</th>
                  <th className="px-5 py-3.5">Owner</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Occupancy</th>
                  <th className="px-5 py-3.5">Rent Range</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPgs.map((pg) => (
                  <tr key={pg.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => setSelectedPgId(pg.id)}
                        className="text-left"
                      >
                        <p className="text-sm font-semibold text-slate-900 hover:text-indigo-600">
                          {pg.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {pg.area}, {pg.city}
                        </p>
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-700">
                      {pg.ownerName}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-600">
                      {pg.type}
                    </td>
                    <td className="px-5 py-3.5 text-sm font-semibold text-slate-900">
                      {pg.occupiedBeds}/{pg.totalBeds} beds
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-700">
                      {formatINR(pg.minRent)}–{formatINR(pg.maxRent)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={pg.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        {pg.status !== "Approved" && (
                          <button
                            type="button"
                            onClick={() => setPgStatus(pg.id, "Approved")}
                            className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                            title="Approve PG"
                          >
                            <CheckCircle size={16} />
                          </button>
                        )}
                        {pg.status !== "Suspended" && (
                          <button
                            type="button"
                            onClick={() => setPgStatus(pg.id, "Suspended")}
                            className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50"
                            title="Suspend PG"
                          >
                            <Ban size={16} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deletePg(pg.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete PG"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit PG Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit PG Building" : "Register PG Building"}
        subtitle="Add property details, bed capacity, and amenities"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                PG Property Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Emerald Living — Indiranagar"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                PG Owner
              </label>
              <select
                value={form.ownerId}
                onChange={(e) => setForm({ ...form, ownerId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                {owners.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} ({o.city})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                PG Category
              </label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500"
              >
                <option value="Co-living">Co-living</option>
                <option value="Boys">Boys</option>
                <option value="Girls">Girls</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                City *
              </label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Bengaluru"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Area / Locality *
              </label>
              <input
                type="text"
                required
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                placeholder="Indiranagar"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Total Beds
              </label>
              <input
                type="number"
                min={1}
                value={form.totalBeds}
                onChange={(e) => setForm({ ...form, totalBeds: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Occupied Beds
              </label>
              <input
                type="number"
                min={0}
                value={form.occupiedBeds}
                onChange={(e) =>
                  setForm({ ...form, occupiedBeds: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Min Monthly Rent (₹)
              </label>
              <input
                type="number"
                min={1000}
                value={form.minRent}
                onChange={(e) => setForm({ ...form, minRent: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Max Monthly Rent (₹)
              </label>
              <input
                type="number"
                min={1000}
                value={form.maxRent}
                onChange={(e) => setForm({ ...form, maxRent: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-700">
              Amenities
            </label>
            <div className="flex flex-wrap gap-2">
              {AMENITY_OPTIONS.map((am) => {
                const active = form.amenities.includes(am);
                return (
                  <button
                    key={am}
                    type="button"
                    onClick={() => toggleAmenity(am)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {am}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {editingId ? "Update Property" : "Create PG"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Inspection Slide-Over */}
      <SlideOver
        open={Boolean(selectedPg)}
        onClose={() => setSelectedPgId(null)}
        title={selectedPg?.name || ""}
        subtitle={`${selectedPg?.id || ""} · Added ${formatDate(
          selectedPg?.createdAt
        )}`}
      >
        {selectedPg && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <StatusBadge status={selectedPg.status} />
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {selectedPg.type}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-500">
                <Star size={15} className="fill-amber-400" />
                {selectedPg.rating}
              </span>
            </div>

            <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <p className="font-semibold text-slate-900">
                Owner: {selectedPg.ownerName}
              </p>
              <p className="flex items-center gap-1.5 text-xs text-slate-600">
                <MapPin size={14} /> {selectedPg.area}, {selectedPg.city}
              </p>
              <p className="text-xs text-slate-600">
                Monthly Rent Range:{" "}
                <span className="font-semibold text-slate-900">
                  {formatINR(selectedPg.minRent)} – {formatINR(selectedPg.maxRent)}
                </span>
              </p>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Bed Capacity</span>
                <span>
                  {selectedPg.occupiedBeds} / {selectedPg.totalBeds} occupied
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-indigo-600"
                  style={{
                    width: `${Math.round(
                      (selectedPg.occupiedBeds / (selectedPg.totalBeds || 1)) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Verified Amenities
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {(selectedPg.amenities || []).map((a) => (
                  <span
                    key={a}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    {a}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  setSelectedPgId(null);
                  openEditModal(selectedPg);
                }}
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Edit Details
              </button>
              {selectedPg.status !== "Approved" ? (
                <button
                  type="button"
                  onClick={() => setPgStatus(selectedPg.id, "Approved")}
                  className="flex-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Approve Property
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setPgStatus(selectedPg.id, "Suspended")}
                  className="flex-1 rounded-xl bg-rose-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-rose-700"
                >
                  Suspend
                </button>
              )}
            </div>
          </div>
        )}
      </SlideOver>
    </div>
  );
};

export default PgManagement;
