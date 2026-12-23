import { useEffect, useMemo, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useLoad } from "../useLoad";
import { MgLoading, MgNotice } from "../MgState";
import { getSystem, type SystemMap, type SystemNode } from "./systemApi";
import { buildModel, consequence, isOld, nodeStatus, saidNow, title, W, when, type Model, type StatusK } from "./model";
import { KSHORT } from "./inventory";
import { buildServices, downstream, heldAfter, OC, OLD_S, OLD_T, OUTCOMES, outcomeStatus, outcomesOf, shownK, STOPS, SV, SVC, svcStatus, type Services } from "./services";
import { itemHref, SystemHead } from "./SystemHead";
import { qCount } from "./questions";
import { Bidi, Dot, St, Whose } from "./MgmtSystemPage";
import { AccessView, SecView, type Permissions, type Security } from "./MapAccessSec";
import { Atlas, LAYERS } from "./MapAtlas";
import { FullMap } from "./MapFull";
import "./system.css";

// The routes tab (approved sketch 2, 23.12): one route at a time, station after station; a station opens in place (?o= ?s=).
// The drawn atlas keeps its own addresses (?ly= / ?z= / ?d= / ?pw=, `&fs=1` = full screen); ?v= is access and security.
const PARTS = 6;
const SO: Record<StatusK, number> = { down: 0, care: 1, unk: 2, ok: 3, maint: 3, priv: 4, off: 5 };
const pStat = (n: SystemNode, m: Model) => `${title(n)}: ${consequence(n, m) || "לא עובד"}`;
const mapHref = (o?: string | null, s?: string | null) => `/m/system/map${o || s ? `?${[o && `o=${o}`, s && `s=${s}`].filter(Boolean).join("&")}` : ""}`;

function members(x: Services, id: string): SystemNode[] {
  const s = SV[id];
  const g = s.g && x.m.groups.find((gr) => gr.id === s.g);
  const ids = g ? (g.node_ids || g.component_ids || []) : [...x.sets[id]];
  return ids.map((i) => x.m.N[i]).filter(Boolean);
}

const nStop = (n: number, one: string, many: string) => (n === 1 ? `תחנה אחת ${one}` : `${n} תחנות ${many}`);
/** The route in one line. "Works" is said only of what is measured. */
function routeLine(x: Services, oid: string): string {
  if (isOld(x.m)) return `${OLD_T}. ${OLD_S}`;
  const s = outcomeStatus(x, OC[oid]), ks = STOPS[oid].map((p) => shownK(svcStatus(x, SV[p.id])));
  const bad = ks.filter((k) => k === "care" || k === "down").length, unk = ks.filter((k) => k === "unk").length;
  if (s.k === "down") return `${OC[oid].stop}.`;
  if (bad) return `${nStop(bad, "צריכה טיפול", "צריכות טיפול")}.`;
  return unk ? `${nStop(unk, "לא נבדקת מכאן", "לא נבדקות מכאן")}, והשאר עובדות.` : "כל התחנות עובדות.";
}

function Route({ x, m, oid, sel }: { x: Services; m: Model; oid: string; sel: string | null }) {
  const stops = STOPS[oid];
  const k = Object.fromEntries(stops.map((p) => [p.id, shownK(svcStatus(x, SV[p.id]))]));
  const held = heldAfter(x, stops, stops.filter((p) => k[p.id] === "down").map((p) => p.id));
  const first = useRef<HTMLLIElement>(null);
  useEffect(() => { first.current?.scrollIntoView?.({ block: "nearest" }); }, []); // arriving from a component's page: its station is in sight
  return (
    <>
      <nav className="sy-seg sy-full sy-routes" aria-label="המסלולים">
        {OUTCOMES.map((o) => {
          const s = outcomeStatus(x, o).k;
          return <Link key={o.id} to={mapHref(o.id)} aria-current={o.id === oid ? "true" : undefined}>{o.r}{s !== "ok" && <Dot k={s} />}</Link>;
        })}
      </nav>
      <ol className="sy-route" aria-label={`התחנות: ${OC[oid].t}`}>
        {stops.map((p, i) => {
          const st = k[p.id], wait = st === "ok" && held.has(p.id), on = sel === p.id;
          const cut = i < stops.length - 1 && (st === "down" || held.has(stops[i + 1].id));
          return (
            <li key={p.id} className={`${cut ? "sy-cut " : ""}${on ? "sy-open" : ""}`} ref={on ? first : undefined}>
              <Dot k={wait ? "unk" : saidNow(st, m)} w={st !== "ok" || wait ? "" : undefined} />
              <Link className="sy-stop" to={mapHref(oid, on ? null : p.id)} aria-expanded={on}>
                <span className="sy-t"><Bidi t={p.t} /></span>
                <span className="sy-s"><Bidi t={p.s} /></span>
                {(st !== "ok" || wait) && <span className={`sy-st-w sy-st-${wait ? "unk" : st}`}>{wait ? "מחכה לתחנה שנעצרה" : st === "unk" ? "לא נבדק מכאן" : W[st]}</span>}
              </Link>
              {on && <Summary x={x} m={m} id={p.id} o={oid} />}
            </li>
          );
        })}
      </ol>
      <p className="sy-s">לחיצה על תחנה פותחת את הרכיבים שעושים אותה, ומה קורה אם היא נעצרת.</p>
    </>
  );
}

