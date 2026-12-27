//Individual Customer Sign-Up (Personal details, ID, Password, OTP).
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { INDIVIDUAL_SIGNUP_STEPS, SignUpLayout } from "../../components/auth/SignUpLayout";
import { IndividualStepPersonalDetails, type PersonalDetailsData } from "../../components/auth/IndividualStepPersonalDetails";
import { IndividualStepIdentity, type IdentityVerificationData } from "../../components/auth/IndividualStepIdentity";
import { SignUpStepPasswordTerms, type PasswordTermsData } from "../../components/auth/SignUpStepPasswordTerms";
import { SignUpStepOtpVerify } from "../../components/auth/SignUpStepOtpVerify";
import { useAuth } from "../../context/AuthContext";

type Props = {
  onCustomerCareClick?: () => void;
};

// Keeps all signup form data here so going Back does not clear it.
export function IndividualSignUpPage({ onCustomerCareClick }: Props) {
  const navigate = useNavigate();
  const { signUpIndividual } = useAuth();
  // tracks current signup step
  const [step, setStep] = useState(2);
  const [submitError, setSubmitError] = useState("");

  //store form data in signup for the next steps
  const [personal, setPersonal] = useState<PersonalDetailsData>({
    firstName: "",
    lastName: "",
    phone: "",
    address: "",
    town: "",
    postalCode: "",
    district: "",
    province: "",
  });

  const [identity, setIdentity] = useState<IdentityVerificationData>({
    nicNumber: "",
    nicFrontName: "",
    nicBackName: "",
    selfieName: "",
  });

  const [security, setSecurity] = useState<PasswordTermsData>({
    password: "",
    confirmPassword: "",
    acceptedTerms: false,
  });

  // Pick the left sidebar heading and text for the current step.
  let guideTitle = "Start with your details.";
  let guideSubtitle: string | undefined = "Contact & pickup address";

  if (step === 3) {
    guideTitle = "Help keep BusBox safe.";
    guideSubtitle = "Quick NIC verification";
  } else if (step === 4) {
    guideTitle = "Protect your account.";
    guideSubtitle = undefined;
  } else if (step === 5) {
    guideTitle = "Confirm it's you.";
    guideSubtitle = undefined;
  }

  // Save the new individual account and open the Customer Dashboard.
  async function handleCompleteSignUp() {
    setSubmitError("");
    try {
      await signUpIndividual({
        ...personal,
        nicNumber: identity.nicNumber,
        nicFrontFile: identity.nicFrontFile,
        nicBackFile: identity.nicBackFile,
        selfieFile: identity.selfieFile,
        password: security.password,
      });
      navigate("/dashboard");
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not create account.");
    }
  }

  return (
    <SignUpLayout
      currentStep={step}
      steps={INDIVIDUAL_SIGNUP_STEPS}
      guideTitle={guideTitle}
      guideSubtitle={guideSubtitle}
      onCustomerCareClick={onCustomerCareClick}
    >
      {submitError && (
        <p className="mb-4 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]">
          {submitError}
        </p>
      )}

      {step === 2 && (
        <IndividualStepPersonalDetails
          data={personal}
          onChange={(field, value) => setPersonal((prev) => ({ ...prev, [field]: value }))}
          onBack={() => navigate("/signup")}
          onNext={() => setStep(3)}
        />
      )}

      {step === 3 && (
        <IndividualStepIdentity
          data={identity}
          onChange={(field, value) => setIdentity((prev) => ({ ...prev, [field]: value }))}
          onFileChange={(field, file) => setIdentity((prev) => ({ ...prev, [field]: file }))}
          onBack={() => setStep(2)}
          onNext={() => setStep(4)}
        />
      )}

      {step === 4 && (
        <SignUpStepPasswordTerms
          data={security}
          onChange={(field, value) => setSecurity({ ...security, [field]: value })}
          onBack={() => setStep(3)}
          onNext={() => setStep(5)}
        />
      )}

      {step === 5 && (
        <SignUpStepOtpVerify
          onBack={() => setStep(4)}
          onVerify={handleCompleteSignUp}
        />
      )}
    </SignUpLayout>
  );
}