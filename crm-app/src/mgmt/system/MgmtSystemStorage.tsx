import { useState } from "react";
import { useLoad } from "../useLoad";
import { MgLoading, MgNotice } from "../MgState";
import { SystemHead } from "./SystemHead";
import { Bidi } from "./MgmtSystemPage";
import { qCount } from "./questions";
import { when } from "./model";
import { getSystem, type SystemMap } from "./systemApi";
import "./system.css";

export interface StoragePart { id: string; label: string; bytes: number; children?: StoragePart[]; kind?: string; about?: string; d1?: number | null; d7?: number | null }
export interface StorageDisk {
  id: string; name: string; what: string; total: number; free: number; pct: number;
  level: "ok" | "warn" | "bad" | "crit"; shared: number; reserved?: number; parts: StoragePart[]; d1: number | null; days_left: number | null; kinds?: Record<string, number>;
}
export interface StorageMap { at: string; walked_at: string | null; health?: { folders_fresh?: boolean }; kinds?: Record<string, string>; picture?: { grew: string[]; todo: string[] }; disks: StorageDisk[]; errors: string[] }

const GB = 2 ** 30;
const TOP = 7;
const STALE_MIN = 60;
const NEED = { ok: "", warn: ", מתמלא", bad: ", צריך לפנות מקום", crit: ", צריך לפנות מקום עכשיו" };
const SOON_DAYS = 60;
const Gb = ({ b }: { b: number }) => <span className="sy-nw">{b > 0 && b < GB && "פחות מ־"}<bdi>{Math.max(b > 0 ? 1 : 0, Math.round(b / GB))} GB</bdi></span>;

/** The biggest parts as they are, the small ones together in one row that opens. */
export function foldSmall(parts: StoragePart[]): StoragePart[] {
  if (parts.length <= TOP + 1) return parts;
  const small = parts.slice(TOP);
  return [...parts.slice(0, TOP), { id: "small", label: `עוד ${small.length} קטנים יותר`, bytes: small.reduce((s, p) => s + p.bytes, 0), children: small }];
}

/** What a part holds besides the children that were listed by name. */
function withRest(p: StoragePart): StoragePart[] {
  const kids = p.children ?? [];
  const rest = p.bytes - kids.reduce((s, c) => s + c.bytes, 0);
  return kids.length && rest >= GB ? [...kids, { id: `${p.id}:rest`, label: "כל השאר", bytes: rest }] : kids;
}

type Kinds = Record<string, string>;

function Row({ p, max, kinds }: { p: StoragePart; max: number; kinds: Kinds }) {
  const [open, setOpen] = useState(false);
  const kids = p.id === "small" ? withRest(p) : foldSmall(withRest(p));
  const line = [p.kind && kinds[p.kind], p.about].filter(Boolean).join(". ");
  const body = (
    <>
      <span className="sy-t"><Bidi t={p.label} />{kids.length > 0 && <span className="sy-du-chev" aria-hidden="true">⌄</span>}</span>
      <span className="sy-du-n"><Gb b={p.bytes} /></span>
      {line && <span className="sy-s sy-wide"><Bidi t={line} /></span>}
      {p.id !== "small" && <span className="sy-du-bar" aria-hidden="true"><i style={{ inlineSize: `${Math.min(100, (100 * p.bytes) / max)}%` }} /></span>}
      {p.d1 != null && Math.abs(p.d1) >= GB && (
        <span className="sy-s sy-wide">{p.d1 > 0 ? "גדל" : "קטן"} ב־<Gb b={Math.abs(p.d1)} /> ביממה</span>
      )}
    </>
  );
  return (
    <li>
      {kids.length ? (
        <button type="button" className="sy-du-row" aria-expanded={open} onClick={() => setOpen(!open)}>{body}</button>
      ) : (
        <div className="sy-du-row">{body}</div>
      )}
      {open && <ul className="sy-du-sub">{kids.map((c) => <Row key={c.id} p={c} max={max} kinds={kinds} />)}</ul>}
    </li>
  );
}

