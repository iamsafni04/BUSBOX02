// Screen 02.1 — Account Type: lets new users pick Individual or Corporate sign-up.
import { Link, useNavigate } from "react-router-dom";
import { BackIconButton } from "@busbox/ui";
import {
  INDIVIDUAL_SIGNUP_STEPS,
  SignUpLayout,
} from "../../components/auth/SignUpLayout";
import illustrationAccount from "../../assets/auth/illustration-account.svg";
import illustrationBusinessSm from "../../assets/auth/illustration-business-account-sm.svg";
import iconArrowRight from "../../assets/auth/icon-arrow-right.svg";

interface SignUpAccountTypePageProps {
  onCustomerCareClick?: () => void;
}

/**
 * Step 1 of Customer Sign-Up matching Figma "02.1 — Account type".
 */
export function SignUpAccountTypePage({
  onCustomerCareClick,
}: SignUpAccountTypePageProps) {
  const navigate = useNavigate();

  return (
    <SignUpLayout
      currentStep={1}
      steps={INDIVIDUAL_SIGNUP_STEPS}
      guideTitle="One account for all your shipments."
      guideSubtitle="Book & track parcels island-wide."
      onCustomerCareClick={onCustomerCareClick}
    >
      <div className="flex flex-col gap-[22px]">
        {/* Step heading */}
        <div className="flex flex-col gap-2">
          <span className="text-[11px] leading-[17px] font-bold tracking-wide text-[#B91C1C]">
            01 . ACCOUNT TYPE
          </span>
          <h2 className="text-[28px] leading-[36px] font-extrabold text-[#111827]">
            Create your BusBox account
          </h2>
          <p className="text-[14px] leading-[22px] text-[#6B7280]">
            Select Personal or Corporate
          </p>
        </div>

        {/* Account type cards */}
        <div className="flex flex-col gap-3.5">
          {/* Individual option (highlighted soft red tint like Figma) */}
          <Link
            to="/signup/individual"
            className="group flex w-full items-center gap-3.5 rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3.5 transition-all hover:border-[#DC2626] hover:shadow-xs"
          >
            <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-[#FEF2F2]">
              <img
                src={illustrationAccount}
                alt="Individual account"
                className="h-[35px] w-[42px] object-contain"
              />
            </div>
            <span className="flex-1 text-left text-[16px] leading-[24px] font-bold text-[#111827]">
              Individual
            </span>
            <img
              src={iconArrowRight}
              alt=""
              aria-hidden="true"
              className="h-[19px] w-[19px] shrink-0 transition-transform group-hover:translate-x-0.5"
            />
          </Link>

          {/* Corporate option */}
          <Link
            to="/signup/corporate"
            className="group flex w-full items-center gap-3.5 rounded-[12px] border border-[#E5E7EB] bg-white px-4 py-3.5 transition-all hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:shadow-xs"
          >
            <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-[#FEF2F2]">
              <img
                src={illustrationBusinessSm}
                alt="Corporate account"
                className="h-[35px] w-[42px] object-contain"
              />
            </div>
            <span className="flex-1 text-left text-[16px] leading-[24px] font-bold text-[#111827]">
              Corporate
            </span>
            <img
              src={iconArrowRight}
              alt=""
              aria-hidden="true"
              className="h-[19px] w-[19px] shrink-0 transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        </div>

        {/* Unified @busbox/ui Back arrow back to Customer Login */}
        <div className="pt-2">
          <BackIconButton
            onClick={() => navigate("/login")}
            ariaLabel="Back to Customer Login"
          />
        </div>
      </div>
    </SignUpLayout>
  );
}