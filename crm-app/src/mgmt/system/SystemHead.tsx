import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { freshness } from "../format";

export const itemHref = (id: string) => `/m/system/item/${encodeURIComponent(id)}`;

// The page title and the sub-tabs of the System tab (mockup v4d). A view that answers a question puts the answer in the title. Only views that exist are listed.
export function SystemHead({ gen, nq, answer, sub }: { gen: string | null | undefined; nq?: number; answer?: ReactNode; sub?: ReactNode }) {
  const fresh = freshness(gen ?? null);
  return (
    <>
      <div className="mg-page-head">
        <div className="mg-head-text">
          <h1>{answer ?? "מערכת"}</h1>
          {gen !== undefined && (
            <p className={fresh.stale ? "mg-sub mg-stale" : "mg-sub"} role="status">
              {fresh.stale ? fresh.label : (sub ?? fresh.label)}
            </p>
          )}
        </div>
      </div>
      <nav className="sy-tabs" aria-label="תצוגות המערכת">
        <NavLink to="/m/system" end>
          <span className="sy-d">תמונת מצב</span>
          <span className="sy-m">מצב</span>
        </NavLink>
        <NavLink to="/m/system/map">מסלולים</NavLink>
        <NavLink to="/m/system/all">
          <span className="sy-d">כל מה שיש במערכת</span>
          <span className="sy-m">הכול</span>
        </NavLink>
        {nq !== undefined && (
          <NavLink to="/m/system/decide">
            <span className="sy-d">מחכה להחלטה שלך</span>
            <span className="sy-m">מחכה לך</span>
            {nq > 0 && <span className="mg-badge" aria-label={`${nq} פתוחות`}><bdi>{nq}</bdi></span>}
          </NavLink>
        )}
        <NavLink to="/m/system/storage">אחסון</NavLink>
      </nav>
    </>
  );
}
