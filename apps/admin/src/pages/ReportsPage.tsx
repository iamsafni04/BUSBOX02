// Reports & Analytics screen computing live revenue, delivery rate, and corridor stats from Supabase parcels.
import { Download, FileBarChart2, TrendingUp } from "lucide-react";
import { Button, KpiCard } from "@busbox/ui";
import type { AdminHub, AdminParcel } from "../services/adminData";

interface ReportsPageProps {
  hubs: AdminHub[];
  parcels: AdminParcel[];
}

/**
 * Displays live corridor revenue bars, hub throughput metrics, and a working CSV report download button.
 */
export function ReportsPage({ hubs, parcels }: ReportsPageProps) {
  const grossRevenueLkr = parcels.reduce((sum, p) => sum + (p.fareLkr || 0), 0);
  const deliveredCount = parcels.filter((p) => p.status === "DELIVERED").length;
  const deliveryRate = parcels.length > 0 ? `${Math.round((deliveredCount / parcels.length) * 100)}%` : "0%";

  // Aggregate parcels dynamically by corridor routeSummary.
  const corridorMap = new Map<string, { name: string; parcels: number; revenueLkr: number }>();
  for (const parcel of parcels) {
    const key = parcel.routeSummary || "Unassigned Corridor";
    const existing = corridorMap.get(key) ?? { name: key, parcels: 0, revenueLkr: 0 };
    existing.parcels += 1;
    existing.revenueLkr += parcel.fareLkr || 0;
    corridorMap.set(key, existing);
  }
  const corridors = Array.from(corridorMap.values()).sort((a, b) => b.parcels - a.parcels);
  const maxParcels = corridors[0]?.parcels || 1;

  function handleExportCsv() {
    const headers = ["Booking Number,Sender,Receiver,Route,Status,Fare (LKR),COD (LKR)"];
    const rows = parcels.map(
      (p) =>
        `${p.bookingNumber},"${p.senderName}","${p.receiverName}","${p.routeSummary}",${p.status},${p.fareLkr},${p.codAmountLkr}`
    );
    const blob = new Blob([[...headers, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "busbox-admin-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard
          label="Total Gross Revenue"
          value={`LKR ${grossRevenueLkr.toLocaleString()}`}
          helper={`Across ${parcels.length} recorded parcel${parcels.length === 1 ? "" : "s"}`}
          icon={<TrendingUp className="h-5 w-5" />}
        />
        <KpiCard
          label="Delivered Completion Rate"
          value={deliveryRate}
          helper={`${deliveredCount} of ${parcels.length} delivered`}
          icon={<FileBarChart2 className="h-5 w-5" />}
        />
        <KpiCard
          label="Active Regional Hubs"
          value={hubs.length}
          helper="Live hubs from shared database"
          icon={<FileBarChart2 className="h-5 w-5" />}
        />
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#111827]">Corridor Performance &amp; Revenue</h2>
            <p className="text-xs text-[#6B7280]">Live Sri Lankan inter-city parcel routes computed from Supabase bookings</p>
          </div>
          <Button variant="primary" icon={<Download className="h-4 w-4" />} onClick={handleExportCsv}>
            Export CSV Report
          </Button>
        </div>

        <div className="mt-6 space-y-4">
          {corridors.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8FAFC] p-6 text-center text-xs text-[#6B7280]">
              No parcel bookings recorded yet. Create a booking in the Customer Portal to populate live corridor analytics.
            </div>
          ) : (
            corridors.map((c) => (
              <div key={c.name} className="space-y-1.5">
                <div className="flex flex-wrap justify-between text-xs font-semibold">
                  <span className="text-[#111827]">{c.name}</span>
                  <span className="text-[#4B5563]">
                    {c.parcels} parcel{c.parcels === 1 ? "" : "s"} ·{" "}
                    <strong className="text-[#DC2626]">LKR {c.revenueLkr.toLocaleString()}</strong>
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-[#DC2626]"
                    style={{ width: `${Math.max(8, Math.round((c.parcels / maxParcels) * 100))}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
