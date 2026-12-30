import { Link } from "react-router-dom";
import { Bidi } from "../system/MgmtSystemPage";
import { ActRow, Measured, Num, WithPlan } from "./PlanParts";
import { allActs, dm, isOld, nextTarget, soon, today, type Kpi, type Plan } from "./plan";

const FIRST = 6;

function Target({ k, p }: { k: Kpi; p: Plan }) {
  const t = nextTarget(k, p.q_ends, today());
  return (
    <span className="pl-to">
      <span className="pl-from">{k.now == null ? "עוד לא נמדד" : <>היום <b><Num v={k.now} k={k} /></b></>}</span>
      {t && <span>יעד <b><Num v={t.v} k={k} /></b> עד <bdi>{dm(t.by)}</bdi></span>}
      {isOld(k, today()) && <span className="sy-s"><Measured k={k} /></span>}
    </span>
  );
}

function Body({ p }: { p: Plan }) {
  const day = today();
  const north = p.kpis[p.north];
  const next = nextTarget(north, p.q_ends, day);
  const now = soon(p, day);
  const acts = allActs(p);
  return (
    <>
      <div className="mg-page-head"><div className="mg-head-text"><p className="pl-kicker">{p.title}</p><h1><Bidi t={p.answer} /></h1><p className="mg-sub pl-lede"><Bidi t={p.lede} /></p></div></div>
      <section className="mg-panel pl-north" aria-label={north.name}>
        <p className="pl-nname">{north.name}</p>
        <p className="pl-nrow"><b className="pl-big">{north.now == null ? "–" : <Num v={north.now} k={north} />}</b>{next && <span className="pl-ngoal">היעד הקרוב: <b><Num v={next.v} k={north} /></b> עד <bdi>{dm(next.by)}</bdi></span>}</p>
        <p className="sy-s">{north.auto && <><Measured k={north} /> </>}{north.note && <><Bidi t={north.note} /> </>}<Bidi t={p.north_why} /></p>
      </section>
      <div className="sy-home">
        <div>
          <h2 className="sy-sec">מה עכשיו <span className="sy-n">שלושת השבועות הקרובים</span></h2>
          {now.length ? (
            <div className="mg-panel pl-pad">
              <ul className="sy-rows" aria-label="מה עכשיו">{now.slice(0, FIRST).map((a) => <ActRow key={a.goal.id + a.t} a={a} goal={a.goal} />)}</ul>
              {now.length > FIRST && (
                <details className="sy-fold pl-fold"><summary><span>עוד <bdi>{now.length - FIRST}</bdi> פעולות, עד <bdi>{dm(now[now.length - 1].by)}</bdi></span></summary>
                  <ul className="sy-rows">{now.slice(FIRST).map((a) => <ActRow key={a.goal.id + a.t} a={a} goal={a.goal} />)}</ul>
                </details>
              )}
            </div>
          ) : <p className="mg-panel pl-pad pl-none">אין פעולות פתוחות בשלושת השבועות הקרובים.</p>}
          {p.decisions.length > 0 && (
            <>
              <h2 className="sy-sec">מחכה להחלטה שלך</h2>
              <div className="mg-panel pl-pad">
                <ul className="sy-rows">{p.decisions.map((d) => <li className="sy-row" key={d.q}><span className="sy-t"><Bidi t={d.q} /></span><span className="sy-s">ההמלצה: <Bidi t={d.text} /></span></li>)}</ul>
                <a className="mg-btn pl-cta" href={p.review_url} target="_blank" rel="noreferrer">לענות בעמוד ההחלטות</a>
              </div>
            </>
          )}
          <h2 className="sy-sec">הדוחות המלאים</h2>
          <ul className="mg-panel sy-rows">{p.docs.map((d) => <li className="sy-row" key={d.id}><Link className="sy-link sy-go pl-all" to={`/m/plan/doc/${d.id}`}><span className="sy-t"><Bidi t={d.name} /></span></Link></li>)}</ul>
        </div>
        <div>
          <h2 className="sy-sec">היעדים <span className="sy-n sy-end">בוצעו <bdi>{acts.filter((a) => a.st === "done").length}</bdi> מתוך <bdi>{acts.length}</bdi> פעולות</span></h2>
          <ul className="mg-panel sy-rows" aria-label="היעדים">
            {p.goals.map((g) => (
              <li className="sy-row" key={g.id}>
                <Link className="sy-link sy-go" to={`/m/plan/${g.id}`}>
                  <span className="sy-t">{g.name}</span>
                  <span className="sy-s">{p.kpis[g.kpis[0]].name}</span>
                  <Target k={p.kpis[g.kpis[0]]} p={p} />
                </Link>
              </li>
            ))}
            <li className="sy-row"><Link className="sy-link sy-go pl-all" to="/m/plan/kpis"><span className="sy-t">כל המדדים והיעדים במסך אחד</span></Link></li>
          </ul>
          <h2 className="sy-sec">השלבים, אחד אחרי השני</h2>
          <div className="mg-panel pl-pad">
            <ol className="sy-rows">
              {p.ladder.map((s, i) => (
                <li className="sy-row" key={s.name}>
                  <span className="sy-t"><bdi>{i + 1}</bdi>. {s.name}</span>
                  <span className="pl-meta"><span className="pl-by"><Bidi t={s.when} /></span><span><Bidi t={s.for} /></span></span>
                  <span className="sy-s"><Bidi t={s.what} /></span>
                  <span className="sy-s"><b className="pl-gate">נפתח רק אם:</b> <Bidi t={s.gate} /></span>
                </li>
              ))}
            </ol>
            <p className="sy-s pl-foot"><Bidi t={p.ladder_rule} /></p>
          </div>
          <h2 className="sy-sec">מתי עוצרים</h2>
          <ul className="mg-panel sy-rows">{p.stop.map((s) => <li className="sy-row" key={s}><span><Bidi t={s} /></span></li>)}</ul>
        </div>
      </div>
    </>
  );
}

export const MgmtPlanPage = () => <WithPlan>{(p) => <Body p={p} />}</WithPlan>;