function Summary({ x, m, id, o }: { x: Services; m: Model; id: string; o: string | null }) {
  const s = SV[id], z = svcStatus(x, s), k = shownK(z), ds = downstream(x, id), outs = outcomesOf(x, id);
  const near = x.links.filter((l) => l.a === id || l.b === id);
  const imp = k === "ok"
    ? `אם זה ייפסק${ds.length ? `, ייפגעו: ${ds.map((y) => y.t).join(", ")}. ובסוף` : ""}: ${outs.map((y) => y.stop).join(", ")}.`
    : k === "unk" ? `לא נבדק מכאן. אם זה לא עובד, ייפגעו: ${(ds.length ? ds : [s]).map((y) => y.t).join(", ")}.`
    : `${z.p.map((n) => pStat(n, m)).join("; ")}. תלויים בו: ${ds.map((y) => y.t).join(", ") || "אף שירות במפה"}.${z.k === "unk" ? " חלק חיוני אחר בתחנה לא נבדק מכאן." : ""}`;
  const ns = members(x, id).filter((n) => nodeStatus(n).k !== "off").sort((a, b) => SO[nodeStatus(a).k] - SO[nodeStatus(b).k]);
  return (
    <section className="mg-panel sy-inside" aria-label={s.t}>
      <p><b>{s.t}.</b> <Bidi t={imp} /></p>
      <h3 className="sy-lbl">מי עושה את העבודה <span className="sy-n"><bdi>{ns.length}</bdi></span></h3>
      <ul className="sy-rows">
        {ns.slice(0, PARTS).map((n) => (
          <li key={n.id} className="sy-row">
            <Link className="sy-link sy-go" to={itemHref(n.id)}>
              <span className="sy-t"><Bidi t={title(n)} /><Whose n={n} />{nodeStatus(n).k !== "ok" && <> <St k={nodeStatus(n).k} /></>}</span>
              <span className="sy-s">{KSHORT[n.kind] || n.kind}{consequence(n, m) && <> · <Bidi t={consequence(n, m)} /></>}</span>
            </Link>
          </li>
        ))}
        {s.g && <li className="sy-row"><Link className="sy-link sy-go" to={`/m/system/all?g=${encodeURIComponent(s.g)}`}><span className="sy-t">כל התחום{ns.length > PARTS && <>, ועוד <bdi>{ns.length - PARTS}</bdi></>}</span><span className="sy-s">כולל מה שכבוי</span></Link></li>}
        {!ns.length && <li className="sy-row sy-unk">לא נמצא ברשומות של המפה</li>}
      </ul>
      {near.length > 0 && (
        <details className="sy-fold">
          <summary>מחובר אל <span className="sy-n"><bdi>{near.length}</bdi></span></summary>
          <ul className="sy-rows">
            {near.map((l) => {
              const other = SV[l.a === id ? l.b : l.a];
              return (
                <li key={`${l.a}-${l.b}`} className="sy-row">
                  <Link className="sy-link sy-go" to={mapHref(other.o === SV[id].o ? o : other.o, other.id)}>
                    <span className="sy-t">{SV[l.a].t} {l.l} {SV[l.b].t}</span>
                    {!l.ok && <span className="sy-s">עוד לא אימתנו את הקשר הזה בנתונים</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </details>
      )}
    </section>
  );
}

function Infra({ m }: { m: Model }) {
  const NET: Record<string, string> = { "net:cloudflared": "מנהרה: חיבור יוצא בלבד", "net:caddy": "מנתב כל כתובת לשירות שלה", "net:tailscale": "רשת פרטית בין המכשירים שלך לשרת" };
  const rows: { id: string; t: string; s: string; k: StatusK }[] = [
    ...Object.keys(NET).filter((i) => m.N[i]).map((i) => ({ id: i, t: title(m.N[i]), s: `${NET[i]} · משמש את כל האתרים`, k: nodeStatus(m.N[i]).k })),
    ...(m.N["hw:mn-home"] ? [{ id: "hw:mn-home", t: "המחשב mn-home", s: `כל ${SVC.filter((v) => !v.ext).length} השירותים שאצלנו במפה רצים עליו`, k: nodeStatus(m.N["hw:mn-home"]).k }] : []),
    ...(m.N["hw:gpu"] ? [{ id: "hw:gpu", t: "כרטיס המסך", s: "התמלול רץ עליו", k: nodeStatus(m.N["hw:gpu"]).k }] : []),
  ];
  return (
    <>
      <h2 className="sy-sec">על מה הכול רץ <span className="sy-n">שכבת החומרה והרשת</span></h2>
      <ul className="mg-panel sy-rows" aria-label="על מה הכול רץ">
        {rows.map((r) => (
          <li key={r.id} className="sy-row">
            <Link className="sy-link" to={itemHref(r.id)}>
              <span className="sy-t"><Bidi t={r.t} /> <St k={saidNow(r.k, m)} /></span>
              <span className="sy-s">{r.s}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function Segments({ v }: { v: string }) {
  const a = (k: string, l: string) => (
    <Link to={k === "svc" ? "/m/system/map" : `/m/system/map?v=${k}`} aria-current={v === k ? "true" : undefined}>{l}</Link>
  );
  return <nav className="sy-seg sy-full" aria-label="תצוגות המפה">{a("svc", "מסלולים")}{a("access", "גישה והרשאות")}{a("sec", "שרת ואבטחה")}</nav>;
}

const MORE: [string, string, string][] = [
  ["/m/system/map?ly=struct", "המפה המצוירת", "כל המערכת מלמעלה: מבנה, מצב, של מי וקומות"],
  ["/m/system/map?v=access", "גישה והרשאות", "מי יכול להיכנס לאן"],
  ["/m/system/map?v=sec", "שרת ואבטחה", "מה חשוף, ומה נמצא בבדיקות"],
];
const More = () => (
  <>
    <h2 className="sy-sec">עוד דרכים להסתכל</h2>
    <ul className="mg-panel sy-rows" aria-label="עוד דרכים להסתכל">
      {MORE.map(([to, t, sub]) => <li key={to} className="sy-row"><Link className="sy-link sy-go" to={to}><span className="sy-t">{t}</span><span className="sy-s">{sub}</span></Link></li>)}
    </ul>
  </>
);

function Extra({ v, m, open }: { v: "access" | "sec"; m: Model; open: string | null }) {
  const d = useLoad<Permissions | Security>(() => getSystem<Permissions | Security>(v === "access" ? "permissions" : "security"), [v]);
  if (d.error != null) return <section className="mg-panel"><MgNotice error={d.error} onRetry={d.reload} /></section>;
  if (!d.data) return <MgLoading />;
  return v === "access" ? <AccessView perm={d.data as Permissions} m={m} /> : <SecView sec={d.data as Security} m={m} open={open} />;
}

export function MgmtSystemMap() {
  const map = useLoad<SystemMap>(() => getSystem("map"), []);
  const m = useMemo(() => (map.data ? buildModel(map.data) : null), [map.data]);
  const x = useMemo(() => (m && map.data ? buildServices(m, map.data.edges) : null), [m, map.data]);
  const [sp] = useSearchParams();
  const o = OC[sp.get("o") || ""] ? sp.get("o") : null;
  const sel = SV[sp.get("s") || ""] ? sp.get("s") : null;
  const oo = o || (sel ? SV[sel].o : "lesson");
  const v = sp.get("v") === "access" ? "access" : sp.get("v") === "sec" ? "sec" : "svc";
  const ly = LAYERS.some(([k]) => k === sp.get("ly")) ? sp.get("ly")! : null;
  const atlas = v === "svc" && !!(ly || sp.get("z") || sp.get("d") || sp.get("pw") || sp.get("fs"));
  const route = v === "svc" && !atlas;

  return (
    <>
      <SystemHead
        gen={map.data ? (map.data._meta?.generated_at ?? null) : undefined}
        nq={qCount(map.data)}
        answer={x && route ? `הדרך של ${OC[oo].r}` : undefined}
        sub={m && x && route ? <>{routeLine(x, oo)} <span className="sy-nb">נבדק {when(m.gen, null)}.</span></> : undefined}
      />
      {!map.loaded && map.error == null && <MgLoading />}
      {map.error != null && (
        <section className="mg-panel">
          <MgNotice error={map.error} onRetry={map.reload} />
        </section>
      )}
      {m && x && v !== "svc" && <Segments v={v} />}
      {m && x && atlas && !sp.get("fs") && <Link className="sy-backlink" to="/m/system/map"><span aria-hidden="true">→</span> למסלולים</Link>}
      {m && x && v !== "svc" && <Extra v={v} m={m} open={sp.get("f")} />}
      {m && x && map.data && atlas && (
        sp.get("fs")
          ? <FullMap m={m} x={x} edges={map.data.edges} p={{ ly: ly || "struct", o: ly === "routes" ? o : null, z: null, d: null, pw: ly === "whose" ? sp.get("pw") : null }} />
          : <Atlas m={m} x={x} edges={map.data.edges} p={{ ly: ly || "struct", o, z: sp.get("z"), d: sp.get("d"), pw: sp.get("pw") }} />
      )}
      {m && x && route && (
        <div className="sy-home sy-answer">
          <div><Route key={oo} x={x} m={m} oid={oo} sel={sel && STOPS[oo].some((p) => p.id === sel) ? sel : null} /></div>
          <div><Infra m={m} /><More /></div>
        </div>
      )}
    </>
  );
}
