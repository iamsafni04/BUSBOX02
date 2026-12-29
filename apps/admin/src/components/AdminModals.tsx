// Shared Admin Portal modals for adding Hubs (+ Operator login), Routes, Buses, Staff Roles (Hub/Bus/Conductor), Notifications, and Customer Care.
import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Headphones, Phone, Plus, X } from "lucide-react";
import { Button } from "@busbox/ui";
import type { AdminBusOperator, AdminHub, AdminNotification, AdminUserRole } from "../services/adminData";
import { SriLankaCascadeDropdowns, SriLankaPlaceDropdown } from "./SriLankaLocationPicker";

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
            className="cursor-pointer rounded-lg p-1.5 text-[#6B7280] hover:bg-gray-100 hover:text-[#111827]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

/** Modal form allowing the Admin to register a new regional hub AND create its Hub Operator email & password login. */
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
    managerEmail: string;
    managerPassword: string;
    managerNic: string;
    employeeCode?: string;
  }) => Promise<void>;
}) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [province, setProvince] = useState("");
  const [district, setDistrict] = useState("");
  const [city, setCity] = useState("");
  const [dailyCapacity, setDailyCapacity] = useState(100);
  const [managerName, setManagerName] = useState("");
  const [managerEmail, setManagerEmail] = useState("");
  const [managerPassword, setManagerPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [managerNic, setManagerNic] = useState("");
  const [phone, setPhone] = useState("");
  const [employeeCode, setEmployeeCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!code.trim() || !name.trim() || !province.trim() || !city.trim() || !managerEmail.trim() || managerPassword.length < 8) {
      setError("Complete all hub fields (Province, District, City/Place), login email, and an initial password of at least 8 characters.");
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        city: city.trim(),
        province: province.trim(),
        managerName: managerName.trim(),
        phone: phone.trim(),
        dailyCapacity: Number(dailyCapacity) || 100,
        managerEmail: managerEmail.trim().toLowerCase(),
        managerPassword,
        managerNic: managerNic.trim(),
        employeeCode: employeeCode.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create hub and operator login.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalBackdrop
      title="Add Regional Hub & Operator Login"
      subtitle="Creates the Hub in Supabase and provisions the Hub Operator email & password for hub.busbox.lk"
      onClose={onClose}
    >
      <form onSubmit={handleSave} className="max-h-[72vh] space-y-3.5 overflow-y-auto pr-1">
        {/* Sri Lanka Province -> District -> City/Place cascading dropdowns from LK.txt */}
        <SriLankaCascadeDropdowns
          province={province}
          district={district}
          place={city}
          placeLabel="City / Place"
          onChange={(next) => {
            setProvince(next.province);
            setDistrict(next.district);
            setCity(next.place);
          }}
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#374151]">Hub Code</label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. ANU-01"
              required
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
        <div>
          <label className="text-xs font-semibold text-[#374151]">Hub Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={city ? `e.g. ${city} Central Hub` : "e.g. Anuradhapura Central Hub"}
            required
            className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
          />
        </div>

        {/* Hub Operator Account Provisioning */}
        <div className="space-y-3 rounded-xl border border-red-100 bg-[#FEF2F2]/60 p-3.5">
          <div className="text-xs font-extrabold uppercase tracking-wide text-[#DC2626]">
            Hub Operator Login Account (hub.busbox.lk)
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#374151]">Hub Manager Full Name</label>
              <input
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                placeholder="e.g. Nuwan Bandara"
                required
                className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#374151]">OTP Mobile Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+94 77 123 4567"
                required
                className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#374151]">Login Email</label>
              <input
                type="email"
                value={managerEmail}
                onChange={(e) => setManagerEmail(e.target.value)}
                placeholder="hub.anuradhapura@busbox.lk"
                required
                className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#374151]">Initial Password</label>
              <div className="relative mt-1">
                <input
                  type={showPassword ? "text" : "password"}
                  value={managerPassword}
                  onChange={(e) => setManagerPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  required
                  minLength={8}
                  className="w-full rounded-xl border border-[#E5E7EB] bg-white py-2 pr-9 pl-3 text-sm outline-none focus:border-[#DC2626]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[#6B7280] hover:text-[#111827]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#374151]">Sri Lankan NIC Number</label>
              <input
                value={managerNic}
                onChange={(e) => setManagerNic(e.target.value)}
                placeholder="199812345678 / 981234567V"
                required
                className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#374151]">Staff ID / Clearance Ref</label>
              <input
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                placeholder="Optional e.g. EMP-ANU-01"
                className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
              />
            </div>
          </div>
        </div>

        {error ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]">
            {error}
          </p>
        ) : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? "Creating..." : "Create Hub & Login"}
          </Button>
        </div>
      </form>
    </ModalBackdrop>
  );
}

