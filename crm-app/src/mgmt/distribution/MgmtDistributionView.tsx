import { useParams } from "react-router-dom";
import { Bidi } from "../system/MgmtSystemPage";
import { MgNotice } from "../MgState";
import { dm, today } from "../plan/plan";
import { CHANNEL, channels, dayOf, lastDay, listNote, planned, published, shift, type Dist, type Out } from "./distribution";
import { DistBack, Head, ListNote, N, SentTo, Where, WithDist, titleOf } from "./DistParts";

const Unknown = ({ t = "לא ידוע" }: { t?: string }) => <span className="di-unk">{t}</span>;
const Cell = ({ v, name }: { v: number | null; name: string }) => <span className="di-cell">{v == null ? <Unknown /> : <b><N v={v} /></b>}<span>{name}</span></span>;

function ItemRow({ o }: { o: Out }) {
  const split = o.parts.length > 1;
  return (
    <li className="sy-row">
      <span className="sy-t"><Bidi t={titleOf(o)} /></span>
      <span className="sy-s"><Where o={o} /><SentTo o={o} /></span>
      <span className="di-cells"><Cell v={o.seen} name={o.unit} /><Cell v={o.entry} name="נכנסו" /><Cell v={o.lesson} name="התחילו שיעור" /></span>
      {split && <span className="sy-s">{o.parts.map((p) => `${CHANNEL[p.channel] ?? p.channel} ${p.n ?? "לא נמדד"}`).join(", ")}</span>}
      {o.parts.some((p) => p.link) && <span className="di-links">{o.parts.filter((p) => p.link).map((p) => <a key={p.channel} href={p.link!} target="_blank" rel="noreferrer">לפתוח ב{CHANNEL[p.channel] ?? p.channel}</a>)}</span>}
    </li>
  );
}

function Items({ d }: { d: Dist }) {
  const all = published(d), week = shift(lastDay(d), -6), month = shift(lastDay(d), -27);
  const parts: [string, Out[]][] = [["השבוע", all.filter((o) => o.day >= week)], ["לפני כן, עד 28 ימים", all.filter((o) => o.day < week && o.day >= month)]];
  const old = all.filter((o) => o.day < month);
  return (
    <>
      <Head d={d} title="כל הפרסומים" />
      <div className="pl-col">
        <ListNote t={listNote(d)} />
        <p className="sy-s di-lede">״לא ידוע״ בכניסות: הקישור בפרסום לא היה מסומן, ולכן אי אפשר לדעת מי הגיע ממנו.</p>
        {parts.map(([h, a]) => a.length > 0 && <section key={h}><h2 className="sy-sec"><span><Bidi t={h} /></span></h2><ul className="mg-panel sy-rows" aria-label={h}>{a.map((o) => <ItemRow key={o.key} o={o} />)}</ul></section>)}
        {old.length > 0 && <details className="mg-panel sy-fold di-old"><summary><span>ישנים יותר <span className="sy-n"><bdi>{old.length}</bdi></span></span></summary><ul className="sy-rows">{old.map((o) => <ItemRow key={o.key} o={o} />)}</ul></details>}
      </div>
    </>
  );
}

const WEEKDAY = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
function when(day: string) {
  const t = today();
  if (day === t) return "היום";
  if (day === shift(t, 1)) return "מחר";
  return day > t && day <= shift(t, 6) ? `יום ${WEEKDAY[new Date(`${day}T12:00:00`).getDay()]}` : "";
}