function Disk({ d, kinds }: { d: StorageDisk; kinds: Kinds }) {
  const split = Object.entries(d.kinds ?? {}).filter(([k, b]) => kinds[k] && b >= GB).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...d.parts.map((p) => p.bytes));
  return (
    <section aria-labelledby={`du-${d.id}`}>
      <h2 className="sy-sec" id={`du-${d.id}`}>
        {d.name} <span className={d.level === "bad" || d.level === "crit" ? "sy-n sy-end sy-du-care" : "sy-n sy-end"}><bdi>{d.pct}%</bdi> מלא{NEED[d.level]}</span>
      </h2>
      <div className="mg-panel sy-du">
        <p className="sy-du-free"><b><Gb b={d.free} /></b> פנויים <span className="sy-s">מתוך <Gb b={d.total} /></span></p>
        <p className="sy-s">{d.what}</p>
        {d.days_left != null && d.days_left <= SOON_DAYS && <p className="sy-s sy-du-care">בקצב של הימים האחרונים יתמלא בעוד <bdi>{Math.max(1, Math.round(d.days_left))}</bdi> ימים בערך.</p>}
        {split.length > 0 && (
          <ul className="sy-du-kinds" aria-label={`סוגי התוכן ב${d.name}`}>{split.map(([k, b]) => <li key={k}>{kinds[k]} <b><Gb b={b} /></b></li>)}</ul>
        )}
        <ul className="sy-du-list" aria-label={`ממה מורכב ${d.name}`}>{foldSmall(d.parts).map((p) => <Row key={p.id} p={p} max={max} kinds={kinds} />)}</ul>
        {d.shared >= GB && <p className="sy-s sy-after">סכום השורות גדול ב־<Gb b={d.shared} /> ממה שתפוס בפועל, כי קבצים זהים נשמרים בדיסק פעם אחת.</p>}
        {(d.reserved ?? 0) >= GB && <p className="sy-s sy-after">עוד <Gb b={d.reserved ?? 0} /> שמורים למערכת עצמה, ואי אפשר לשמור בהם קבצים.</p>}
      </div>
    </section>
  );
}

const Lines = ({ title, lines }: { title: string; lines: string[] }) => (
  <>
    <h2 className="sy-sec">{title}</h2>
    <ul className="mg-panel sy-du sy-du-lines">{lines.map((t) => <li key={t}><Bidi t={t} /></li>)}</ul>
  </>
);

export function MgmtSystemStorage() {
  const st = useLoad<StorageMap>(() => getSystem<StorageMap>("storage"), []);
  const map = useLoad<SystemMap>(() => getSystem("map"), []);
  const s = st.data;
  const old = s ? Date.now() - +new Date(s.at) > STALE_MIN * 6e4 : false;
  const oldFolders = s?.health?.folders_fresh === false;
  return (
    <>
      <SystemHead gen={undefined} nq={qCount(map.data)} />
      {!st.loaded && st.error == null && <MgLoading />}
      {st.error != null && <section className="mg-panel"><MgNotice error={st.error} onRetry={st.reload} /></section>}
      {s && (
        <>
          <p className={old || oldFolders ? "mg-sub mg-stale" : "mg-sub"} role="status">
            {old ? "המדידה לא התעדכנה מאז " : "נמדד "}<Bidi t={when(s.at, null)} />{s.walked_at && <> · {oldFolders ? "גודל התיקיות לא התעדכן מאז " : "תיקיות: "}<Bidi t={when(s.walked_at, null)} /></>}
          </p>
          {s.errors.length > 0 && <p className="sy-note">חלק מהמדידה האחרונה לא הצליח, ולכן ייתכן שחסרות שורות.</p>}
          {s.picture && (
            <section className="sy-du-picture" aria-label="תמונת מצב">
              <div><Lines title="מה כדאי לעשות" lines={s.picture.todo.length ? s.picture.todo : ["אין צורך בפעולה."]} /></div>
              {s.picture.grew.length > 0 && <div><Lines title="מה גדל ביממה האחרונה" lines={s.picture.grew} /></div>}
            </section>
          )}
          <div className="sy-du-grid">{s.disks.map((d) => <Disk key={d.id} d={d} kinds={s.kinds ?? {}} />)}</div>
        </>
      )}
    </>
  );
}
