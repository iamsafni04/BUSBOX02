// Customer Profile: displays signed-in account info, contact details, and live loyalty points.
import { useEffect, useState } from "react";
import { Minus, Plus, Star, TrendingUp } from "lucide-react";
import { CustomerPortalShell } from "../components/CustomerPortalShell";
import { useAuth } from "../context/AuthContext";
import { getLoyaltySummary, type LoyaltySummary } from "../services/portalService";
import pointsImg from "../assets/portal/illustration-points.svg";

type Props = {
  onCustomerCareClick?: () => void;
};

// Shows account details on the left and loyalty points on the right.
export function CustomerProfilePage({ onCustomerCareClick }: Props) {
  const { customer } = useAuth();
  const [loyalty, setLoyalty] = useState<LoyaltySummary>({
    availablePoints: 0,
    pointsEarned: 0,
    pointsUsed: 0,
    activity: [],
  });
  const [loading, setLoading] = useState(true);

  // Fetch loyalty points totals and activity rows on load.
  useEffect(() => {
    if (!customer) return;
    let active = true;
    setLoading(true);
    getLoyaltySummary(customer.id)
      .then((summary) => {
        if (active) setLoyalty(summary);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [customer]);

  return (
    <CustomerPortalShell
      title="Profile"
      onCustomerCareClick={onCustomerCareClick}
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Left side: account and contact cards */}
        <div className="space-y-5">
          {/* Customer summary card */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <div className="flex items-center gap-3.5 border-b border-[#F3F4F6] pb-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#DC2626] text-base font-bold text-white">
                {customer?.initials ?? "CU"}
              </div>
              <div>
                <h2 className="text-base font-bold text-[#111827]">
                  {customer?.fullName ?? "Customer"}
                </h2>
                <p className="text-xs text-[#6B7280]">
                  {customer?.roleLabel ?? "Customer"}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3.5 text-sm">
              <div>
                <p className="text-xs text-[#6B7280]">Company</p>
                <p className="mt-0.5 font-semibold text-[#111827]">
                  {customer?.companyName ?? "Not provided"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Nearest hub</p>
                <p className="mt-0.5 font-semibold text-[#111827]">
                  {customer?.nearestHub ?? "Not set"}
                </p>
              </div>
            </div>
          </div>

          {/* Contact details card */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h3 className="text-base font-bold text-[#111827]">Contact information</h3>

            <div className="mt-4 space-y-4 text-sm">
              <div>
                <p className="text-xs text-[#6B7280]">Email</p>
                <p className="mt-0.5 font-semibold text-[#111827]">
                  {customer?.email ?? "Not provided"}
                </p>
              </div>
              <div className="border-b border-[#F3F4F6] pb-4">
                <p className="text-xs text-[#6B7280]">Phone number</p>
                <p className="mt-0.5 font-semibold text-[#111827]">
                  {customer?.phone ?? "Not provided"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Address</p>
                <p className="mt-0.5 font-semibold text-[#111827]">
                  {customer?.address ?? "Not provided"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right side: loyalty points cards and history table */}
        <div className="space-y-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-[#111827]">Points overview</h2>
            <img src={pointsImg} alt="" className="h-9 w-11 object-contain" />
          </div>

          {/* 3 loyalty points cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#DC2626]">
                  Available points
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#DC2626]">
                  <Star className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-extrabold text-[#B91C1C]">
                {loading ? "–" : loyalty.availablePoints.toLocaleString()}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#6B7280]">Points earned</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <TrendingUp className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-extrabold text-[#111827]">
                {loading ? "–" : loyalty.pointsEarned.toLocaleString()}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#6B7280]">Points used</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3F4F6] text-[#6B7280]">
                  <Minus className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-extrabold text-[#111827]">
                {loading ? "–" : loyalty.pointsUsed.toLocaleString()}
              </p>
            </div>
          </div>

          {/* Points activity table */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
            <h3 className="text-base font-bold text-[#111827]">Points activity</h3>

            {loading ? (
              <p className="py-8 text-center text-sm text-[#6B7280]">
                Loading points activity...
              </p>
            ) : loyalty.activity.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#6B7280]">
                No points activity yet. Create a parcel booking to earn loyalty points!
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[#F3F4F6] text-xs">
                <div className="grid grid-cols-3 pb-2.5 font-semibold text-[#6B7280]">
                  <span>Activity</span>
                  <span>Date</span>
                  <span className="text-right">Points</span>
                </div>

                {loyalty.activity.map((row) => (
                  <div
                    key={row.id}
                    className="grid grid-cols-3 items-center py-3.5 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                          row.type === "earned"
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-[#F3F4F6] text-[#6B7280]"
                        }`}
                      >
                        {row.type === "earned" ? (
                          <Plus className="h-3.5 w-3.5" />
                        ) : (
                          <Minus className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <span className="font-semibold text-[#111827]">{row.label}</span>
                    </div>

                    <span className="text-xs text-[#6B7280]">{row.date}</span>
                    <span className="text-right font-bold text-[#111827]">
                      {row.type === "earned" ? `+${row.points}` : `-${row.points}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </CustomerPortalShell>
  );
}
