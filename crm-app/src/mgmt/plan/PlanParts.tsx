import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Bidi } from "../system/MgmtSystemPage";
import { MgLoading, MgNotice } from "../MgState";
import type { Loaded } from "../useLoad";
import { dm, isLate, isOld, num, today, usePlan, type Act, type Kpi, type Plan } from "./plan";
import "../system/system.css";
import "./plan.css";

/** Loads the plan once per screen and draws the three non-data states the same way everywhere. */
export function WithPlan({ children }: { children: (p: Plan) => ReactNode }) {
  const st: Loaded<Plan> = usePlan();
  if (st.error != null) return <section className="mg-panel"><MgNotice error={st.error} onRetry={st.reload} /></section>;
  return st.data ? <>{children(st.data)}</> : <MgLoading />;
}

export const PlanBack = () => <Link className="sy-backlink" to="/m/plan"><span aria-hidden="true">›</span> לתוכנית 2027</Link>;

const MONTH = ["ינו׳", "פבר׳", "מרץ", "אפר׳", "מאי", "יוני", "יולי", "אוג׳", "ספט׳", "אוק׳", "נוב׳", "דצמ׳"];

/** A number with its unit. The shekel sign stays outside the isolated run, so it reads after the number in Hebrew. */
export const Num = ({ v, k }: { v: number; k: Kpi }) => <><bdi>{num(v, k)}</bdi>{k.unit === "₪" && "\u00a0₪"}</>;

export const Measured = ({ k }: { k: Kpi }) => <>נמדד לאחרונה ב־<bdi>{dm(k.at)}</bdi>.</>;

/** One line of numbers per measure: today, then the target for the end of each quarter. */
export function KpiTable({ p, ids, brief, label }: { p: Plan; ids: string[]; brief?: boolean; label: string }) {
  const cell = (v: number | null, k: Kpi, none: string) => (v == null ? <span aria-label={none}>–</span> : <bdi>{num(v, k)}</bdi>);
  return (
    <table className="mg-panel pl-kpi" aria-label={label}>
      <thead>
        <tr><th scope="col">היום</th>{p.q_ends.map((e) => <th scope="col" key={e}><span className="mg-sr-only">יעד לסוף </span>{MONTH[+e.slice(5, 7) - 1]}</th>)}</tr>
      </thead>
      {ids.map((id) => {
        const k = p.kpis[id];
        return (
          <tbody key={id}>
            <tr className="pl-kn"><th scope="rowgroup" colSpan={5}><Bidi t={k.name} />{k.unit === "₪" && ", בשקלים"}</th></tr>
            <tr className="pl-kv"><td className="pl-now">{cell(k.now, k, "עוד לא נמדד")}</td>{k.q.map((v, i) => <td key={p.q_ends[i]}>{cell(v, k, "אין יעד")}</td>)}</tr>
            {brief && isOld(k, today()) && <tr className="pl-kh"><td colSpan={5}><Measured k={k} /></td></tr>}
            {!brief && (
              <tr className="pl-kh"><td colSpan={5}>
                {k.note && <><Bidi t={k.note} /> </>}<Bidi t={k.how} /> {k.auto ? <>נמדד לבד, לאחרונה ב־<bdi>{dm(k.at)}</bdi>.</> : k.now != null && <>עודכן ב־<bdi>{dm(k.at)}</bdi>.</>}
              </td></tr>
            )}
          </tbody>
        );
      })}
    </table>
  );
}

export function ActRow({ a, goal }: { a: Act; goal?: { id: string; name: string } }) {
  const late = isLate(a, today());
  return (
    <li className="sy-row">
      <span className="sy-t"><Bidi t={a.t} /></span>
      <span className="pl-meta">
        {a.st === "done" ? <span className="sy-st sy-st-ok">בוצע</span> : <span className={late ? "pl-late" : "pl-by"}>{late ? "היה צריך להיות עד " : "עד "}<bdi>{dm(a.by)}</bdi></span>}
        <span>{a.who}</span>
        {a.tag && a.st !== "done" && <span className="sy-needs"><Bidi t={a.tag} /></span>}
      </span>
      {goal ? <span className="sy-s">חלק מהיעד <Link to={`/m/plan/${goal.id}`}>{goal.name}</Link></span> : <span className="sy-s">הצליח אם: <Bidi t={a.done} /></span>}
    </li>
  );
}