function Next({ d }: { d: Dist }) {
  const now = new Date();
  const rows = planned(d, `${today(now)}T${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`);
  return (
    <>
      <Head d={d} title="מה מתוכנן" />
      <ListNote t={listNote(d)} />
      {rows.length ? (
        <ul className="mg-panel sy-rows pl-col" aria-label="מה מתוכנן">
          {rows.map((r) => (
            <li className="sy-row" key={r.key}>
              <span className="di-next"><span className="sy-t"><Bidi t={r.title} /></span><b>{when(dayOf(r.at))} <bdi>{dm(dayOf(r.at))}</bdi></b></span>
              {r.parts.map((p) => (
                <span className="di-plan" key={p.channel}>
                  <span>{CHANNEL[p.channel] ?? p.channel} <bdi>{p.at.slice(11, 16)}</bdi></span>
                  {p.late ? <b className="pl-late">השעה עברה, לא ידוע אם יצא</b> : <span>{p.status}</span>}
                </span>
              ))}
            </li>
          ))}
        </ul>
      ) : <p className="mg-panel pl-pad pl-none">עוד לא תוכנן פרסום.</p>}
    </>
  );
}

function Channels({ d }: { d: Dist }) {
  const rows = channels(d);
  const all = (k: "entry" | "lesson") => rows.reduce((n, r) => n + (r[k] ?? 0), 0);
  const cell = (v: number | null, none?: string) => (v == null ? <Unknown t={none} /> : <b><N v={v} /></b>);
  const grow: [string, number | null | undefined, string][] = [
    ["עוקבים בפייסבוק", d.facebook?.d7?.followers, d.facebook?.d7?.new_follows == null ? "" : `השבוע נוספו ${d.facebook.d7.new_follows}`],
    ["מנויים ביוטיוב", d.youtube?.subscribers, ""],
    ["עוקבים בערוץ הוואטסאפ", d.plan?.channel?.now, d.plan?.channel?.target ? `יעד ${d.plan.channel.target}${d.plan.channel.target_by ? ` עד ${dm(d.plan.channel.target_by)}` : ""}` : ""],
  ];
  return (
    <>
      <Head d={d} title="מאיזה ערוץ באים" week />
      <div className="pl-col">
        <table className="mg-panel di-table" aria-label="מאיזה ערוץ באים">
          <thead><tr><th scope="col">ערוץ</th><th scope="col">ראו</th><th scope="col">נכנסו</th><th scope="col">התחילו שיעור</th></tr></thead>
          <tbody>
            {rows.map((r) => <tr key={r.id}><th scope="row">{r.name}</th><td>{cell(r.seen, r.none)}{r.unit && r.seen != null && <span className="sy-s"> {r.unit}</span>}</td><td>{cell(r.entry)}</td><td>{cell(r.lesson)}</td></tr>)}
            <tr className="di-sum"><th scope="row">סך הכול</th><td /><td>{cell(d.nekuda?.d7 ? all("entry") : null)}</td><td>{cell(d.nekuda?.d7 ? all("lesson") : null)}</td></tr>
          </tbody>
        </table>
        <h2 className="sy-sec">איזה ערוץ גדל</h2>
        <ul className="mg-panel di-rows" aria-label="איזה ערוץ גדל">
          {grow.map(([name, v, note]) => <li className="di-row" key={name}><span className="di-t">{name}</span>{v == null ? <span className="di-none">לא ידוע</span> : <b className="di-n"><N v={v} /></b>}{note && <span className="di-s"><span><Bidi t={note} /></span></span>}</li>)}
        </ul>
      </div>
    </>
  );
}

const Missing = ({ d }: { d: Dist }) => (
  <>
    <Head d={d} title="מה עוד לא נמדד" />
    <ul className="mg-panel sy-rows pl-col">{d.not_measured.map((g) => <li className="sy-row" key={g.id}><span className="sy-t"><Bidi t={g.what} /></span><span className="sy-s"><Bidi t={g.fix} /></span></li>)}</ul>
  </>
);

const VIEWS = new Map<string, (p: { d: Dist }) => JSX.Element>([["items", Items], ["planned", Next], ["channels", Channels], ["missing", Missing]]);

export function MgmtDistributionView() {
  const { view = "" } = useParams();
  const View = VIEWS.get(view);
  return <><DistBack />{View ? <WithDist>{(d) => <View d={d} />}</WithDist> : <section className="mg-panel"><MgNotice empty="אין מסך כזה." /></section>}</>;
}