/** Modal form allowing the Admin to add a new inter-city bus route with ordered stops. */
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
  }) => Promise<void>;
}) {
  const [routeCode, setRouteCode] = useState("");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [stopDraft, setStopDraft] = useState("");
  const [intermediateStops, setIntermediateStops] = useState<string[]>([]);
  const [distanceKm, setDistanceKm] = useState(100);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  function addStop() {
    const clean = stopDraft.trim();
    if (!clean || intermediateStops.includes(clean)) return;
    setIntermediateStops((prev) => [...prev, clean]);
    setStopDraft("");
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!origin.trim() || !destination.trim()) {
      setError("Select both Origin and Destination places from the Sri Lanka dropdowns.");
      return;
    }
    const orderedStops = [origin.trim(), ...intermediateStops.filter((s) => s !== origin.trim() && s !== destination.trim()), destination.trim()];
    setSubmitting(true);
    try {
      await onSubmit({
        routeCode: routeCode.trim().toUpperCase() || "RT-NEW",
        origin: origin.trim(),
        destination: destination.trim(),
        stops: orderedStops,
        distanceKm: Number(distanceKm) || 100,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create route.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalBackdrop title="Add Inter-City Bus Route" subtitle="Register a scheduled corridor and transfer stops from LK.txt" onClose={onClose}>
      <form onSubmit={handleSave} className="max-h-[72vh] space-y-3.5 overflow-y-auto pr-1">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#374151]">Route Code</label>
            <input
              value={routeCode}
              onChange={(e) => setRouteCode(e.target.value)}
              placeholder="e.g. RT-48"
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SriLankaPlaceDropdown
            label="Origin City / Place"
            value={origin}
            onChange={setOrigin}
            required
            placeholder="Select origin place..."
          />
          <SriLankaPlaceDropdown
            label="Destination City / Place"
            value={destination}
            onChange={setDestination}
            required
            placeholder="Select destination place..."
          />
        </div>
        <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] p-3">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <SriLankaPlaceDropdown
                label="Intermediate Stops (Optional)"
                value={stopDraft}
                onChange={setStopDraft}
                placeholder="Pick a stop to add..."
              />
            </div>
            <Button type="button" variant="secondary" icon={<Plus className="h-4 w-4" />} onClick={addStop}>
              Add Stop
            </Button>
          </div>
          {intermediateStops.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {intermediateStops.map((stop) => (
                <span
                  key={stop}
                  className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-[#FEF2F2] px-2.5 py-1 text-xs font-semibold text-[#DC2626]"
                >
                  {stop}
                  <button
                    type="button"
                    onClick={() => setIntermediateStops((prev) => prev.filter((item) => item !== stop))}
                    className="cursor-pointer rounded-full hover:text-[#991B1B]"
                    aria-label={`Remove ${stop}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}
        </div>
        {error ? <p role="alert" className="text-xs font-semibold text-[#B91C1C]">{error}</p> : null}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? "Saving..." : "Add Route"}
          </Button>
        </div>
      </form>
    </ModalBackdrop>
  );
}

/** Modal form allowing the Admin to register a new partner bus directly into Supabase. */
export function AddBusModal({
  operators,
  onClose,
  onSubmit,
}: {
  operators: AdminBusOperator[];
  onClose: () => void;
  onSubmit: (bus: {
    plateNumber: string;
    operatorId?: string;
    parcelCapacity: number;
  }) => Promise<void>;
}) {
  const [plateNumber, setPlateNumber] = useState("");
  const [operatorId, setOperatorId] = useState(operators[0]?.profileId ?? "");
  const [parcelCapacity, setParcelCapacity] = useState(40);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!plateNumber.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit({
        plateNumber: plateNumber.trim().toUpperCase(),
        operatorId: operatorId || undefined,
        parcelCapacity: Number(parcelCapacity) || 40,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not register bus.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalBackdrop title="Add Partner Bus" subtitle="Register a route bus in public.buses" onClose={onClose}>
      <form onSubmit={handleSave} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#374151]">Bus Plate Number</label>
            <input
              value={plateNumber}
              onChange={(e) => setPlateNumber(e.target.value)}
              placeholder="e.g. WP-ND-4521"
              required
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151]">Parcel Capacity (boxes)</label>
            <input
              type="number"
              min={5}
              value={parcelCapacity}
              onChange={(e) => setParcelCapacity(Number(e.target.value))}
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
        </div>
        <div>
          <label className="text-xs font-semibold text-[#374151]">Bus Management Operator</label>
          <select
            value={operatorId}
            onChange={(e) => setOperatorId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
          >
            <option value="">Admin Managed Fleet</option>
            {operators.map((op) => (
              <option key={op.profileId} value={op.profileId}>
                {op.companyName} ({op.email})
              </option>
            ))}
          </select>
        </div>
        {error ? <p role="alert" className="text-xs font-semibold text-[#B91C1C]">{error}</p> : null}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? "Registering..." : "Register Bus"}
          </Button>
        </div>
      </form>
    </ModalBackdrop>
  );
}

/** Modal form allowing the Admin to provision Hub Operators, Conductors, and Bus Management with email, password & gov details. */
export function CreateRoleUserModal({
  hubs,
  initialRole = "Hub Operator",
  onClose,
  onSubmit,
}: {
  hubs: AdminHub[];
  initialRole?: AdminUserRole["role"];
  onClose: () => void;
  onSubmit: (user: {
    name: string;
    email: string;
    password: string;
    phone: string;
    nicNumber: string;
    address: string;
    role: AdminUserRole["role"];
    hubId?: string;
    employeeCode?: string;
    ntcLicenseNo?: string;
    licenseExpiryDate?: string;
    companyName?: string;
    brNumber?: string;
    ntcPermitNo?: string;
    emergencyPhone?: string;
  }) => Promise<void>;
}) {
  const [role, setRole] = useState<AdminUserRole["role"]>(initialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState("");
  const [nicNumber, setNicNumber] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [addrProvince, setAddrProvince] = useState("");
  const [addrDistrict, setAddrDistrict] = useState("");
  const [addrPlace, setAddrPlace] = useState("");
  const [selectedHubId, setSelectedHubId] = useState(hubs[0]?.id ?? "");
  const [employeeCode, setEmployeeCode] = useState("");
  const [ntcLicenseNo, setNtcLicenseNo] = useState("");
  const [licenseExpiryDate, setLicenseExpiryDate] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [brNumber, setBrNumber] = useState("");
  const [ntcPermitNo, setNtcPermitNo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const chosenHub = hubs.find((h) => h.id === selectedHubId) ?? hubs[0];

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim() || !email.trim() || password.length < 8 || !nicNumber.trim() || !phone.trim() || !addrProvince || !addrPlace) {
      setError("Fill name, login email, initial password (min 8 chars), OTP phone, NIC number, and location dropdowns.");
      return;
    }

    const composedAddress = [streetAddress.trim(), addrPlace.trim(), addrDistrict.trim(), addrProvince.trim()]
      .filter(Boolean)
      .join(", ");

    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        phone: phone.trim(),
        nicNumber: nicNumber.trim(),
        address: composedAddress || "Sri Lanka",
        role,
        hubId: role === "Hub Operator" ? chosenHub?.id : undefined,
        employeeCode: role === "Hub Operator" ? employeeCode.trim() || undefined : undefined,
        ntcLicenseNo: role === "Conductor" ? ntcLicenseNo.trim() || undefined : undefined,
        licenseExpiryDate: role === "Conductor" ? licenseExpiryDate || undefined : undefined,
        emergencyPhone: role === "Conductor" ? emergencyPhone.trim() || undefined : undefined,
        companyName: role === "Bus Manager" ? companyName.trim() || undefined : undefined,
        brNumber: role === "Bus Manager" ? brNumber.trim() || undefined : undefined,
        ntcPermitNo: role === "Bus Manager" ? ntcPermitNo.trim() || undefined : undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not provision staff account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalBackdrop
      title={
        role === "Bus Manager"
          ? "Add Bus Management User (bus.busbox.lk)"
          : role === "Conductor"
            ? "Add Conductor Account (conductor.busbox.lk)"
            : role === "Hub Operator"
              ? "Add Hub Operator Account (hub.busbox.lk)"
              : "Add Administrator Account"
      }
      subtitle="Admin sets login email, initial password, OTP phone & Sri Lankan government registration details"
      onClose={onClose}
    >
      <form onSubmit={handleSave} className="max-h-[70vh] space-y-3 overflow-y-auto pr-1">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#374151]">Portal Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AdminUserRole["role"])}
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            >
              <option value="Hub Operator">Hub Operator</option>
              <option value="Conductor">Conductor</option>
              <option value="Bus Manager">Bus Management</option>
              <option value="Super Admin">Super Admin</option>
            </select>
          </div>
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
        </div>

        {/* Login Email + Initial Password (Staff can reset via Forgot Password) */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#374151]">Login Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@busbox.lk"
              required
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151]">Initial Password</label>
            <div className="relative mt-1">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 characters"
                required
                minLength={8}
                className="w-full rounded-xl border border-[#E5E7EB] py-2 pr-9 pl-3 text-sm outline-none focus:border-[#DC2626]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[#6B7280] hover:text-[#111827]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>
        <p className="text-[11px] text-[#6B7280]">
          Staff sign in with this email &amp; password and can change it anytime using <strong>Forgot Password</strong>.
        </p>

        {/* OTP Phone & Sri Lankan NIC */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-[#374151]">OTP Mobile Phone</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+94 77 123 4567"
              required
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151]">Sri Lankan NIC Number</label>
            <input
              value={nicNumber}
              onChange={(e) => setNicNumber(e.target.value)}
              placeholder="199912345678 / 991234567V"
              required
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          <SriLankaCascadeDropdowns
            province={addrProvince}
            district={addrDistrict}
            place={addrPlace}
            placeLabel="City / Place"
            onChange={(next) => {
              setAddrProvince(next.province);
              setAddrDistrict(next.district);
              setAddrPlace(next.place);
            }}
          />
          <div>
            <label className="text-xs font-semibold text-[#374151]">Street / Building Address (Optional)</label>
            <input
              value={streetAddress}
              onChange={(e) => setStreetAddress(e.target.value)}
              placeholder="e.g. No. 42, Galle Road"
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
        </div>

        {/* Role-specific Sri Lankan Government / Licensing Fields */}
        {role === "Hub Operator" ? (
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-red-100 bg-[#FEF2F2]/60 p-3">
            <div>
              <label className="text-xs font-semibold text-[#374151]">Assigned Regional Hub</label>
              <select
                value={selectedHubId || hubs[0]?.id || ""}
                onChange={(e) => setSelectedHubId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
              >
                {hubs.length === 0 ? (
                  <option value="">No hubs registered yet</option>
                ) : (
                  hubs.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.code})
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#374151]">Staff ID / Police Clearance Ref</label>
              <input
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                placeholder="e.g. EMP-CMB-019"
                className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
              />
            </div>
          </div>
        ) : null}

        {role === "Conductor" ? (
          <div className="space-y-2.5 rounded-xl border border-red-100 bg-[#FEF2F2]/60 p-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#374151]">NTC Conductor License No.</label>
                <input
                  value={ntcLicenseNo}
                  onChange={(e) => setNtcLicenseNo(e.target.value)}
                  placeholder="e.g. NTC-COND-88421"
                  required
                  className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#374151]">License Expiry Date</label>
                <input
                  type="date"
                  value={licenseExpiryDate}
                  onChange={(e) => setLicenseExpiryDate(e.target.value)}
                  required
                  className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#374151]">Emergency Contact Phone</label>
              <input
                value={emergencyPhone}
                onChange={(e) => setEmergencyPhone(e.target.value)}
                placeholder="+94 71 234 5678"
                className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
              />
            </div>
          </div>
        ) : null}

        {role === "Bus Manager" ? (
          <div className="space-y-2.5 rounded-xl border border-red-100 bg-[#FEF2F2]/60 p-3">
            <div>
              <label className="text-xs font-semibold text-[#374151]">Bus Company / Operator Name</label>
              <input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Lanka Intercity Coaches (Pvt) Ltd"
                required
                className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#374151]">Business Registration (BR) No.</label>
                <input
                  value={brNumber}
                  onChange={(e) => setBrNumber(e.target.value)}
                  placeholder="e.g. BR-PV-002198"
                  required
                  className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#374151]">NTC Route / Fleet Permit No.</label>
                <input
                  value={ntcPermitNo}
                  onChange={(e) => setNtcPermitNo(e.target.value)}
                  placeholder="e.g. NTC-RT-48"
                  required
                  className="mt-1 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2 text-sm outline-none focus:border-[#DC2626]"
                />
              </div>
            </div>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]">
            {error}
          </p>
        ) : null}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? "Creating..." : "Create & Provision Account"}
          </Button>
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
        {notifications.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F8FAFC] p-5 text-center text-xs text-[#6B7280]">
            No notifications recorded yet.
          </p>
        ) : (
          notifications.map((n) => (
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
          ))
        )}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        {notifications.length > 0 ? (
          <Button type="button" variant="secondary" onClick={onMarkAllRead}>Mark All Read</Button>
        ) : null}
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
            <div className="font-bold text-[#111827]">Emergency Accident &amp; Dispatch Desk</div>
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
