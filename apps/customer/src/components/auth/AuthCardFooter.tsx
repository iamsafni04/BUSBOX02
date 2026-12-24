// Reusable footer displayed at the bottom
import { Link } from "react-router-dom";
import mapPinIcon from "../../assets/auth/icon-map-pin.svg";

// shortcut for parcel receivers and create a new account.
export function AuthCardFooter() {
  return (
    <div className="space-y-5">
      {/*  parcel receivers who don't need to sign in */}
      <div className="flex items-center justify-between rounded-xl border border-[#FEE2E2] bg-[#FEF2F2] px-3.5 py-3">
        <div className="flex items-center gap-2">
          <img src={mapPinIcon} alt="" className="h-4 w-4 shrink-0" />
          <span className="text-xs font-medium text-[#111827]">
            Just receiving a parcel?
          </span>
        </div>

        <Link
          to="/live-tracking"
          className="text-xs font-bold text-[#DC2626] hover:text-[#B91C1C] hover:underline"
        >
          Track by Booking ID →
        </Link>
      </div>

      <p className="text-center text-xs text-[#6B7280]">
        New to BusBox?{" "}
        <Link to="/signup" className="font-bold text-[#DC2626] hover:underline">
          Sign up
        </Link>
      </p>
    </div>
  );
}