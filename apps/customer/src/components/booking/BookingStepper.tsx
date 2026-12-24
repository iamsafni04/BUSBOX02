// 3-step progress bar shown at the top of New Parcel Booking.

type Props = {
  currentStep: 1 | 2 | 3;
};

// Step titles for the 3 booking steps.
const steps = [
  { num: 1, label: "Sender & receiver" },
  { num: 2, label: "Route" },
  { num: 3, label: "Parcel specifications" },
];

// Shows which booking step is done, active, or coming up.
export function BookingStepper({ currentStep }: Props) {
  return (
    <div className="grid grid-cols-1 gap-2 rounded-2xl border border-[#E5E7EB] bg-white p-2 sm:grid-cols-3">
      {steps.map((step) => {
        const isActive = step.num === currentStep;
        const isDone = step.num < currentStep;

        return (
          <div
            key={step.num}
            className={`flex items-center gap-3 rounded-xl px-4 py-2.5 ${
              isActive ? "bg-[#FEF2F2]" : ""
            }`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                isActive || isDone
                  ? "bg-[#DC2626] text-white"
                  : "border border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280]"
              }`}
            >
              {step.num}
            </span>
            <span
              className={`text-sm ${
                isActive
                  ? "font-bold text-[#DC2626]"
                  : isDone
                    ? "font-semibold text-[#111827]"
                    : "font-medium text-[#6B7280]"
              }`}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}