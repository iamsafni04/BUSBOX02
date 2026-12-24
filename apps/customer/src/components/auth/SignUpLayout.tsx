// Shared multi-step Sign-Up layout -red-5 steps
import type { ReactNode } from "react";
import { CustomerCareButton } from "@busbox/ui";
import busboxLogoBadge from "../../assets/auth/busbox-logo-badge.png";
import iconStepCheck from "../../assets/auth/icon-step-check.svg";

// Step names for Individual sign-up.
export const INDIVIDUAL_SIGNUP_STEPS = [
  "Account type",
  "Personal details",
  "Identity verification",
  "Password & terms",
  "Phone verification",
];

// Step names for Corporate sign-up.
export const CORPORATE_SIGNUP_STEPS = [
  "Account type",
  "Corporate details",
  "Business registration",
  "Password & terms",
  "Email verification",
];

// inputs or content needed by signup layout(current step,sidebar,form)
interface SignUpLayoutProps {
  currentStep: number;
  steps?: string[];
  guideTitle: string;
  guideSubtitle?: string;
  children: ReactNode;
  onCustomerCareClick?: () => void;
}

// Renders the red step-tracker sidebar on the left and signup card onright
export function SignUpLayout({
  currentStep,
  steps = INDIVIDUAL_SIGNUP_STEPS,
  guideTitle,
  guideSubtitle,
  children,
  onCustomerCareClick,
}: SignUpLayoutProps) {
  return (
    <div className="flex min-h-screen w-full bg-[#F9FAFB]">
      {/* Left red Sign-Up guide sidebar  and step progress */}
      <aside className="hidden w-[484px] shrink-0 flex-col justify-between bg-[#DC2626] px-[52px] py-12 text-white lg:flex">
        
        <div className="flex items-center gap-2.5">
          <div className="h-[42px] w-[42px] shrink-0 overflow-hidden rounded-[10px]">
            <img
              src={busboxLogoBadge}
              alt="BusBox emblem"
              className="h-full w-full object-cover"
            />
          </div>
          <span className="text-[22px] leading-[31px] font-extrabold tracking-[-0.4px] text-white">
            BusBox
          </span>
        </div>

        {/* Step heading and 5-step list */}
        <div className="my-auto flex flex-col gap-8 py-6">
          <div className="flex flex-col gap-3">
            <span className="text-[12px] leading-[18px] font-bold tracking-wide text-white uppercase">
              CUSTOMER SIGNUP
            </span>
            <h1 className="text-[37px] leading-[45px] font-extrabold text-white">
              {guideTitle}
            </h1>
            {guideSubtitle ? (
              <p className="text-[14px] leading-[23px] font-medium text-white/95">
                {guideSubtitle}
              </p>
            ) : null}
          </div>

          {/* Shows completed, current, and upcoming steps */}
          <ol className="flex flex-col gap-2">
            {steps.map((label, index) => {
              const stepNumber = index + 1;
              const isCompleted = stepNumber < currentStep;
              const isActive = stepNumber === currentStep;

              return (
                <li
                  key={label}
                  className={`flex items-center gap-3 rounded-[9px] px-2.5 py-2 transition-colors ${
                    isActive ? "bg-white" : ""
                  }`}
                >
                  {/* Circle shows a check if done, or the step number */}
                  <span
                    className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      isActive
                        ? "bg-[#DC2626] text-white"
                        : "border border-[#FECACA] text-white"
                    }`}
                  >
                    {isCompleted ? (
                      <img
                        src={iconStepCheck}
                        alt="Completed"
                        className="h-[15px] w-[15px]"
                      />
                    ) : (
                      stepNumber
                    )}
                  </span>

                  <span
                    className={`text-[13px] leading-[20px] ${
                      isActive
                        ? "font-bold text-[#B91C1C]"
                        : "font-medium text-white"
                    }`}
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Bottom copyright text */}
        <p className="text-[12px] leading-[18px] font-medium text-white">
          © 2026 BusBox Sri Lanka
        </p>
      </aside>

      {/* Rightt canvas  white signup card */}
      <main className="flex flex-1 items-center justify-center bg-[#F9FAFB] p-6 sm:p-10">
        <div className="w-full max-w-[600px] rounded-[16px] border border-[#E5E7EB] bg-white p-8 shadow-[0_12px_32px_0_rgba(15,23,38,0.06)]">
          {children}
        </div>
      </main>

      {/*  Customer Care button*/}
      <CustomerCareButton onClick={onCustomerCareClick} />
    </div>
  );
}