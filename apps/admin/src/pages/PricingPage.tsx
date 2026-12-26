// Pricing & Tariffs screen matching Figma 11 — Admin Pricing & Tariffs with live multi-leg calculator.
import { useEffect, useState, type FormEvent } from "react";
import { Calculator, CheckCircle2 } from "lucide-react";
import { Button } from "@busbox/ui";
import type { AdminPricingConfig } from "../services/adminData";

interface PricingPageProps {
  pricing: AdminPricingConfig;
  onSavePricing: (next: AdminPricingConfig) => void;
}

/**
 * Allows the Admin to configure parcel tariffs, transfer hub fees, and conductor share with an interactive preview.
 */
export function PricingPage({ pricing, onSavePricing }: PricingPageProps) {
  const [form, setForm] = useState<AdminPricingConfig>(pricing);
  const [savedBanner, setSavedBanner] = useState(false);

  // Sync form inputs whenever live pricing_rules finish loading from Supabase.
  useEffect(() => {
    setForm(pricing);
  }, [pricing]);

  // Sample parcel inputs used for the live fare estimator panel.
  const [sampleWeight, setSampleWeight] = useState(4.5);
  const [sampleTransfers, setSampleTransfers] = useState(2);
  const [sampleRoadside, setSampleRoadside] = useState(true);

  const estimatedFare =
    form.baseFareLkr +
    Math.round(sampleWeight * form.ratePerKgLkr) +
    sampleTransfers * form.transferHubFeeLkr +
    (sampleRoadside ? form.roadsidePickupFeeLkr : 0);

  const conductorShare = Math.round((estimatedFare * form.conductorSharePercent) / 100);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSavePricing(form);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xs lg:col-span-7"
      >
        <div>
          <h2 className="text-base font-bold text-[#111827]">Tariff &amp; Commission Rules</h2>
          <p className="text-xs text-[#6B7280]">
            Changes apply immediately to all new bookings created in the Customer Portal.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-[#374151]">Base Parcel Fare (LKR)</label>
            <input
              type="number"
              value={form.baseFareLkr}
              onChange={(e) => setForm({ ...form, baseFareLkr: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151]">Weight Rate per kg (LKR)</label>
            <input
              type="number"
              value={form.ratePerKgLkr}
              onChange={(e) => setForm({ ...form, ratePerKgLkr: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151]">Inter-Hub Transfer Fee (LKR)</label>
            <input
              type="number"
              value={form.transferHubFeeLkr}
              onChange={(e) => setForm({ ...form, transferHubFeeLkr: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151]">Roadside Pickup Fee (LKR)</label>
            <input
              type="number"
              value={form.roadsidePickupFeeLkr}
              onChange={(e) => setForm({ ...form, roadsidePickupFeeLkr: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151]">COD Handling Commission (%)</label>
            <input
              type="number"
              step="0.1"
              value={form.codCommissionPercent}
              onChange={(e) => setForm({ ...form, codCommissionPercent: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151]">Conductor Share (%)</label>
            <input
              type="number"
              value={form.conductorSharePercent}
              onChange={(e) => setForm({ ...form, conductorSharePercent: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2 text-sm outline-none focus:border-[#DC2626]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          {savedBanner ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" /> Tariff configuration updated
            </span>
          ) : (
            <span />
          )}
          <Button type="submit" variant="primary">Save Tariff Rules</Button>
        </div>
      </form>

      {/* Interactive Live Fare Preview */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xs lg:col-span-5">
        <div className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-[#DC2626]" />
          <h3 className="text-base font-bold text-[#111827]">Live Booking Fare Preview</h3>
        </div>
        <p className="mt-1 text-xs text-[#6B7280]">
          Test multi-hub pricing (e.g., Moratuwa → Colombo → Batticaloa → Jaffna).
        </p>

        <div className="mt-4 space-y-3">
          <div>
            <label className="text-xs font-semibold text-[#374151]">Sample Weight (kg): {sampleWeight} kg</label>
            <input
              type="range"
              min={1}
              max={25}
              step={0.5}
              value={sampleWeight}
              onChange={(e) => setSampleWeight(Number(e.target.value))}
              className="mt-1 w-full accent-[#DC2626]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151]">Transfer Hubs: {sampleTransfers}</label>
            <input
              type="range"
              min={0}
              max={4}
              value={sampleTransfers}
              onChange={(e) => setSampleTransfers(Number(e.target.value))}
              className="mt-1 w-full accent-[#DC2626]"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-[#374151]">
            <input
              type="checkbox"
              checked={sampleRoadside}
              onChange={(e) => setSampleRoadside(e.target.checked)}
              className="accent-[#DC2626]"
            />
            Include roadside pickup / delivery convenience fee
          </label>
        </div>

        <div className="mt-6 rounded-2xl border border-red-200 bg-[#FEF2F2] p-4">
          <div className="text-xs font-semibold text-[#6B7280]">Estimated Customer Fare</div>
          <div className="mt-1 text-3xl font-extrabold text-[#DC2626]">
            LKR {estimatedFare.toLocaleString()}
          </div>
          <div className="mt-2 text-xs text-[#4B5563]">
            Conductor commission share ({form.conductorSharePercent}%):{" "}
            <strong>LKR {conductorShare.toLocaleString()}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
