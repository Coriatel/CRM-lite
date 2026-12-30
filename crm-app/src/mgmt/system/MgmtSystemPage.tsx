import { Fragment, useMemo } from "react";
import { useLoad } from "../useLoad";
import { MgLoading, MgNotice } from "../MgState";
import { Link } from "react-router-dom";
import { itemHref, SystemHead } from "./SystemHead";
import { openQs, qConsequence, qCount } from "./questions";
import { getSystem, type CiCard, type SystemChange, type SystemMap, type SystemNode } from "./systemApi";
import { buildModel, chapters, consequence, dayChanges, daysBetween, homeLists, isOld, isProblem, lastGood, nodeStatus, saidNow, stateWord, title, when, whose, W, type Model, type StatusK } from "./model";
import { buildServices, headline, outcomesOf, svcOf, type Services } from "./services";
import "./system.css";

/** The status as a dot in a list's own column. The word is always there for a screen reader, and in sight whenever it is not "works". */
export const Dot = ({ k, w }: { k: StatusK; w?: string }) => <span className={`sy-dot sy-dot-${k}`}>{w !== "" && <span className="sr-only">{w ?? W[k]}. </span>}</span>;
export const St = ({ k }: { k: StatusK }) => <span className={`sy-st sy-st-${k}`}>{W[k]}</span>;

