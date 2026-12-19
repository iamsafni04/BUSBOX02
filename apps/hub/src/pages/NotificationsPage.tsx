import { Bell } from "lucide-react";

export function NotificationsPage() {
  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6">
      <div className="flex items-center gap-2">
        <Bell className="h-5 w-5 text-[#DC2626]" />
        <h2 className="text-lg font-bold text-[#111827]">Notifications Centre</h2>
      </div>
      <div className="mt-4 divide-y divide-[#F3F4F6] text-sm">
        <div className="py-3">
          <p className="font-semibold text-[#111827]">Conductor confirmed BBX-90399 on WP-7731</p>
          <p className="text-xs text-[#6B7280]">15 Dec 2026, 14:15</p>
        </div>
        <div className="py-3">
          <p className="font-semibold text-[#111827]">Incoming bus SP-8820 approaching Colombo Central Hub</p>
          <p className="text-xs text-[#6B7280]">Today, 10:15</p>
        </div>
      </div>
    </div>
  );
}
