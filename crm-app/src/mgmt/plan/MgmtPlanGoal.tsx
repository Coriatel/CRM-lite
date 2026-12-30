import { useParams } from "react-router-dom";
import { Bidi } from "../system/MgmtSystemPage";
import { MgNotice } from "../MgState";
import { ActRow, KpiTable, PlanBack, WithPlan } from "./PlanParts";

export function MgmtPlanGoal() {
  const { goal } = useParams();
  return (
    <>
      <PlanBack />
      <WithPlan>
        {(p) => {
          const g = p.goals.find((x) => x.id === goal);
          if (!g) return <section className="mg-panel"><MgNotice empty="היעד הזה לא נמצא בתוכנית." /></section>;
          return (
            <div className="pl-col">
              <div className="mg-page-head"><div className="mg-head-text"><h1>{g.name}</h1><p className="pl-why"><Bidi t={g.why} /></p></div></div>
              {g.frame?.map((f) => (
                <section key={f.h}><h2 className="sy-sec">{f.h}</h2><ul className="mg-panel sy-rows">{f.items.map((t) => <li className="sy-row" key={t}><span><Bidi t={t} /></span></li>)}</ul></section>
              ))}
              <h2 className="sy-sec">המדדים <span className="sy-n">היום, והיעד לסוף כל רבעון</span></h2>
              <KpiTable p={p} ids={g.kpis} label={`המדדים של ${g.name}`} />
              {g.moves.map((m) => (
                <section key={m.name}><h2 className="sy-sec"><Bidi t={m.name} /></h2><ul className="mg-panel sy-rows">{m.acts.map((a) => <ActRow key={a.t} a={a} />)}</ul></section>
              ))}
            </div>
          );
        }}
      </WithPlan>
    </>
  );
}

export function MgmtPlanKpis() {
  return (
    <>
      <PlanBack />
      <WithPlan>
        {(p) => (
          <div className="pl-col">
            <div className="mg-page-head"><div className="mg-head-text"><h1>כל המדדים והיעדים</h1><p className="mg-sub">היום, והיעד לסוף כל רבעון ב־<bdi>{p.q_ends[0].slice(0, 4)}</bdi>. קו אומר שעוד לא נמדד, או שאין יעד לרבעון הזה.</p></div></div>
            {p.goals.map((g) => (
              <section key={g.id}><h2 className="sy-sec">{g.name}</h2><KpiTable p={p} ids={g.kpis} brief label={`המדדים של ${g.name}`} /></section>
            ))}
          </div>
        )}
      </WithPlan>
    </>
  );
}
