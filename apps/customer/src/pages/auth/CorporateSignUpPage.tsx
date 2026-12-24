//  Corporate Business sign up
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CORPORATE_SIGNUP_STEPS, SignUpLayout } from "../../components/auth/SignUpLayout";
import { CorporateStepDetails, type CorporateDetailsData } from "../../components/auth/CorporateStepDetails";
import { CorporateStepRegistration, type CorporateRegistrationData } from "../../components/auth/CorporateStepRegistration";
import { SignUpStepPasswordTerms, type PasswordTermsData } from "../../components/auth/SignUpStepPasswordTerms";
import { SignUpStepOtpVerify } from "../../components/auth/SignUpStepOtpVerify";
import emailImg from "../../assets/auth/illustration-email-verification.svg";

type Props = {
    onCustomerCareClick?: () => void;
};

//shows Corporate Sign-Up Steps  and savess form state when navigating backward.
export function CorporateSignUpPage({ onCustomerCareClick }: Props) {
    const navigate = useNavigate();
    // Starts at Step 2 because Step 1 was choosing Account Type on /signup.
    const [step, setStep] = useState(2);

    const [details, setDetails] = useState<CorporateDetailsData>({
        fullName: "",
        lastName: "",
        companyName: "",
        businessEmail: "",
        address: "",
        postalCode: "",
        district: "",
        province: "",
    });

    const [registration, setRegistration] = useState<CorporateRegistrationData>({
        registrationNumber: "",
        docFrontName: "",
        docBackName: "",
        selfieName: "",
    });

    const [security, setSecurity] = useState<PasswordTermsData>({
        password: "",
        confirmPassword: "",
        acceptedTerms: false,
    });

    // Pick the left sidebar title for the current step.
    let guideTitle = "Tell us about your business.";
    if (step === 3) guideTitle = "Verify your business.";
    else if (step === 4) guideTitle = "Protect your account.";
    else if (step === 5) guideTitle = "Confirm it's you.";

    return (
        <SignUpLayout
            currentStep={step}
            steps={CORPORATE_SIGNUP_STEPS}
            guideTitle={guideTitle}
            onCustomerCareClick={onCustomerCareClick}
        >
            {step === 2 && (
                <CorporateStepDetails
                    data={details}
                    onChange={(field, value) => setDetails({ ...details, [field]: value })}
                    onBack={() => navigate("/signup")}
                    onNext={() => setStep(3)}
                />
            )}

            {step === 3 && (
                <CorporateStepRegistration
                    data={registration}
                    onChange={(field, value) => setRegistration({ ...registration, [field]: value })}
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
                    eyebrow="05 . EMAIL VERIFICATION"
                    title="Verify your business email"
                    subtitle="Enter 6-digit email code"
                    illustration={emailImg}
                    onBack={() => setStep(4)}
                    onVerify={() => navigate("/dashboard")}
                />
            )}
        </SignUpLayout>
    );
}