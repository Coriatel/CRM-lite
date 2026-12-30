import { Link } from "react-router-dom";
import { Bidi } from "../system/MgmtSystemPage";
import { answer, lastDay, listNote, path, planned, published, shift, type Dist, type Step } from "./distribution";
import { Head, ListNote, N, SentTo, Where, WithDist, titleOf } from "./DistParts";

const FIRST = 5;

function StepRow({ s, max }: { s: Step; max: number }) {
  return (
    <li className={s.stop ? "di-row di-stop" : "di-row"}>
      <span className="di-t">{s.name}</span>
      {s.v == null ? <span className="di-none">{s.none}</span> : <b className="di-n"><N v={s.v} /></b>}
      {(s.stop || s.notes.length > 0) && <span className="di-s">{s.stop && <b>{s.stop}</b>}{s.notes.map((n) => <span key={n}><Bidi t={n} /></span>)}</span>}
      {!!s.v && <span className="di-bar" aria-hidden="true"><i style={{ inlineSize: `${Math.max(1, (s.v / max) * 100)}%` }} /></span>}
    </li>
  );
}

function Body({ d }: { d: Dist }) {
  const steps = path(d);
  const max = Math.max(1, ...steps.map((s) => s.v ?? 0));
  const out = published(d);
  // A post nobody can count (the WhatsApp channel) says nothing here; it stays in the full list.
  const recent = out.filter((o) => o.seen != null && o.day > shift(lastDay(d), -28)).slice(0, FIRST);
  const next = planned(d, "").length;
  return (
    <>
      <Head d={d} title={answer(d)} week />
      <div className="sy-home">
        <div>
          <h2 className="sy-sec">הדרך מהפרסום לשיעור</h2>
          <ol className="mg-panel di-rows" aria-label="הדרך מהפרסום לשיעור">{steps.map((s) => <StepRow key={s.id} s={s} max={max} />)}</ol>
        </div>
        <div>
          <h2 className="sy-sec">מה יצא</h2>
          <ListNote t={listNote(d)} />
          {recent.length ? (
            <ul className="mg-panel di-rows" aria-label="מה יצא">
              {recent.map((o) => (
                <li className="di-row" key={o.key}>
                  <span className="di-t"><Bidi t={titleOf(o)} /></span>
                  <b className="di-n"><N v={o.seen!} /></b>
                  <span className="di-s"><span><Where o={o} /><SentTo o={o} /></span></span>
                  <span className="di-u">{o.unit}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mg-panel pl-pad pl-none">לא נספר שום פרסום ב־<bdi>28</bdi> הימים האחרונים.</p>}
          <h2 className="sy-sec">עוד</h2>
          <ul className="mg-panel sy-rows">
            {([["items", "כל הפרסומים", out.length], ["planned", "מה מתוכנן", next], ["channels", "מאיזה ערוץ באים", null], ["missing", "מה עוד לא נמדד", d.not_measured.length]] as const).map(([to, name, n]) => (
              <li className="sy-row" key={to}><Link className="sy-link sy-go pl-all" to={`/m/distribution/${to}`}><span className="sy-t">{name}{n != null && <span className="sy-n"> <bdi>{n}</bdi></span>}</span></Link></li>
            ))}
            <li className="sy-row"><Link className="sy-link sy-go pl-all" to="/m/plan/kpis"><span className="sy-t">היעדים לשנה</span></Link></li>
          </ul>
        </div>
      </div>
    </>
  );
}

export const MgmtDistribution = () => <WithDist>{(d) => <Body d={d} />}</WithDist>;