// Hebrew that may carry Latin names or numbers: isolate every Latin/digit run so order and parentheses stay right.
const RUN = /([A-Za-z0-9/](?:[A-Za-z0-9.:/_\-@+%#=]*[A-Za-z0-9])?%?(?:[ ,]+[A-Za-z0-9/](?:[A-Za-z0-9.:/_\-@+%#=]*[A-Za-z0-9])?%?)*)/;
export const Bidi = ({ t }: { t: string }) => <>{String(t).split(RUN).map((p, i) => (i % 2 ? <bdi key={i}>{p}</bdi> : <Fragment key={i}>{p}</Fragment>))}</>;

// A value in words: "לא ידוע" in the soft grey, an inferred-from-domain prefix in grey, Latin runs isolated.
export const Val = ({ t }: { t: string }) => {
  if (t === "לא ידוע" || t === "לא נמצא שימוש" || t === "לא רץ לבד" || t === "לא מתוזמן") return <span className="sy-unk">{t}</span>;
  if (t.startsWith("לפי התחום: ")) return <><span className="sy-unk">לפי התחום:</span> <Bidi t={t.slice("לפי התחום: ".length)} /></>;
  return <Bidi t={t} />;
};

interface Finding { id: string; severity: string; what_he: string; why_it_matters_he?: string; needs_owner?: boolean; checked_at?: string }
interface SecurityMap { generated_at?: string; findings: Finding[] }

export const Whose = ({ n }: { n: SystemNode }) => {
  const w = whose(n);
  if (w === "המערכת") return null;
  return <span className={["עדי", "הרב", "הילד", "הבעלים"].includes(w) ? "sy-tag sy-person" : "sy-tag"}> של {w === "לא ידוע" ? "מי: לא ידוע" : w}</span>;
};

function ProbRow({ n, m, x }: { n: SystemNode; m: Model; x: Services }) {
  const sv = svcOf(x, n);
  const why = consequence(n, m), good = lastGood(n), k = nodeStatus(n).k;
  const group = m.groups.find((g) => g.id === n.group)?.name_he || "";
  // A reason that names its own time ("הריצה האחרונה נכשלה (היום 02:15)") does not need a second one.
  const line = [why, n.failing_since && !/\d:\d\d/.test(why) && `מאז ${when(n.failing_since as string, m.gen)}`, good && `עבד לאחרונה ${when(good, m.gen)}`].filter(Boolean).join(" · ");
  const hits = sv.length ? `פוגע במסלול: ${outcomesOf(x, sv[0].id).map((o) => o.t).join(", ")}` : "לא פוגע באף מסלול";
  return (
    <li className="sy-row">
      <Dot k={k} w="" />
      <Link className="sy-link sy-go" to={itemHref(n.id)}>
        <span className="sy-t"><Bidi t={title(n)} />{whose(n) !== "לא ידוע" && <Whose n={n} />} <span className={`sy-st-w sy-st-${k}`}>{W[k]}</span></span>
        <span className="sy-s"><Bidi t={line} /></span>
        <span className="sy-s">{group && `${group} · `}{hits}</span>
      </Link>
    </li>
  );
}

function ParkedRow({ n, m }: { n: SystemNode; m: Model }) {
  const d = (n.decided as { decision_he?: string } | undefined)?.decision_he;
  const group = m.groups.find((g) => g.id === n.group)?.name_he || "";
  return (
    <li className="sy-row">
      <Link className="sy-link" to={itemHref(n.id)}>
        <span className="sy-t"><St k={nodeStatus(n).k} /> <Bidi t={title(n)} /><Whose n={n} /></span>
        <span className="sy-s">{d ? `הוחלט: ${d}` : consequence(n, m) || "לא רץ"} · {group} · לא משבש אף תוצאה</span>
      </Link>
    </li>
  );
}

const OLD_DAYS = 14; // a finding no script measures again keeps its old date; past this it may no longer be true
const NAMES = 3;

function ChangeRow({ c, m }: { c: SystemChange; m: Model }) {
  const group = m.groups.find((g) => g.id === c.group)?.name_he;
  const what = c.kind === "added" ? "נוסף למערכת" : c.kind === "gone" ? "ירד מהמערכת" : `קודם: ${W[stateWord(c.from)]}`;
  // Something that stopped and that nobody needs is "not running", never a fault.
  const node = m.N[c.id], idle = c.to === "not running" && node && !isProblem(node);
  const text = (
    <>
      <span className="sy-t">{c.kind !== "gone" && <>{idle ? <span className="sy-st sy-st-unk">לא רץ</span> : <St k={stateWord(c.to)} />} </>}<Bidi t={m.N[c.id] ? title(m.N[c.id]) : String(c.title_he || c.name || c.id)} /></span>
      <span className="sy-s">{what} · {when(c.at, m.gen)}{group ? ` · ${group}` : ""}</span>
    </>
  );
  return <li className="sy-row">{m.N[c.id] ? <Link className="sy-link" to={itemHref(c.id)}>{text}</Link> : text}</li>;
}

/** What waits for the owner, first in line and with the page's one strong button. */
function Waiting({ map, m }: { map: SystemMap; m: Model }) {
  if (qCount(map) === undefined) return null; // the map does not carry the questions
  const qs = openQs(map), q = qs[0];
  return (
    <section aria-label="מחכה לך">
      <h2 className="sy-sec sy-first">מחכה לך</h2>
      {q ? (
        <div className="mg-panel sy-wait">
          <p className="sy-t"><Bidi t={q.title_he ? qConsequence(q, m) : q.text_he} /></p>
          {!q.title_he && q.reason_he && <p className="sy-s"><Bidi t={q.reason_he} /></p>}
          {q.default_he && <p className="sy-s">ההצעה: <Bidi t={q.default_he} /></p>}
          <Link className="mg-btn mg-btn-cta" to="/m/system/decide">להחליט</Link>
          {qs.length > 1 && <p className="sy-s">ועוד {qs.length === 2 ? "החלטה אחת" : <><bdi>{qs.length - 1}</bdi> החלטות</>} אחריה.</p>}
        </div>
      ) : <p className="mg-panel sy-wait sy-s">אין כרגע החלטה שמחכה לך.</p>}
    </section>
  );
}

function Changes({ map, m }: { map: SystemMap; m: Model }) {
  if (!map.changes) return null; // a map from before the history existed
  const all = map.changes, day = dayChanges(all, m), since = map._meta?.changes_since;
  const span = since && daysBetween(since, m.gen) < 14 ? `מאז ${when(since, m.gen)}` : "ב־14 הימים האחרונים";
  return (
    <>
      <h2 className="sy-sec">מה השתנה מאתמול</h2>
      <ul className="mg-panel sy-rows sy-dots" aria-label="מה השתנה מאתמול">
        {day.length ? day.map((d) => (
          <li key={d.t} className="sy-row">
            <Dot k={d.k} w="" />
            <span className="sy-t">{d.t}</span>
            <span className="sy-s"><Bidi t={`${d.names.slice(0, NAMES).join(" · ")}${d.names.length > NAMES ? `,\u00a0ועוד\u00a0${d.names.length - NAMES}` : ""}`} /></span>
          </li>
        )) : <li className="sy-row sy-plain">שום דבר לא השתנה.</li>}
        {all.length > 0 && (
          <li className="sy-row sy-plain sy-infold">
            <details className="sy-fold">
              <summary>כל השינויים <span className="sy-n"><bdi>{all.length}</bdi>, {span}</span></summary>
              <ul className="sy-rows" aria-label="כל השינויים">{all.map((c, i) => <ChangeRow key={i} c={c} m={m} />)}</ul>
            </details>
          </li>
        )}
      </ul>
    </>
  );
}

/** The checks before every change: one line when all is well, open by itself when something is stuck. */
function Checks({ ci, m }: { ci?: CiCard; m: Model }) {
  if (!ci) return null; // a map from before the card existed
  return (
    <details className="sy-fold" open={ci.status === "down" || ci.status === "unk"}>
      <summary><span className="sy-t">הבדיקות לפני כל עדכון בנקודה שלי <St k={saidNow(ci.status, m)} /></span></summary>
      <dl className="sy-kv sy-ci">{ci.rows.map((r) => <div key={r.k}><dt><Bidi t={r.k} /></dt><dd><Bidi t={r.v} /></dd></div>)}</dl>
      <p className="sy-s sy-foldend">נמדד {when(ci.at, m.gen)}.</p>
    </details>
  );
}

const care = (n: number) => (n === 1 ? "אחד צריך טיפול" : `${n} צריכים טיפול`);

/** The system by area: each chapter says what is in it, and opens in place to what every area does. Its faults are already listed above. */
function Areas({ map, m }: { map: SystemMap; m: Model }) {
  return (
    <>
      <h2 className="sy-sec">המערכת לפי תחומים</h2>
      <div className="mg-panel sy-folds">
        {chapters(m, map).map((c) => (
          <details key={c.id} className="sy-fold sy-area">
            <summary>
              <Dot k={saidNow(c.k, m)} />
              <span className="sy-t">{c.t}{c.bad > 0 && <> <span className={`sy-st-w sy-st-${c.k}`}>{care(c.bad)}</span></>}{c.k === "unk" && <> <span className="sy-st-w sy-st-unk">חלק לא נבדק</span></>}</span>
              <span className="sy-s"><Bidi t={c.groups.map(({ g }) => g.name_he).join(", ")} /></span>
            </summary>
            <ul className="sy-rows">
              {c.groups.map(({ g, s }) => (
                <li key={g.id} className="sy-row">
                  <Link className="sy-link sy-go" to={`/m/system/all?g=${encodeURIComponent(g.id)}`}>
                    <span className="sy-t">{g.name_he}{s.k !== "ok" && <> <St k={s.k} /></>}</span>
                    <span className="sy-s"><Bidi t={g.about?.does || g.purpose_he || ""} /></span>
                    {s.p.length > 0 && <span className="sy-s"><Bidi t={s.p.map((n) => `${title(n)}: ${consequence(n, m) || "לא עובד"}`).join("; ")} /></span>}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </>
  );
}

function Security({ sec, m }: { sec: ReturnType<typeof useLoad<SecurityMap>>; m: Model }) {
  if (sec.error != null) return <p className="sy-note">ממצאי האבטחה לא נטענו עכשיו. שאר המסך מעודכן.</p>;
  if (!sec.data) return null;
  const highs = sec.data.findings.filter((f) => f.severity === "high");
  if (!highs.length) return null;
  const written = sec.data.generated_at;
  const measured = highs.map((f) => f.checked_at || written).sort()[0]; // the oldest one shown
  return (
    <>
      <h2 className="sy-sec">ממצאי אבטחה דחופים <span className="sy-n"><bdi>{highs.length}</bdi></span><Link className="sy-end" to="/m/system/map?v=sec">לשרת ואבטחה</Link></h2>
      <ul className="mg-panel sy-rows sy-alert" aria-label="ממצאי אבטחה דחופים">
        {highs.map((f) => (
          <li key={f.id} className="sy-row">
            <span className="sy-t"><span className="sy-sev">חומרה גבוהה</span>{f.needs_owner && <> · <span className="sy-needs">צריך אותך</span></>}</span>
            <span className="sy-t"><Bidi t={f.what_he} /></span>
            {f.why_it_matters_he && <span className="sy-s"><Bidi t={f.why_it_matters_he} /></span>}
          </li>
        ))}
      </ul>
      <p className="sy-s sy-after">נמדד {when(measured, m.gen)}.{daysBetween(measured, m.gen) > OLD_DAYS && <> <span className="sy-nb">הבדיקה הזאת ישנה, וייתכן שחלק כבר תוקן.</span></>}</p>
    </>
  );
}

export function MgmtSystemPage() {
  const map = useLoad<SystemMap>(() => getSystem("map"), []);
  const sec = useLoad<SecurityMap>(() => getSystem<SecurityMap>("security"), []);
  const m = useMemo(() => (map.data ? buildModel(map.data) : null), [map.data]);
  const x = useMemo(() => (m && map.data ? buildServices(m, map.data.edges) : null), [m, map.data]);
  const h = useMemo(() => (m ? homeLists(m) : null), [m]);
  const unv = x ? x.links.filter((l) => !l.ok).length : 0;
  const top = x && h ? headline(x, h.probs.length) : null;
  const broken = m && h && x && h.probs.length > 0 && (
    <>
      <h2 className="sy-sec">מה צריך טיפול <span className="sy-n"><bdi>{h.probs.length}</bdi></span></h2>
      <ul className="mg-panel sy-rows sy-dots" aria-label="מה צריך טיפול">{h.probs.map((n) => <ProbRow key={n.id} n={n} m={m} x={x} />)}</ul>
    </>
  );

  return (
    <>
      <SystemHead
        gen={map.data ? (map.data._meta?.generated_at ?? null) : undefined}
        nq={qCount(map.data)}
        answer={top && <>{top.k !== "ok" && <Dot k={top.k} w="" />}<Bidi t={top.t} /></>}
        sub={top && m && <>{top.s && <span className={top.k === "unk" ? "sy-care" : undefined}>{top.s} </span>}<span className="sy-nb">נבדק {when(m.gen, null)}{!isOld(m) && ", ושוב בכל שעה"}.</span></>}
      />
      {!map.loaded && map.error == null && <MgLoading />}
      {map.error != null && (
        <section className="mg-panel">
          <MgNotice error={map.error} onRetry={map.reload} />
        </section>
      )}
      {m && h && x && (
        <div className="sy-home sy-answer">
          <div>
            {top?.k === "down" && broken}
            <Waiting map={map.data!} m={m} />
            <Security sec={sec} m={m} />
            {top?.k !== "down" && broken}
            <Changes map={map.data!} m={m} />
          </div>
          <div>
            <Areas map={map.data!} m={m} />
            <h2 className="sy-sec">עוד פרטים</h2>
            <div className="mg-panel sy-folds">
              <Checks ci={map.data!.ci} m={m} />
              {h.parked.length > 0 && (
                <details className="sy-fold">
                  <summary>לא רצים, ומחכים לניקוי או להחלטה <span className="sy-n"><bdi>{h.parked.length}</bdi></span></summary>
                  <ul className="sy-rows">{h.parked.map((n) => <ParkedRow key={n.id} n={n} m={m} />)}</ul>
                </details>
              )}
              <details className="sy-fold">
                <summary>מה לא נבדק, ומה כבוי</summary>
                <ul className="sy-rows">
                  <li className="sy-row">
                    <Link className="sy-link sy-go" to="/m/system/all?st=unk">
                      <span className="sy-t"><bdi>{h.unk}</bdi> דברים במצב „לא ידוע”</span>
                      <span className="sy-s">אין בדיקה שמודדת אותם. זו לא תקלה, אבל גם לא ידוע שהם עובדים.</span>
                    </Link>
                  </li>
                  <li className="sy-row">
                    <span className="sy-t"><bdi>{unv}</bdi> קשרים במסלולים שעוד לא אימתנו</span>
                    <span className="sy-s">ידוע מהמוצר שהם קיימים, אבל עוד לא נמצאו בנתונים.</span>
                  </li>
                  <li className="sy-row">
                    <Link className="sy-link sy-go" to="/m/system/all?view=auto&st=off">
                      <span className="sy-t"><bdi>{h.offAuto}</bdi> משימות אוטומטיות כבויות</span>
                      <span className="sy-s">
                        {h.offNeeded ? `${h.offNeeded} מהן עדיין מסומנות כנדרשות לדבר פעיל.` : "אף דבר פעיל לא תלוי בהן."} <bdi>{h.offOther}</bdi> דברים נוספים כבויים בכוונה.
                      </span>
                    </Link>
                  </li>
                </ul>
              </details>
              <Link className="sy-link sy-go sy-foldlink" to="/m/system/atlas"><span className="sy-t">אטלס המערכת</span><span className="sy-s">אותם נתונים במפות, בטבלאות ובתהליכים</span></Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
