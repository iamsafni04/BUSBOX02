// Routes the operator between public forms and the signed-in workspace.
import { useState, type ReactNode } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import {
  Bus,
  CalendarDays,
  CircleCheck,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Plus,
  Settings,
  TriangleAlert,
  Users,
  type LucideIcon,
} from "lucide-react";
import { CustomerCareButton, PortalLogo } from "@busbox/ui";
import { BusForgotPasswordPage } from "./pages/BusForgotPasswordPage";
import { Auth } from "./Auth";
import { screens } from "./screens";
import { logout } from "./services/account";
import { Network } from "./Network";
import { Conductors, StaffPortal } from "./Conductors";
import { Dispatch } from "./Dispatch";
import { Operations } from "./Operations";
import { profile } from "./services/fleet";
import { Fleet } from "./Fleet";
import { PublicNetwork } from "./PublicNetwork";
import { LiveFleet } from "./LiveFleet";
import { LiveDispatch, dispatchPaths } from "./LiveDispatch";
import { live, session, signOut, training } from "./services/backend";

// Reset form drafts when a different vehicle or route opens.
function Page() {
  const { pathname, search } = useLocation();
  if (live && ["/conductors","/conductors/add","/conductors/register"].includes(pathname)) return <StaffPortal key={pathname+search}/>;
  if (live && dispatchPaths.includes(pathname)) return <LiveDispatch key={pathname + search} />;
  if (live) return <LiveFleet key={pathname + search} />;
  if (/^\/(buses|availability|schedules|routes)/.test(pathname))
    return <Fleet key={pathname + search} />;
  if (pathname.startsWith("/conductors")) return <Conductors key={pathname} />;
  if (pathname.startsWith("/assignments"))
    return <Dispatch key={pathname + search} />;
  if (/^\/(breakdown|maintenance|settings)/.test(pathname))
    return <Operations />;
  return <Network key={pathname} />;
}

const menu: [string, LucideIcon][] = [
  ["/dashboard", LayoutDashboard],
  ["/buses", Bus],
  ["/schedules", CalendarDays],
  ["/availability", CircleCheck],
  ["/conductors", Users],
  ["/routes", MapPin],
  ["/assignments", Bus],
  ["/duty", Bus],
  ["/monitoring", MapPin],
  ["/breakdown", TriangleAlert],
  ["/maintenance", Bus],
  ["/settings", Settings],
];

// Compose the shared logo and support control with the expandable fleet menu.
function Workspace({ children }: { children: ReactNode }) {
  const { pathname, state } = useLocation();
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState("");
  const [title, subtitle] = screens[pathname];
  const fleet = /^\/(buses|availability|schedules)/.test(pathname);
  if (live ? !session() : !localStorage.getItem("bus-demo") && !sessionStorage.getItem("bus-demo"))
    return <Navigate to="/login" replace />;
  if(live && session()?.admin && !["/buses","/buses/details","/buses/register"].includes(pathname))return <Navigate to="/buses" replace/>;
  if (live && ![...dispatchPaths, "/conductors/add", "/conductors/register", "/buses", "/buses/register", "/buses/details", "/routes", "/routes/details", "/schedules"].includes(pathname))
    return <Navigate to="/buses" replace />;
  return (
    <div className="workspace">
      <aside className={open ? "opened" : ""}>
        <PortalLogo />
        <small>MAIN MENU</small>
        {menu.map(([path, Icon]) => {
          if(live && session()?.admin && path!=="/buses")return null;
          if (live && ![...dispatchPaths, "/buses", "/routes", "/schedules"].includes(path)) return null;
          const nested = path === "/availability" || path === "/schedules";
          if (nested && !fleet) return null;
          const active =
            pathname.split("/")[1] === path.slice(1) ||
            (path === "/buses" && fleet);
          return (
            <Link
              key={path}
              to={path}
              aria-current={active ? "page" : undefined}
              className={nested ? "nested" : ""}
              onClick={() => setOpen(false)}
            >
              <Icon size={20} />
              {path === "/settings" ? "Settings" : screens[path][0]}
            </Link>
          );
        })}
        <footer>
          <b>{live ? "BO" : "MA"}</b>
          <div>
            {session()?.admin ? "Fleet admin" : training ? "Practice depot" : live ? session()?.company || "BusBox" : profile.name}
            <p>{training ? "Sample data" : "Bus Operator"}</p>
          </div>
          <Link aria-label="Sign out" to="/login" onClick={live ? signOut : logout}>
            <LogOut size={18} />
          </Link>
        </footer>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="row">
          <button
            className="lg:hidden"
            aria-label="Menu"
            onClick={() => setOpen(!open)}
          >
            <Menu />
          </button>
          <div className="mr-auto">
            <h2>{title}</h2>
            <p>{live && pathname === "/dashboard" ? "Fleet overview · Sri Lanka" : subtitle}</p>
          </div>
          <button
            aria-label="Notifications"
            onClick={() => setDialog(live ? "Notifications are not connected." : "Breakdown BR-014 reported in Dambulla.")}
          >
            <img src="/notification.svg" alt="" />
          </button>
          <button
            aria-label="Complaints"
            onClick={() => setDialog(live ? "Complaints are not connected." : "No open complaints.")}
          >
            <img src="/complaint.svg" alt="" />
          </button>
              <Link className="soft" to="/breakdown">
                <TriangleAlert />
                Breakdown
              </Link>
              <Link className="soft" to="/buses/register">
                <Bus />
                Add Bus
              </Link>
              <Link className="primary" to="/assignments/new">
                <Plus />
                Assign Trip
              </Link>
        </header>
        <main>
          {typeof state === "string" && <p role="status">{state}</p>}
          {children}
        </main>
      </div>
      <CustomerCareButton
        onClick={() =>
          setDialog(
            live ? "Contact the team administrator for assistance." : "Customer Care • Demo mode. For a vehicle incident, open Breakdown.",
          )
        }
      />
      {dialog && (
        <dialog
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          onClose={() => setDialog("")}
        >
          <h2>BusBox</h2>
          <p>{dialog}</p>
          <button className="primary" onClick={() => setDialog("")}>
            Close
          </button>
        </dialog>
      )}
    </div>
  );
}

// Generate routes from one list so the header and URL always agree.
export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {live && <Route path="/network" element={<PublicNetwork/>}/>}
        {Object.keys(screens).map((path, index) => (
          <Route
            key={path}
            path={path}
            element={
              live && !training && path === "/forgot-password" ? (
                <BusForgotPasswordPage onBackToLogin={()=>location.assign("/login")}
                  onCustomerCare={()=>alert("Contact your depot administrator for access.")}/>
              ) : live && index > 0 && index < 4 ? <Navigate to="/login" replace /> : index < 4 ? (
                <Auth key={path} />
              ) : (
                <Workspace>
                  <Page />
                </Workspace>
              )
            }
          />
        ))}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
