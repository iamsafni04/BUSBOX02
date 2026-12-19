// Screen 01 — Customer Login: lets customers choose between Individual and Corporate Business sign-in.
import { Link } from "react-router-dom";
import { PortalLogo } from "@busbox/ui";
import { AuthLayout } from "../../components/auth/AuthLayout";
import { AuthCardFooter } from "../../components/auth/AuthCardFooter";
import illustrationAccount from "../../assets/auth/illustration-account.svg";
import illustrationBusinessSm from "../../assets/auth/illustration-business-account-sm.svg";
import iconArrowRight from "../../assets/auth/icon-arrow-right.svg";

/** Props for CustomerLoginPage so the root app can handle Customer Care clicks. */
interface CustomerLoginPageProps {
    onCustomerCareClick?: () => void;
}

/**
 * Entry authentication screen matching Figma "01 — Customer Login".
 * Clicking a card navigates to either /login/individual or /login/corporate.
 */
export function CustomerLoginPage({ onCustomerCareClick }: CustomerLoginPageProps) {
    return (
        <AuthLayout onCustomerCareClick={onCustomerCareClick}>
            <div className="flex flex-col gap-[22px]">
                {/* Form header with shared BusBox logo */}
                <div className="flex flex-col gap-3">
                    <PortalLogo />
                    <h2 className="text-[30px] leading-tight font-bold text-[#111827]">
                        Choose your account type
                    </h2>
                    <p className="text-[14px] leading-[22px] text-[#6B7280]">
                        Select how you want to sign in to BusBox.
                    </p>
                </div>

                {/* Account type choice cards */}
                <div className="flex flex-col gap-3">
                    {/* Option 1: Individual (highlighted in soft red tint like Figma) */}
                    <Link
                        to="/login/individual"
                        className="group flex w-full items-center gap-3.5 rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-4 py-3.5 transition-all hover:border-[#DC2626] hover:shadow-xs"
                    >
                        <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-[#FEF2F2]">
                            <img
                                src={illustrationAccount}
                                alt="Individual account"
                                className="h-[35px] w-[42px] object-contain"
                            />
                        </div>

                        <div className="flex flex-1 flex-col gap-0.5 text-left">
                            <span className="text-[16px] leading-[24px] font-bold text-[#111827]">
                                Individual
                            </span>
                            <span className="text-[13px] leading-[20px] text-[#6B7280]">
                                Sign in with your phone number.
                            </span>
                        </div>

                        <img
                            src={iconArrowRight}
                            alt=""
                            aria-hidden="true"
                            className="h-[19px] w-[19px] shrink-0 transition-transform group-hover:translate-x-0.5"
                        />
                    </Link>

                    {/* Option 2: Corporate Business */}
                    <Link
                        to="/login/corporate"
                        className="group flex w-full items-center gap-3.5 rounded-[12px] border border-[#E5E7EB] bg-white px-4 py-3.5 transition-all hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:shadow-xs"
                    >
                        <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-[#FEF2F2]">
                            <img
                                src={illustrationBusinessSm}
                                alt="Corporate Business account"
                                className="h-[35px] w-[42px] object-contain"
                            />
                        </div>

                        <div className="flex flex-1 flex-col gap-0.5 text-left">
                            <span className="text-[16px] leading-[24px] font-bold text-[#111827]">
                                Corporate Business
                            </span>
                            <span className="text-[13px] leading-[20px] text-[#6B7280]">
                                Sign in with a phone number or email.
                            </span>
                        </div>

                        <img
                            src={iconArrowRight}
                            alt=""
                            aria-hidden="true"
                            className="h-[19px] w-[19px] shrink-0 transition-transform group-hover:translate-x-0.5"
                        />
                    </Link>
                </div>

                {/* Shared Quick Track + Sign-Up footer */}
                <AuthCardFooter />
            </div>
        </AuthLayout>
    );
}