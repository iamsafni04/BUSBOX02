//  Customer Login: choose between Individual and Corporate Business sign-in.
import { Link } from "react-router-dom";
import { PortalLogo } from "@busbox/ui";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { AuthCardFooter } from "../../components/auth/AuthCardFooter";
import accountImg from "../../assets/auth/illustration-account.svg";
import businessImg from "../../assets/auth/illustration-business-account-sm.svg";
import arrowRightIcon from "../../assets/auth/icon-arrow-right.svg";

type Props = {
  onCustomerCareClick?: () => void;
};

// Entry authentication page  with account-type cards and Quick Track footer.
export function CustomerLoginPage({ onCustomerCareClick }: Props) {
  return (
    <AuthLayout onCustomerCareClick={onCustomerCareClick}>
      <div className="space-y-5">
        <div className="space-y-2.5">
          <PortalLogo />
          <h2 className="text-3xl font-bold text-[#111827]">
            Choose your account type
          </h2>
          <p className="text-sm text-[#6B7280]">
            Select how you want to sign in to BusBox.
          </p>
        </div>

        <div className="space-y-3">
          {/* Individual customer sign-in option */}
          <Link
            to="/login/individual"
            className="group flex items-center gap-3.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3.5 transition hover:border-[#DC2626]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#FEF2F2]">
              <img src={accountImg} alt="Individual" className="h-9 w-10 object-contain" />
            </div>
            <div className="flex-1">
              <p className="text-base font-bold text-[#111827]">Individual</p>
              <p className="text-xs text-[#6B7280]">Sign in with your phone number.</p>
            </div>
            <img
              src={arrowRightIcon}
              alt=""
              className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5"
            />
          </Link>

          {/* Corporate  sign-in option */}
          <Link
            to="/login/corporate"
            className="group flex items-center gap-3.5 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3.5 transition hover:border-[#FECACA] hover:bg-[#FEF2F2]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#FEF2F2]">
              <img src={businessImg} alt="Corporate Business" className="h-9 w-10 object-contain" />
            </div>
            <div className="flex-1">
              <p className="text-base font-bold text-[#111827]">Corporate Business</p>
              <p className="text-xs text-[#6B7280]">Sign in with a phone number or email.</p>
            </div>
            <img
              src={arrowRightIcon}
              alt=""
              className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        </div>

        <AuthCardFooter />
      </div>
    </AuthLayout>
  );
}