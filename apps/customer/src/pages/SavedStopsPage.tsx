// Saved Stops & Hubs page: lets users view, filter, and add favorite hubs and bus stops.
import { useEffect, useState } from "react";
import { ChevronRight, Info, MapPin, Plus, Search, Trash2, Warehouse } from "lucide-react";
import { CustomerPortalShell } from "../components/CustomerPortalShell";
import { useAuth } from "../context/AuthContext";
import {
  addSavedLocation,
  deleteSavedLocation,
  getSavedLocations,
  type SavedLocation,
} from "../services/portalService";
import {
  getAvailableHubs,
  getAvailableRoadsideStops,
  type AvailableHub,
  type AvailableRoadsideStop,
} from "../services/parcelService";

type Props = {
  onCustomerCareClick?: () => void;
};

// Shows saved hubs and stops with search, filter tabs, and an Add location form.
export function SavedStopsPage({ onCustomerCareClick }: Props) {
  const { customer } = useAuth();
  const [locations, setLocations] = useState<SavedLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"ALL" | "Stop" | "Hub">("ALL");
  const [search, setSearch] = useState("");
  // Stores which location card is expanded to show extra details.
  const [openId, setOpenId] = useState<string | null>(null);
  // State for the "+ Add location" form.
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState<"Hub" | "Stop">("Stop");
  const [saving, setSaving] = useState(false);
  const [liveHubs, setLiveHubs] = useState<AvailableHub[]>([]);
  const [liveStops, setLiveStops] = useState<AvailableRoadsideStop[]>([]);

  // Fetch live BusBox hubs and roadside bus stops from Supabase for the quick-pick dropdown.
  useEffect(() => {
    let active = true;
    Promise.all([getAvailableHubs(), getAvailableRoadsideStops()]).then(
      ([hubRows, stopRows]) => {
        if (!active) return;
        setLiveHubs(hubRows);
        setLiveStops(stopRows);
      }
    );
    return () => {
      active = false;
    };
  }, []);

  // Fetch saved stops and hubs for the signed-in customer.
  useEffect(() => {
    if (!customer) return;
    let active = true;
    setLoading(true);
    getSavedLocations(customer.id)
      .then((data) => {
        if (active) setLocations(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [customer]);

  // Count how many Stops and Hubs are saved.
  const stopCount = locations.filter((l) => l.type === "Stop").length;
  const hubCount = locations.filter((l) => l.type === "Hub").length;

  // Filter locations by selected tab and search box text.
  const visibleLocations = locations.filter((loc) => {
    const matchesType = filter === "ALL" || loc.type === filter;
    const matchesSearch =
      loc.name.toLowerCase().includes(search.trim().toLowerCase()) ||
      loc.subtitle.toLowerCase().includes(search.trim().toLowerCase());
    return matchesType && matchesSearch;
  });

  // Save a new stop or hub through portalService.
  async function handleAddLocation(e: React.FormEvent) {
    e.preventDefault();
    if (!customer || !newName.trim()) return;

    setSaving(true);
    try {
      const created = await addSavedLocation(customer.id, {
        name: newName,
        type: newType,
      });
      setLocations((prev) => [created, ...prev]);
      setNewName("");
      setAdding(false);
    } finally {
      setSaving(false);
    }
  }

  // Delete a saved stop or hub and update the list right away.
  async function handleDeleteLocation(locationId: string) {
    if (!customer) return;
    await deleteSavedLocation(customer.id, locationId);
    setLocations((prev) => prev.filter((item) => item.id !== locationId));
    if (openId === locationId) setOpenId(null);
  }

  return (
    <CustomerPortalShell
      title="Saved Stops & Hubs"
      showCustomerBadge
      onCustomerCareClick={onCustomerCareClick}
    >
      <div className="space-y-5">
        {/* Page heading and Add location button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold text-[#111827]">Saved Stops &amp; Hubs</h2>
            <p className="mt-1 text-sm text-[#6B7280]">
              Keep your usual parcel drop-off and collection locations in one place.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAdding(!adding)}
            className="flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 text-xs font-semibold text-white hover:bg-[#B91C1C]"
          >
            <Plus className="h-4 w-4" />
            <span>Add location</span>
          </button>
        </div>

        {/* Small form shown when clicking Add location */}
        {adding && (
          <form
            onSubmit={handleAddLocation}
            className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#FECACA] bg-white p-4"
          >
            <select
              value={newType}
              onChange={(e) => {
                setNewType(e.target.value as "Hub" | "Stop");
                setNewName("");
              }}
              className="h-10 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs text-[#111827] outline-none focus:border-[#DC2626]"
            >
              <option value="Stop">Roadside Stop</option>
              <option value="Hub">Regional Hub</option>
            </select>

            {/* Quick-pick from live hubs or bus stops registered in Supabase */}
            {newType === "Hub" && liveHubs.length > 0 && (
              <select
                value={liveHubs.some((h) => h.name === newName) ? newName : ""}
                onChange={(e) => setNewName(e.target.value)}
                className="h-10 min-w-[210px] rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs text-[#111827] outline-none focus:border-[#DC2626]"
              >
                <option value="">Pick an active BusBox hub...</option>
                {liveHubs.map((hub) => (
                  <option key={hub.id} value={hub.name}>
                    {hub.name}
                    {hub.city ? ` (${hub.city})` : ""}
                  </option>
                ))}
              </select>
            )}

            {newType === "Stop" && liveStops.length > 0 && (
              <select
                value={liveStops.some((s) => s.name === newName) ? newName : ""}
                onChange={(e) => setNewName(e.target.value)}
                className="h-10 min-w-[210px] rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs text-[#111827] outline-none focus:border-[#DC2626]"
              >
                <option value="">Pick an active bus stop...</option>
                {liveStops.map((stop) => (
                  <option key={stop.id} value={stop.name}>
                    {stop.name}
                    {stop.routeName ? ` (${stop.routeName})` : ""}
                  </option>
                ))}
              </select>
            )}

            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={
                newType === "Hub"
                  ? "Or type hub name..."
                  : "Or type stop name (e.g. Dehiwala Junction)"
              }
              className="h-10 min-w-[220px] flex-1 rounded-xl border border-[#E5E7EB] px-3 text-xs text-[#111827] outline-none focus:border-[#DC2626]"
            />
            <button
              type="submit"
              disabled={saving}
              className="h-10 cursor-pointer rounded-xl bg-[#DC2626] px-4 text-xs font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </form>
        )}

        {/* Main saved locations card */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#111827]">Saved locations</h3>
              <p className="text-xs text-[#6B7280]">{locations.length} saved locations</p>
            </div>

            <div className="flex h-10 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 focus-within:border-[#DC2626]">
              <Search className="h-4 w-4 text-[#9CA3AF]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search saved locations"
                className="w-48 bg-transparent text-xs text-[#111827] placeholder-[#9CA3AF] outline-none"
              />
            </div>
          </div>

          {/* Filter buttons: All, Stops, Hubs */}
          <div className="mt-4 flex flex-wrap gap-2">
            {[
              { id: "ALL", label: `All locations (${locations.length})` },
              { id: "Stop", label: `Stops (${stopCount})` },
              { id: "Hub", label: `Hubs (${hubCount})` },
            ].map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id as "ALL" | "Stop" | "Hub")}
                  className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-[#DC2626] font-semibold text-white"
                      : "border border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280] hover:bg-gray-100"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Grid of saved hub and stop cards */}
          {loading ? (
            <p className="py-10 text-center text-sm text-[#6B7280]">
              Loading saved locations...
            </p>
          ) : visibleLocations.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-[#111827]">No saved locations yet</p>
              <p className="mt-1 text-xs text-[#6B7280]">
                Click "+ Add location" above to save your favorite BusBox hubs or roadside bus stops.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              {visibleLocations.map((loc) => {
                const isOpen = openId === loc.id;
                return (
                  <div
                    key={loc.id}
                    className="rounded-xl border border-[#E5E7EB] bg-white p-4 transition hover:border-[#FECACA]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEF2F2] text-[#DC2626]">
                          {loc.type === "Hub" ? (
                            <Warehouse className="h-4.5 w-4.5" />
                          ) : (
                            <MapPin className="h-4.5 w-4.5" />
                          )}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-[#111827]">{loc.name}</p>
                          <p className="text-xs text-[#6B7280]">{loc.subtitle}</p>
                        </div>
                      </div>

                      <span className="rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[11px] font-semibold text-[#6B7280]">
                        {loc.type}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#F3F4F6] pt-3 text-xs">
                      <span className="text-[#6B7280]">{loc.note}</span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleDeleteLocation(loc.id)}
                          title="Delete location"
                          className="cursor-pointer rounded-md p-1 text-[#9CA3AF] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setOpenId(isOpen ? null : loc.id)}
                          className="flex cursor-pointer items-center gap-1 font-semibold text-[#DC2626] hover:underline"
                        >
                          <span>{isOpen ? "Hide details" : "View details"}</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <p className="mt-3 rounded-lg bg-[#F9FAFB] px-3 py-2 text-xs text-[#4B5563]">
                        {loc.details}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Info tip at the bottom */}
        <div className="flex items-center gap-2.5 rounded-xl border border-[#FEE2E2] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#111827]">
          <Info className="h-4 w-4 shrink-0 text-[#DC2626]" />
          <span>Choose a hub for counter service or a stop for a roadside handoff.</span>
        </div>
      </div>
    </CustomerPortalShell>
  );
}
