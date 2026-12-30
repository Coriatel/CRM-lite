import { Suspense, useEffect, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Inbox, Users, CheckSquare, Heart, Activity, Flag, Megaphone } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { MgLoading } from "./MgState";
import { systemAvailable } from "./system/systemApi";
import "./mgmt.css";

// Only screens that exist are listed: a nav item never leads nowhere.
export const MG_NAV = [
  { to: "/m/today", label: "היום", short: "היום", Icon: Inbox },
  { to: "/m/people", label: "אנשי קשר", short: "אנשים", Icon: Users },
  { to: "/m/tasks", label: "משימות", short: "משימות", Icon: CheckSquare },
  { to: "/m/donors", label: "תורמים", short: "תורמים", Icon: Heart },
];
// Shown only when the owner-only API answers this session (the server is the gate; this only hides the tabs).
export const MG_PLAN = { to: "/m/plan", label: "תוכנית 2027", short: "תוכנית", Icon: Flag };
export const MG_DIST = { to: "/m/distribution", label: "הפצה", short: "הפצה", Icon: Megaphone };
export const MG_SYSTEM = { to: "/m/system", label: "מערכת", short: "מערכת", Icon: Activity };

export function MgmtShell() {
  const { user } = useAuth();
  const name = user?.displayName || user?.email || "";
  const [system, setSystem] = useState(false);
  useEffect(() => {
    let cancelled = false;
    systemAvailable().then((ok) => !cancelled && setSystem(ok !== null));
    return () => {
      cancelled = true;
    };
  }, []);
  const nav = system ? [...MG_NAV, MG_DIST, MG_PLAN, MG_SYSTEM] : MG_NAV;
  return (
    <div className="mg">
      <header className="mg-topbar">
        <Link className="mg-brand" to="/m/today" aria-label="מרכז נשמה">
          <img src="/mgmt/client-mark.png" alt="מרכז נשמה" />
        </Link>
        <span className="mg-area-name">מרחב הניהול</span>
        <span className="mg-spacer" />
        <span className="mg-me">
          <span className="mg-me-name">{name}</span>
          <span className="mg-avatar" aria-hidden="true">
            {name.charAt(0)}
          </span>
        </span>
      </header>
      <div className="mg-layout">
        <nav className="mg-rail" aria-label="ניווט ניהול">
          <div className="mg-rail-inner">
            {nav.map(({ to, label, Icon }) => (
              <NavLink key={to} to={to} className="mg-nav">
                <Icon aria-hidden="true" />
                {label}
              </NavLink>
            ))}
            <div className="mg-rail-sep" />
            <Link className="mg-nav" to="/">
              למסכים הקודמים
            </Link>
          </div>
        </nav>
        <main id="main-content">
          <Suspense fallback={<MgLoading />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <nav className="mg-tabbar" aria-label="ניווט ניהול">
        {nav.map(({ to, short, Icon }) => (
          <NavLink key={to} to={to}>
            <Icon aria-hidden="true" />
            {short}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
