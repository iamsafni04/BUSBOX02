// Displays the signed-in operator's profile and assigned hub.
import { Building2, IdCard, Mail, MapPin, Phone, ShieldCheck, User } from "lucide-react";
import type { HubUser } from "../services/hubApi";

// Shows the signed-in operator's profile information and assigned hub.
export function ProfilePage({ user }: { user?: HubUser | null }) {
  const displayName = user?.name ?? "Hub Operator";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "HO";
  const hubLabel = user ? `${user.hubName} (${user.hubCode})` : "—";

  return (
    <div className="max-w-2xl rounded-2xl border border-[#E5E7EB] bg-white p-6">
      <div className="flex items-center gap-4 border-b border-[#F3F4F6] pb-5">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#DC2626] text-lg font-extrabold text-white">
          {initials}
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#111827]">{displayName}</h2>
          <p className="text-xs font-medium text-[#6B7280]">Hub Operator · {hubLabel}</p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-[#F9FAFB] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
            <User className="h-3.5 w-3.5" />
            <span>FULL NAME</span>
          </div>
          <p className="mt-1 text-sm font-bold text-[#111827]">{displayName}</p>
        </div>

        <div className="rounded-xl bg-[#F9FAFB] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
            <Mail className="h-3.5 w-3.5" />
            <span>EMAIL</span>
          </div>
          <p className="mt-1 text-sm font-bold text-[#111827]">{user?.email ?? "—"}</p>
        </div>

        <div className="rounded-xl bg-[#F9FAFB] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
            <Phone className="h-3.5 w-3.5" />
            <span>CONTACT</span>
          </div>
          <p className="mt-1 text-sm font-bold text-[#111827]">{user?.phone ?? "—"}</p>
        </div>

        <div className="rounded-xl bg-[#F9FAFB] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
            <Building2 className="h-3.5 w-3.5" />
            <span>ASSIGNED HUB</span>
          </div>
          <p className="mt-1 text-sm font-bold text-[#111827]">{hubLabel}</p>
        </div>

        <div className="rounded-xl bg-[#F9FAFB] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
            <IdCard className="h-3.5 w-3.5" />
            <span>NIC NUMBER</span>
          </div>
          <p className="mt-1 text-sm font-bold text-[#111827]">{user?.nicNumber ?? "—"}</p>
        </div>

        <div className="rounded-xl bg-[#F9FAFB] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>VERIFICATION STATUS</span>
          </div>
          <p className="mt-1 text-sm font-bold text-[#111827]">{user?.verificationStatus ?? "VERIFIED"}</p>
        </div>

        <div className="rounded-xl bg-[#F9FAFB] p-4 sm:col-span-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
            <MapPin className="h-3.5 w-3.5" />
            <span>ADDRESS</span>
          </div>
          <p className="mt-1 text-sm font-bold text-[#111827]">{user?.address ?? "—"}</p>
        </div>
      </div>
    </div>
  );
}
