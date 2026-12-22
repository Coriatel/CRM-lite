import { NavLink } from "react-router-dom";
import { freshness } from "../format";

export const itemHref = (id: string) => `/m/system/item/${encodeURIComponent(id)}`;

// The page title and the sub-tabs of the System tab (mockup v4d). Only views that exist are listed.
export function SystemHead({ gen, nq }: { gen: string | null | undefined; nq?: number }) {
  const fresh = freshness(gen ?? null);
  return (
    <>
      <div className="mg-page-head">
        <div className="mg-head-text">
          <h1>מערכת</h1>
          {gen !== undefined && (
            <p className={fresh.stale ? "mg-sub mg-stale" : "mg-sub"} role="status">
              {fresh.label}
            </p>
          )}
        </div>
      </div>
      <nav className="sy-tabs" aria-label="תצוגות המערכת">
        <NavLink to="/m/system" end>תמונת מצב</NavLink>
        <NavLink to="/m/system/map">מפה</NavLink>
        <NavLink to="/m/system/all">
          <span className="sy-d">כל מה שיש במערכת</span>
          <span className="sy-m">כל מה שיש</span>
        </NavLink>
        <NavLink to="/m/system/storage">אחסון</NavLink>
        {nq !== undefined && (
          <NavLink to="/m/system/decide">
            <span className="sy-d">מחכה להחלטה שלך</span>
            <span className="sy-m">מחכה לך</span>
            {nq > 0 && <span className="mg-badge" aria-label={`${nq} פתוחות`}><bdi>{nq}</bdi></span>}
          </NavLink>
        )}
      </nav>
    </>
  );
}
