// New Parcel Booking page: 4-step booking flow (Sender/Receiver, Route, Specs, Payment).
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CustomerPortalShell } from "../components/CustomerPortalShell";
import { BookingStepper } from "../components/booking/BookingStepper";
import { BookingStepSenderReceiver, type PartyDetails } from "../components/booking/BookingStepSenderReceiver";
import { BookingStepRoute, type RouteSelection } from "../components/booking/BookingStepRoute";
import { BookingStepSpecs, type ParcelSpecsData } from "../components/booking/BookingStepSpecs";
import { BookingStepPayment } from "../components/booking/BookingStepPayment";
import { useAuth } from "../context/AuthContext";
import {
  DEFAULT_PRICING_RULES,
  calculateBookingFee,
  createParcelBooking,
  getActivePricingRules,
  type PricingRules,
} from "../services/parcelService";

type Props = {
  onCustomerCareClick?: () => void;
};

// Stores all booking details here so clicking Back keeps what the user typed.
export function NewBookingPage({ onCustomerCareClick }: Props) {
  const navigate = useNavigate();
  const { customer } = useAuth();
  // Current step number (1: Sender/Receiver, 2: Route, 3: Specs, 4: Payment).
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Form data for each booking step.
  const [sender, setSender] = useState<PartyDetails>({
    name: customer?.fullName ?? "",
    phone: customer?.phone !== "Not provided" ? (customer?.phone ?? "") : "",
    addressLine1: "",
    city: "",
    district: "",
    postalCode: "",
  });

  const [receiver, setReceiver] = useState<PartyDetails>({
    name: "",
    phone: "",
    addressLine1: "",
    city: "",
    district: "",
    postalCode: "",
  });

  const [route, setRoute] = useState<RouteSelection>({
    serviceType: "hub-roadside",
    originMethod: "roadside",
    destinationMethod: "roadside",
    originHubId: "",
    destinationHubId: "",
    originStopName: "",
    destinationStopName: "",
  });

  const [specs, setSpecs] = useState<ParcelSpecsData>({
    weight: "1.0",
    unit: "kg",
    heightCm: "20",
    widthCm: "25",
    lengthCm: "30",
    category: "General Parcel",
    photoName: "",
  });

  const [pricingRules, setPricingRules] = useState<PricingRules>(DEFAULT_PRICING_RULES);

  // Load live tariff rules configured by Admin in public.pricing_rules.
  useEffect(() => {
    let active = true;
    getActivePricingRules().then((rules) => {
      if (active) setPricingRules(rules);
    });
    return () => {
      active = false;
    };
  }, []);

  const parsedWeight = parseFloat(specs.weight) || 1;
  const weightKg = specs.unit === "lb" ? Number((parsedWeight * 0.4536).toFixed(2)) : parsedWeight;
  const hasRoadside = route.originMethod === "roadside" || route.destinationMethod === "roadside";
  const feeBreakdown = calculateBookingFee(weightKg, route.serviceType, pricingRules, hasRoadside);

  // Save the completed booking through the async parcel service.
  async function handleConfirmPayment(): Promise<string> {
    if (!customer) {
      throw new Error("Please sign in to create a booking.");
    }

    const created = await createParcelBooking(customer.id, {
      senderName: sender.name,
      senderPhone: sender.phone,
      originCity: sender.city || sender.district || "Origin City",
      receiverName: receiver.name,
      receiverPhone: receiver.phone,
      destinationCity: receiver.city || receiver.district || "Destination City",
      serviceType: route.serviceType,
      originMethod: route.originMethod,
      destinationMethod: route.destinationMethod,
      originHubId: route.originHubId || undefined,
      destinationHubId: route.destinationHubId || undefined,
      originStopLabel: route.originStopName || undefined,
      destinationStopLabel: route.destinationStopName || undefined,
      weightKg,
      dimensionsCm: `${specs.lengthCm}x${specs.widthCm}x${specs.heightCm} cm`,
      category: specs.category,
      photoFile: specs.photoFile,
    });

    return created.bookingId;
  }

  return (
    <CustomerPortalShell
      title={step === 4 ? "Booking Payment" : "Create Parcel Booking"}
      onCustomerCareClick={onCustomerCareClick}
    >
      <div className="space-y-5">
        {/* Show the 1-2-3 step bar on steps 1 to 3, and hide it on payment */}
        {step !== 4 && <BookingStepper currentStep={step} />}

        {step === 1 && (
          <BookingStepSenderReceiver
            sender={sender}
            receiver={receiver}
            onSenderChange={(field, value) => setSender((prev) => ({ ...prev, [field]: value }))}
            onReceiverChange={(field, value) => setReceiver((prev) => ({ ...prev, [field]: value }))}
            onNext={() => setStep(2)}
          />
        )}

        {step === 2 && (
          <BookingStepRoute
            route={route}
            senderDistrict={sender.district || sender.city}
            receiverDistrict={receiver.district || receiver.city}
            onChange={setRoute}
            onBack={() => setStep(1)}
            onNext={() => setStep(3)}
          />
        )}

        {step === 3 && (
          <BookingStepSpecs
            specs={specs}
            onChange={setSpecs}
            onBack={() => setStep(2)}
            onGenerate={() => setStep(4)}
          />
        )}

        {step === 4 && (
          <BookingStepPayment
            originLabel={
              route.originStopName.trim() ||
              sender.city.trim() ||
              sender.district.trim() ||
              "Origin"
            }
            destinationLabel={
              route.destinationStopName.trim() ||
              receiver.city.trim() ||
              receiver.district.trim() ||
              "Destination"
            }
            baseFee={feeBreakdown.baseFee}
            serviceFee={feeBreakdown.serviceFee}
            totalLkr={feeBreakdown.totalLkr}
            onBack={() => setStep(3)}
            onPaymentConfirmed={handleConfirmPayment}
            onViewConfirmation={(bookingId) =>
              navigate(`/booking-confirmation?id=${encodeURIComponent(bookingId)}`)
            }
          />
        )}
      </div>
    </CustomerPortalShell>
  );
}
