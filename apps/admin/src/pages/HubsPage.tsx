// Regional Transfer Hubs Management page displaying live hubs, assigned Hub Operator logins, and Add Hub controls.
import { useState } from "react";
import { Building2, Mail, Package, Phone, Plus, Search, User, UserPlus } from "lucide-react";
import { Button, KpiCard, StatusBadge } from "@busbox/ui";
import { SRI_LANKA_PROVINCES } from "../data/sriLankaLocations";
import type { AdminHub } from "../services/adminData";

interface HubsPageProps {
  hubs: AdminHub[];
  onOpenAddHub: () => void;
  onOpenAddHubOperator: () => void;
}

/**
 * Displays all Sri Lankan BusBox regional hubs, operator logins, capacity usage, and Add Hub / Add Operator actions.
 */
export function HubsPage({ hubs, onOpenAddHub, onOpenAddHubOperator }: HubsPageProps) {
  const [search, setSearch] = useState("");
  const [provinceFilter, setProvinceFilter] = useState("");

  const filtered = hubs.filter((h) => {
    const matchesSearch =
      h.name.toLowerCase().includes(search.toLowerCase()) ||
      h.code.toLowerCase().includes(search.toLowerCase()) ||
      h.city.toLowerCase().includes(search.toLowerCase());
    const matchesProvince =
      !provinceFilter ||
      h.province.toLowerCase() === provinceFilter.toLowerCase() ||
      provinceFilter.toLowerCase().includes(h.province.toLowerCase());
    return matchesSearch && matchesProvince;
  });

  const totalParcels = hubs.reduce((acc, h) => acc + h.activeParcels, 0);
  const totalCapacity = hubs.reduce((acc, h) => acc + h.dailyCapacity, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard label="Regional Hubs" value={hubs.length} helper="Nationwide transfer network" icon={<Building2 className="h-5 w-5" />} />
        <KpiCard label="Parcels at Hubs" value={totalParcels} helper="Awaiting QR / bus dispatch" icon={<Package className="h-5 w-5" />} />
        <KpiCard label="Daily Network Capacity" value={`${totalCapacity} boxes`} helper="Combined hub throughput" icon={<Building2 className="h-5 w-5" />} />
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full max-w-xs sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search hub name, code or city..."
                className="w-full rounded-xl border border-[#E5E7EB] py-2 pr-3 pl-9 text-sm outline-none focus:border-[#DC2626]"
              />
            </div>
            <select
              value={provinceFilter}
              onChange={(e) => setProvinceFilter(e.target.value)}
              aria-label="Filter hubs by province"
              className="rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#DC2626]"
            >
              <option value="">All Provinces</option>
              {SRI_LANKA_PROVINCES.map((prov) => (
                <option key={prov} value={prov}>
                  {prov}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={<UserPlus className="h-4 w-4" />} onClick={onOpenAddHubOperator}>
              Add Hub Operator Login
            </Button>
            <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={onOpenAddHub}>
              Add Hub &amp; Operator Login
            </Button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8FAFC] p-8 text-center text-xs text-[#6B7280]">
            No regional hubs match your search.
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((hub) => {
              const pct = hub.dailyCapacity > 0 ? Math.min(100, Math.round((hub.activeParcels / hub.dailyCapacity) * 100)) : 0;
              return (
                <div
                  key={hub.id}
                  className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-4 transition-colors hover:border-red-200"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-extrabold text-[#DC2626]">{hub.code}</span>
                      <h3 className="text-sm font-bold text-[#111827]">{hub.name}</h3>
                      <p className="text-xs text-[#6B7280]">
                        {hub.city} · {hub.province.toLowerCase().includes("province") ? hub.province : `${hub.province} Province`}
                      </p>
                    </div>
                    <StatusBadge label={hub.status} tone={hub.status === "Active" ? "green" : "amber"} />
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-[#4B5563]">
                    <div className="flex items-center gap-2">
                      <User className="h-3.5 w-3.5 text-[#6B7280]" />
                      <span>Manager: <strong>{hub.managerName}</strong></span>
                    </div>
                    {hub.managerEmail ? (
                      <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 text-[#6B7280]" />
                        <span className="truncate font-medium text-[#111827]">{hub.managerEmail}</span>
                      </div>
                    ) : null}
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-[#6B7280]" />
                      <span>{hub.phone}</span>
                    </div>
                  </div>

                  {/* Hub Load Progress Bar */}
                  <div className="mt-4">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-[#6B7280]">Current Hub Load</span>
                      <span className="text-[#111827]">{hub.activeParcels} / {hub.dailyCapacity}</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-gray-200">
                      <div className="h-full rounded-full bg-[#DC2626]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
