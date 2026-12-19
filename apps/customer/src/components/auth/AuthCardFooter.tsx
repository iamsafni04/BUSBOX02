// Reusable footer strip for Customer Login cards: Receiver Quick Track + Sign-Up link.
import { Link } from "react-router-dom";
import iconMapPin from "../../assets/auth/icon-map-pin.svg";

/**
 * Displays the Receiver Quick Track banner and "New to BusBox? Sign up" link
 * shown at the bottom of Customer Login, Individual Login, and Corporate Login.
 */
export function AuthCardFooter() {
    return (
        <div className="flex w-full flex-col gap-[22px]">
            {/* Receiver Quick Track shortcut bar */}
            <div className="flex w-full items-center justify-between rounded-[10px] border border-[#FEE2E2] bg-[#FEF2F2] px-3.5 py-3">
                <div className="flex items-center gap-2">
                    <img
                        src={iconMapPin}
                        alt=""
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0"
                    />
                    <span className="text-[12px] font-medium text-[#111827]">
                        Just receiving a parcel?
                    </span>
                </div>

                <Link
                    to="/live-tracking"
                    className="text-[12px] font-bold text-[#DC2626] transition-colors hover:text-[#B91C1C] hover:underline"
                >
                    Track by Booking ID →
                </Link>
            </div>

            {/* Sign-up navigation link */}
            <div className="flex w-full items-center justify-center gap-1.5 text-[13px]">
                <span className="font-normal text-[#6B7280]">New to BusBox?</span>
                <Link
                    to="/signup"
                    className="font-bold text-[#DC2626] transition-colors hover:text-[#B91C1C] hover:underline"
                >
                    Sign up
                </Link>
            </div>
        </div>
    );
}