// Complaints: track submitted shipment issues and file new complaint cases.
import { useEffect, useState } from "react";
import { ChevronRight, MessageSquare } from "lucide-react";
import { CustomerPortalShell } from "../components/CustomerPortalShell";
import { useAuth } from "../context/AuthContext";
import { getMyParcels, type CustomerParcel } from "../services/parcelService";
import {
  getComplaints,
  submitComplaint,
  type ComplaintCase,
} from "../services/portalService";

type Props = {
  onCustomerCareClick?: () => void;
};

// Issue options for the category dropdown.
const categories = [
  "Delivery delay",
  "Handover location query",
  "Receipt issue",
  "Parcel damage",
  "OTP verification issue",
];

// Picks badge colors for each complaint status.
function getCaseBadge(status: ComplaintCase["status"]) {
  if (status === "Under review") return "bg-amber-50 text-amber-700";
  if (status === "Submitted") return "bg-[#FEF2F2] text-[#DC2626]";
  return "bg-emerald-50 text-emerald-700";
}

// Shows the two-column Complaints page: submitted cases list (left) and Report an Issue form (right).
export function ComplaintsPage({ onCustomerCareClick }: Props) {
  const { customer } = useAuth();
  const [cases, setCases] = useState<ComplaintCase[]>([]);
  const [parcels, setParcels] = useState<CustomerParcel[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"All cases" | "Open" | "Resolved">("All cases");
  // Stores which complaint row is expanded to show its full description.
  const [openCaseId, setOpenCaseId] = useState<string | null>(null);
  // Form values for submitting a new complaint.
  const [bookingId, setBookingId] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [submittedMsg, setSubmittedMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Fetch complaints and customer bookings on load.
  useEffect(() => {
    if (!customer) return;
    let active = true;
    setLoading(true);
    Promise.all([getComplaints(customer.id), getMyParcels(customer.id)])
      .then(([complaintList, parcelList]) => {
        if (active) {
          setCases(complaintList);
          setParcels(parcelList);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [customer]);

  // Filter complaints by the selected tab.
  const visibleCases = cases.filter((c) => {
    if (filter === "Open") return c.status !== "Resolved";
    if (filter === "Resolved") return c.status === "Resolved";
    return true;
  });

  // Check the form fields and save the new complaint through portalService.
  async function handleSubmitComplaint(e: React.FormEvent) {
    e.preventDefault();
    if (!customer) return;
    if (!bookingId || !category || !description.trim()) {
      setError("Please select a booking, choose a category, and describe the issue.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const created = await submitComplaint(customer.id, {
        bookingId,
        category,
        description,
      });
      setCases((prev) => [created, ...prev]);
      setBookingId("");
      setCategory("");
      setDescription("");
      setSubmittedMsg(`Complaint ${created.caseId} submitted successfully.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit complaint.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <CustomerPortalShell
      title="Complaints"
      showCustomerBadge
      onCustomerCareClick={onCustomerCareClick}
    >
      <div className="space-y-5">
        <div>
          <h2 className="text-2xl font-extrabold text-[#111827]">Complaints</h2>
          <p className="mt-1 text-sm text-[#6B7280]">
            Report a shipment issue or check the status of an existing complaint.
          </p>
        </div>

        {/* Left: complaint list | Right: new complaint form */}
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
          {/* Left card: My complaints */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 xl:col-span-2">
            <h3 className="text-base font-bold text-[#111827]">My complaints</h3>
            <p className="text-xs text-[#6B7280]">Track your submitted cases</p>

            {/* Filter buttons */}
            <div className="mt-4 flex gap-2">
              {(["All cases", "Open", "Resolved"] as const).map((tab) => {
                const active = filter === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? "bg-[#DC2626] font-semibold text-white"
                        : "border border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280] hover:bg-gray-100"
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>

            {/* Complaint list */}
            {loading ? (
              <p className="py-10 text-center text-sm text-[#6B7280]">
                Loading complaints...
              </p>
            ) : visibleCases.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#6B7280]">
                No complaints submitted yet.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[#F3F4F6]">
                {visibleCases.map((item) => {
                  const isOpen = openCaseId === item.caseId;
                  return (
                    <div key={item.caseId} className="py-4">
                      <button
                        type="button"
                        onClick={() => setOpenCaseId(isOpen ? null : item.caseId)}
                        className="flex w-full cursor-pointer items-center justify-between gap-4 text-left"
                      >
                        <div className="flex items-center gap-3.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F9FAFB] text-[#6B7280]">
                            <MessageSquare className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="text-sm font-bold text-[#111827]">{item.title}</p>
                            <p className="text-xs text-[#6B7280]">
                              {item.caseId} · {item.bookingId}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <span
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold ${getCaseBadge(item.status)}`}
                          >
                            {item.status}
                          </span>
                          <ChevronRight
                            className={`h-4 w-4 text-[#9CA3AF] transition-transform ${
                              isOpen ? "rotate-90" : ""
                            }`}
                          />
                        </div>
                      </button>

                      {isOpen && (
                        <div className="mt-3 ml-12 rounded-xl border border-[#F3F4F6] bg-[#F9FAFB] p-3 text-xs text-[#4B5563]">
                          <p>{item.description}</p>
                          <p className="mt-1.5 text-[11px] text-[#9CA3AF]">
                            Submitted on{" "}
                            {new Date(item.createdAt).toLocaleDateString("en-GB", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <p className="mt-4 text-xs text-[#6B7280]">
              Showing {visibleCases.length} complaints
            </p>
          </div>

          {/* Right card: Report an issue form */}
          <form
            onSubmit={handleSubmitComplaint}
            className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6"
          >
            <div>
              <h3 className="text-base font-bold text-[#111827]">Report an issue</h3>
              <p className="text-xs text-[#6B7280]">
                Tell us which shipment needs attention.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#111827]">Booking ID</label>
              <select
                value={bookingId}
                onChange={(e) => setBookingId(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#111827] outline-none focus:border-[#DC2626]"
              >
                <option value="">
                  {parcels.length === 0 ? "No bookings available yet" : "Select a booking"}
                </option>
                {parcels.map((s) => (
                  <option key={s.bookingId} value={s.bookingId}>
                    {s.bookingId} — {s.route}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#111827]">
                Issue category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#111827] outline-none focus:border-[#DC2626]"
              >
                <option value="">Select a category</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#111827]">Description</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happened..."
                className="w-full rounded-xl border border-[#E5E7EB] bg-white p-3 text-sm text-[#111827] placeholder-[#9CA3AF] outline-none focus:border-[#DC2626]"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
                {error}
              </p>
            )}

            {submittedMsg && (
              <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                {submittedMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="h-11 w-full cursor-pointer rounded-xl bg-[#DC2626] text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit complaint"}
            </button>
          </form>
        </div>
      </div>
    </CustomerPortalShell>
  );
}
