// Shared Admin Portal modals for adding Hubs, Routes, Buses, Roles, Notifications, and Customer Care.
import { useState, type FormEvent } from "react";
import { Headphones, Phone, X } from "lucide-react";
import { Button } from "@busbox/ui";
import type { AdminNotification, AdminUserRole } from "../services/adminData";

/** Reusable clean white modal shell matching the BusBox Light Red & White theme. */
function ModalBackdrop({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4">
          <div>
            <h3 className="text-lg font-extrabold text-[#111827]">{title}</h3>
            {subtitle ? <p className="mt-0.5 text-xs text-[#6B7280]">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#111827] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

/** Modal form allowing the Admin to register a new Sri Lankan regional transfer hub. */
export function AddHubModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (hub: {
    code: string;
    name: string;
    city: string;
    province: string;
    managerName: string;
    phone: string;
    dailyCapacity: number;
  }) => void;
}) {
  const [code, setCode] = useState("ANU-01");
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [province, setProvince] = useState("North Central");
  const [managerName, setManagerName] = useState("");
  const [phone, setPhone] = useState("+94 25 222 1044");
  const [dailyCapacity, setDailyCapacity] = useState(90);

  function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !city.trim()) return;
    onSubmit({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      city: city.trim(),
      province: province.trim(),
      managerName: managerName.trim() || "Assigned Hub Lead",
      phone: phone.trim(),
      dailyCapacity: Number(dailyCapacity) || 80,
    });
    onClose();
  }

  return (
    <ModalBackdrop title="Add Regional Transfer Hub" subtitle="Create a new BusBox parcel transfer station" onClose={onClose}>
      <form onSubmit={handleSave} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#374151]">Hub Code</label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151]">City</label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Anuradhapura"
              required
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold text-[#374151]">Hub Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Anuradhapura Central Hub"
            required
            className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#374151]">Province</label>
            <input
              value={province}
              onChange={(e) => setProvince(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151]">Daily Parcel Capacity</label>
            <input
              type="number"
              min={20}
              value={dailyCapacity}
              onChange={(e) => setDailyCapacity(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#374151]">Hub Manager</label>
            <input
              value={managerName}
              onChange={(e) => setManagerName(e.target.value)}
              placeholder="e.g. Nuwan Bandara"
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151]">Contact Number</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">Save Hub</Button>
        </div>
      </form>
    </ModalBackdrop>
  );
}

/** Modal form allowing the Admin to add a new inter-city bus route with stops. */
export function AddRouteModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (route: {
    routeCode: string;
    origin: string;
    destination: string;
    stops: string[];
    distanceKm: number;
  }) => void;
}) {
  const [routeCode, setRouteCode] = useState("RT-99");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [stopsText, setStopsText] = useState("Colombo, Kurunegala, Anuradhapura");
  const [distanceKm, setDistanceKm] = useState(205);

  function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!origin.trim() || !destination.trim()) return;
    const stops = stopsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    onSubmit({
      routeCode: routeCode.trim().toUpperCase(),
      origin: origin.trim(),
      destination: destination.trim(),
      stops: stops.length ? stops : [origin.trim(), destination.trim()],
      distanceKm: Number(distanceKm) || 100,
    });
    onClose();
  }

  return (
    <ModalBackdrop title="Add Inter-City Bus Route" subtitle="Register a scheduled corridor and transfer stops" onClose={onClose}>
      <form onSubmit={handleSave} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#374151]">Route Code</label>
            <input
              value={routeCode}
              onChange={(e) => setRouteCode(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151]">Distance (km)</label>
            <input
              type="number"
              min={5}
              value={distanceKm}
              onChange={(e) => setDistanceKm(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#374151]">Origin Hub / City</label>
            <input
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="e.g. Colombo"
              required
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151]">Destination Hub / City</label>
            <input
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="e.g. Badulla"
              required
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold text-[#374151]">Stops (comma-separated)</label>
          <input
            value={stopsText}
            onChange={(e) => setStopsText(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">Add Route</Button>
        </div>
      </form>
    </ModalBackdrop>
  );
}

/** Modal form allowing the Admin to register a new partner bus directly from the Admin Portal. */
export function AddBusModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (bus: {
    plateNumber: string;
    operatorName: string;
    routeName: string;
    conductorName: string;
    capacityKg: number;
  }) => void;
}) {
  const [plateNumber, setPlateNumber] = useState("WP-NB-6612");
  const [operatorName, setOperatorName] = useState("Lanka Intercity Coaches");
  const [routeName, setRouteName] = useState("Colombo → Kandy");
  const [conductorName, setConductorName] = useState("");
  const [capacityKg, setCapacityKg] = useState(400);

  function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!plateNumber.trim()) return;
    onSubmit({
      plateNumber: plateNumber.trim().toUpperCase(),
      operatorName: operatorName.trim(),
      routeName: routeName.trim(),
      conductorName: conductorName.trim() || "Assigned Conductor",
      capacityKg: Number(capacityKg) || 350,
    });
    onClose();
  }

  return (
    <ModalBackdrop title="Add Partner Bus" subtitle="Register a scheduled route bus onto the BusBox network" onClose={onClose}>
      <form onSubmit={handleSave} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#374151]">Bus Plate Number</label>
            <input
              value={plateNumber}
              onChange={(e) => setPlateNumber(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151]">Parcel Capacity (kg)</label>
            <input
              type="number"
              min={50}
              value={capacityKg}
              onChange={(e) => setCapacityKg(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold text-[#374151]">Bus Operator / Company</label>
          <input
            value={operatorName}
            onChange={(e) => setOperatorName(e.target.value)}
            required
            className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#374151]">Assigned Route</label>
            <input
              value={routeName}
              onChange={(e) => setRouteName(e.target.value)}
              required
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151]">Conductor Name</label>
            <input
              value={conductorName}
              onChange={(e) => setConductorName(e.target.value)}
              placeholder="e.g. Ruwan Bandara"
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">Register Bus</Button>
        </div>
      </form>
    </ModalBackdrop>
  );
}

/** Modal form allowing the Admin to create Bus Management, Hub Operator, or Support staff accounts. */
export function CreateRoleUserModal({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: (user: {
    name: string;
    email: string;
    role: AdminUserRole["role"];
    assignedScope: string;
  }) => void;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AdminUserRole["role"]>("Bus Manager");
  const [assignedScope, setAssignedScope] = useState("Western & Central Fleet");

  function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    onSubmit({
      name: name.trim(),
      email: email.trim(),
      role,
      assignedScope: assignedScope.trim() || "Assigned Operations",
    });
    onClose();
  }

  return (
    <ModalBackdrop title="Create User & Portal Role" subtitle="Provision access for Bus Management, Hub, or Support staff" onClose={onClose}>
      <form onSubmit={handleSave} className="space-y-3.5">
        <div>
          <label className="text-xs font-semibold text-[#374151]">Full Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Mohamed Rizwan"
            required
            className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-[#374151]">Work Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="staff@busbox.lk"
            required
            className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#374151]">Portal Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AdminUserRole["role"])}
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            >
              <option value="Bus Manager">Bus Manager</option>
              <option value="Hub Operator">Hub Operator</option>
              <option value="Support Agent">Support Agent</option>
              <option value="Super Admin">Super Admin</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151]">Assigned Hub / Fleet Scope</label>
            <input
              value={assignedScope}
              onChange={(e) => setAssignedScope(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">Create Account</Button>
        </div>
      </form>
    </ModalBackdrop>
  );
}

/** Slide-in notification overlay triggered from the unified topbar Bell button. */
export function NotificationsModal({
  notifications,
  onMarkAllRead,
  onClose,
}: {
  notifications: AdminNotification[];
  onMarkAllRead: () => void;
  onClose: () => void;
}) {
  return (
    <ModalBackdrop title="Notifications" subtitle="Live operational alerts across all 5 BusBox portals" onClose={onClose}>
      <div className="space-y-2.5">
        {notifications.map((n) => (
          <div
            key={n.id}
            className={`rounded-xl border p-3.5 ${
              n.unread ? "border-red-200 bg-[#FEF2F2]/60" : "border-[#E5E7EB] bg-[#F8FAFC]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[#111827]">{n.title}</span>
              <span className="text-[11px] font-medium text-[#6B7280]">{n.timeAgo}</span>
            </div>
            <p className="mt-1 text-xs text-[#4B5563]">{n.detail}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onMarkAllRead}>Mark All Read</Button>
        <Button type="button" variant="primary" onClick={onClose}>Done</Button>
      </div>
    </ModalBackdrop>
  );
}

/** Customer Care support modal triggered from the floating bottom-right pill on every page. */
export function CustomerCareModal({ onClose }: { onClose: () => void }) {
  return (
    <ModalBackdrop title="BusBox 24/7 Customer Care" subtitle="Direct hotline for road emergencies, hubs, and B2B senders" onClose={onClose}>
      <div className="space-y-3 text-sm">
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-[#FEF2F2] p-4">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#DC2626] text-white">
            <Headphones className="h-5 w-5" />
          </span>
          <div>
            <div className="font-bold text-[#111827]">Emergency Accident & Dispatch Desk</div>
            <div className="text-xs text-[#6B7280]">Response time under 2 minutes across Sri Lanka</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3">
            <div className="font-semibold text-[#6B7280]">Hotline</div>
            <div className="mt-1 flex items-center gap-1.5 font-bold text-[#111827]">
              <Phone className="h-3.5 w-3.5 text-[#DC2626]" />
              +94 11 700 2879
            </div>
          </div>
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3">
            <div className="font-semibold text-[#6B7280]">Support Email</div>
            <div className="mt-1 font-bold text-[#111827]">care@busbox.lk</div>
          </div>
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <Button type="button" variant="primary" onClick={onClose}>Close</Button>
      </div>
    </ModalBackdrop>
  );
}
