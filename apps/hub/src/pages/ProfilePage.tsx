import { Building2, Mail, Phone, User } from "lucide-react";

export function ProfilePage() {
  return (
    <div className="max-w-2xl rounded-2xl border border-[#E5E7EB] bg-white p-6">
      <div className="flex items-center gap-4 border-b border-[#F3F4F6] pb-5">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#DC2626] text-lg font-extrabold text-white">
          AM
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#111827]">Amna</h2>
          <p className="text-xs font-medium text-[#6B7280]">Hub Operator · Colombo Central Hub (CMB-01)</p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-[#F9FAFB] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
            <User className="h-3.5 w-3.5" />
            <span>FULL NAME</span>
          </div>
          <p className="mt-1 text-sm font-bold text-[#111827]">Fathima Amna</p>
        </div>

        <div className="rounded-xl bg-[#F9FAFB] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
            <Mail className="h-3.5 w-3.5" />
            <span>EMAIL</span>
          </div>
          <p className="mt-1 text-sm font-bold text-[#111827]">amna@busbox.lk</p>
        </div>

        <div className="rounded-xl bg-[#F9FAFB] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
            <Phone className="h-3.5 w-3.5" />
            <span>CONTACT</span>
          </div>
          <p className="mt-1 text-sm font-bold text-[#111827]">077 456 7890</p>
        </div>

        <div className="rounded-xl bg-[#F9FAFB] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#6B7280]">
            <Building2 className="h-3.5 w-3.5" />
            <span>ASSIGNED HUB</span>
          </div>
          <p className="mt-1 text-sm font-bold text-[#111827]">Colombo Central Hub (CMB-01)</p>
        </div>
      </div>
    </div>
  );
}
