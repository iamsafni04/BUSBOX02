// Reports & Analytics screen matching Figma 13 — Admin Reports & Analytics with CSV export.
import { Download, FileBarChart2, TrendingUp } from "lucide-react";
import { Button, KpiCard } from "@busbox/ui";
import type { AdminHub, AdminParcel } from "../services/adminData";

interface ReportsPageProps {
  hubs: AdminHub[];
  parcels: AdminParcel[];
}

const CORRIDOR_METRICS = [
  { name: "Colombo ↔ Batticaloa (RT-48)", parcels: 468, revenueLkr: 642000, pct: 92 },
  { name: "Batticaloa ↔ Jaffna (RT-87)", parcels: 356, revenueLkr: 518000, pct: 76 },
  { name: "Moratuwa ↔ Colombo (RT-01)", parcels: 312, revenueLkr: 284000, pct: 64 },
  { name: "Colombo ↔ Galle (RT-02)", parcels: 244, revenueLkr: 249000, pct: 52 },
];

/**
 * Displays corridor revenue bars, hub throughput metrics, and a working CSV report download button.
 */
export function ReportsPage({ hubs, parcels }: ReportsPageProps) {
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
        <KpiCard label="Monthly Gross Revenue" value="LKR 1,693,000" helper="+14.2% vs last month" icon={<TrendingUp className="h-5 w-5" />} />
        <KpiCard label="On-Time Delivery Rate" value="98.4%" helper="Verified via OTP & QR scans" icon={<FileBarChart2 className="h-5 w-5" />} />
        <KpiCard label="Active Regional Hubs" value={hubs.length} helper="Zero overdue settlement batches" icon={<FileBarChart2 className="h-5 w-5" />} />
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#111827]">Corridor Performance &amp; Revenue</h2>
            <p className="text-xs text-[#6B7280]">Top Sri Lankan inter-city parcel routes by volume and earnings</p>
          </div>
          <Button variant="primary" icon={<Download className="h-4 w-4" />} onClick={handleExportCsv}>
            Export CSV Report
          </Button>
        </div>

        <div className="mt-6 space-y-4">
          {CORRIDOR_METRICS.map((c) => (
            <div key={c.name} className="space-y-1.5">
              <div className="flex flex-wrap justify-between text-xs font-semibold">
                <span className="text-[#111827]">{c.name}</span>
                <span className="text-[#4B5563]">
                  {c.parcels} parcels · <strong className="text-[#DC2626]">LKR {c.revenueLkr.toLocaleString()}</strong>
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                <div className="h-full rounded-full bg-[#DC2626]" style={{ width: `${c.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
