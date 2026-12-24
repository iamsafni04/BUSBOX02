// New Parcel Booking page
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CustomerPortalShell } from "../components/CustomerPortalShell";
import { BookingStepper } from "../components/booking/BookingStepper";
import { BookingStepSenderReceiver, type PartyDetails } from "../components/booking/BookingStepSenderReceiver";
import { BookingStepRoute, type RouteSelection } from "../components/booking/BookingStepRoute";
import { BookingStepSpecs, type ParcelSpecsData } from "../components/booking/BookingStepSpecs";
import { BookingStepPayment } from "../components/booking/BookingStepPayment";

type Props = {
  onCustomerCareClick?: () => void;
};

// Stores all booking details here so clicking Back keeps what the user typed.
export function NewBookingPage({ onCustomerCareClick }: Props) {
  const navigate = useNavigate();
  // Current step number (1: Sender/Receiver, 2: Route, 3: Specs, 4: Payment).
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Form data for each booking step.
  const [sender, setSender] = useState<PartyDetails>({
    name: "",
    phone: "",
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
  });

  const [specs, setSpecs] = useState<ParcelSpecsData>({
    weight: "4.5",
    unit: "kg",
    heightCm: "20",
    widthCm: "25",
    lengthCm: "35",
    category: "Auto Spare Parts (B2B)",
    photoName: "",
  });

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
            onSenderChange={(field, value) => setSender({ ...sender, [field]: value })}
            onReceiverChange={(field, value) => setReceiver({ ...receiver, [field]: value })}
            onNext={() => setStep(2)}
          />
        )}

        {step === 2 && (
          <BookingStepRoute
            route={route}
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
            originLabel={sender.city.trim() || "Dehiwala Bus Stop"}
            destinationLabel={receiver.city.trim() || "Jaffna Town"}
            onBack={() => setStep(3)}
            onViewConfirmation={() => navigate("/booking-confirmation")}
          />
        )}
      </div>
    </CustomerPortalShell>
  );
}