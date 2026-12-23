import type { SystemChange, SystemMap, SystemNode } from "./systemApi";

// The same reading of the map as the approved mockup (v4d), so the built screens say the same things.
export type StatusK = "ok" | "care" | "down" | "maint" | "off" | "priv" | "unk";
export const W: Record<StatusK, string> = { ok: "עובד", care: "עובד, צריך טיפול", down: "לא עובד עכשיו", maint: "תחזוקה", off: "כבוי בכוונה", priv: "פרטי בכוונה", unk: "לא ידוע" };

/** What an area does, for whom, and what happens when it stops, in plain Hebrew (about_he.py in the map builder). */
export interface About { does: string; who: string; if_stops: string; url?: string | null }
/** Why a component exists, for whom and whether it is still needed: written once per component (component_cards.json in the map builder). */
export interface Card { why_he: string; for_he: string; if_stops_he: string; need: "needed" | "not needed" | "owner"; expect: "on" | "off" | "on demand"; next_he?: string | null; confidence: "high" | "medium" | "low"; evidence?: string[]; at?: string; mismatch?: "runs for nothing" | "should run" | null }
export const cardOf = (n: SystemNode) => (n.card && typeof n.card === "object" ? (n.card as Card) : null);
export interface Group { id: string; name_he: string; purpose_he?: string; node_ids?: string[]; component_ids?: string[]; about?: About }
export interface Model { nodes: SystemNode[]; N: Record<string, SystemNode>; groups: Group[]; inbound: Record<string, string[]>; gen: string | null; lanes: Record<string, string> }

// Owner decision 12.11: the accounting addresses are private on purpose, not failing.
export const PRIVATE_BY_OWNER: Record<string, string> = { "site:heshbon.merkazneshama.co.il": "12.11", "site:heshbonot.merkazneshama.co.il": "12.11" };

export function buildModel(map: SystemMap): Model {
  const nodes = map.nodes.map((n) => (PRIVATE_BY_OWNER[n.id] && n.state === "failing" ? { ...n, state: "private on purpose", _owner_note: `פרטית בכוונה (החלטת בעלים ${PRIVATE_BY_OWNER[n.id]})` } : n));
  const N = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const inbound: Record<string, string[]> = {};
  for (const e of map.edges) (inbound[e.to] ||= []).push(e.from);
  return { nodes, N, groups: (map.groups as Group[]) || [], inbound, gen: map._meta?.generated_at ?? null, lanes: (map.lane_labels as Record<string, string>) || {} };
}

export function nodeStatus(n: SystemNode): { k: StatusK; note?: string } {
  const s = n.state;
  if (s === "works") return { k: "ok" };
  if (s === "maintenance") return { k: "maint" };
  if (s === "failing" || s === "not running") return { k: "down" };
  if (s === "off on purpose") return /internal/.test(String((n.exposure_decision as { value?: string })?.value || "")) ? { k: "priv" } : { k: "off" };
  if (s === "private on purpose") return { k: "priv" };
  if (s === "stale") return { k: "unk", note: "מופעל, אבל כמעט לא רץ" };
  return { k: "unk", note: n.kind === "external" ? "שירות חיצוני: לא נבדק מכאן" : "אין בדיקה שמודדת אותו" };
}

export const isProblem = (n: SystemNode) => n.state === "failing" || (n.state === "not running" && n.verdict === "needed");
export const isAuto = (n: SystemNode) => ["workflow", "timer", "user-timer", "script"].includes(n.kind);

export function title(n: SystemNode): string {
  let t = String(n.title_he || n.purpose_he || "");
  if (n.purpose_source === "guess") t = t.replace(/\s*\(.*$/, "");
  t = t.replace(/\s*\(סוגי צעדים:.*\)$/, "").replace(/^שירות חיצוני: /, "");
  return t || n.name;
}

export function consequence(n: SystemNode, m: Model): string {
  const s = n.state;
  if (n.reason_he) return String(n.reason_he); // the map builder knows the exact reason; the lines below are only a guess from the state
  if (s === "failing") return n.kind === "site" ? "לא נפתח" : `הריצה האחרונה נכשלה${n.last_run_at ? ` (${when(n.last_run_at as string, m.gen)})` : ""}`;
  if (s === "not running") return n.verdict === "needed" ? "לא רץ, ומישהו צריך אותו" : "לא רץ";
  if (s === "stale") return "מופעל, אבל כמעט לא רץ";
  if (s === "unknown") return nodeStatus(n).note || "";
  if (n._owner_note) return String(n._owner_note);
  if (s === "off on purpose") return (m.inbound[n.id] || []).some((f) => m.N[f]?.state === "works") ? "כבוי, ומשהו פעיל עדיין מצביע עליו" : "כבוי; שום דבר פעיל לא תלוי בו";
  if (s === "works" && /נכשל/.test(String(n.last_result || ""))) return "הריצה האחרונה נכשלה";
  return "";
}

export const whose = (n: SystemNode) => String(n.owner_label_he || "לא ידוע");

const HOURLY_GRACE = 3 * 36e5; // the scan runs every hour; after three with none, "works" is no longer a fact
export const isOld = (m: Model, now = Date.now()) => now - +new Date(m.gen || 0) > HOURLY_GRACE;
/** A status as it may be said now: from an old scan nothing is known to work. */
export const saidNow = <K extends StatusK>(k: K, m: Model): K | "unk" => (k === "ok" && isOld(m) ? "unk" : k);

const SERVES = ["site", "service", "container"]; // what people or other parts reach all the time; a failed scheduled run is "needs care"
/** Works is said only when something in the area was measured as working; an area with only unmeasured parts is not known. */
export function groupStatus(g: Group, m: Model): { k: "ok" | "care" | "down" | "unk"; p: SystemNode[] } {
  const ns = (g.node_ids || g.component_ids || []).map((id) => m.N[id]).filter(Boolean), p = ns.filter(isProblem);
  if (p.length) return { k: p.some((n) => SERVES.includes(n.kind)) ? "down" : "care", p };
  const ks = ns.map((n) => nodeStatus(n).k);
  return { k: ks.includes("unk") && !ks.includes("ok") ? "unk" : "ok", p };
}

/** The home screen's lists, in the mockup's order: what is broken, what waits for a decision, what is not checked. */
export function homeLists(m: Model) {
  const probs = m.nodes.filter((n) => isProblem(n) || (n.state === "not running" && n.kind !== "site" && n.verdict !== "candidate to retire" && !n.decided));
  const parked = m.nodes.filter((n) => n.state === "not running" && !probs.includes(n));
  const unk = m.nodes.filter((n) => nodeStatus(n).k === "unk").length;
  const offAuto = m.nodes.filter((n) => nodeStatus(n).k === "off" && isAuto(n));
  const offNeeded = offAuto.filter((n) => (m.inbound[n.id] || []).some((f) => m.N[f]?.state === "works")).length;
  const offOther = m.nodes.filter((n) => nodeStatus(n).k === "off").length - offAuto.length;
  const badGroups = m.groups.filter((g) => groupStatus(g, m).p.length > 0).length;
  return { probs, parked, unk, offAuto: offAuto.length, offNeeded, offOther, badGroups };
}

/** The areas as a story: chapters in reading order, each with its areas and how they are. An older map has no chapters: one list. */
export function chapters(m: Model, map: SystemMap) {
  const told = new Set((map.chapters || []).flatMap((c) => c.groups));
  const rest = m.groups.map((g) => g.id).filter((id) => !told.has(id)); // an area no chapter names is still shown
  const list = [...(map.chapters || []), ...(rest.length ? [{ id: "rest", title_he: told.size ? "תחומים נוספים" : "כל התחומים", groups: rest }] : [])];
  return list.map((c) => {
    const groups = c.groups.map((id) => m.groups.find((g) => g.id === id)).filter((g): g is Group => !!g).map((g) => ({ g, s: groupStatus(g, m) }));
    const ks = groups.map((x) => x.s.k);
    return { id: c.id, t: c.title_he, groups, k: ks.includes("down") ? "down" as const : ks.includes("care") ? "care" as const : ks.includes("unk") ? "unk" as const : "ok" as const, bad: groups.reduce((n, x) => n + x.s.p.length, 0) };
  });
}

/** The word for a raw state of the map, for a row about a component that may no longer be in it. */
export const stateWord = (state: string | null | undefined) => nodeStatus({ id: "", kind: "", name: "", state: state ?? undefined }).k;

export const daysBetween = (from: string | null | undefined, to: string | null) => (from ? Math.floor((+new Date(to || Date.now()) - +new Date(from)) / 864e5) : 0);

const SAID: [string, StatusK, string, string][] = [
  ["broke", "down", "הפסיק לעבוד", "הפסיקו לעבוד"],
  ["back", "ok", "חזר לעבוד", "חזרו לעבוד"],
  ["off", "off", "הופסק בכוונה", "הופסקו בכוונה"],
  ["priv", "priv", "נסגר לציבור בכוונה", "נסגרו לציבור בכוונה"],
  ["idle", "off", "נעצר, ואין בו צורך", "נעצרו, ואין בהם צורך"],
  ["on", "ok", "הופעל", "הופעלו"],
  ["added", "ok", "נוסף למערכת", "נוספו למערכת"],
  ["gone", "off", "ירד מהמערכת", "ירדו מהמערכת"],
  ["unk", "unk", "כבר לא נמדד", "כבר לא נמדדים"],
];
/** The last day in a few lines: the net change of each component (what came and went, or broke and was repaired, is not news), grouped by what happened. */
export function dayChanges(all: SystemChange[], m: Model): { k: StatusK; t: string; names: string[] }[] {
  const from = +new Date(m.gen || Date.now()) - 864e5;
  const by = new Map<string, SystemChange[]>();
  for (const c of all) if (+new Date(c.at) >= from) by.set(c.id, [c, ...(by.get(c.id) || [])]); // the list is newest first
  const out: Record<string, SystemChange[]> = {};
  for (const cs of by.values()) {
    const a = cs[0], z = cs[cs.length - 1], n = m.N[z.id], to = n ? n.state : z.to; // what is true now, not the last line of the log
    const was = stateWord(a.from), is = n ? nodeStatus(n).k : stateWord(to);
    let g: string | null;
    if (!n && /^קונטיינר בתחום/.test(String(z.title_he))) continue; // a passing container no one described: only in the full list
    if (z.kind === "gone") g = a.kind === "added" ? null : "gone";
    else if (a.kind === "added") g = "added";
    else if (a.from === to || (was === is && was !== "down")) g = null;
    else if (is === "down") g = n && isProblem(n) ? "broke" : "idle"; // stopped and nobody needs it: not a fault
    else if (is === "ok") g = was === "off" || was === "priv" ? "on" : "back";
    else g = is === "off" || is === "priv" ? is : "unk";
    if (g) (out[g] ||= []).push(z);
  }
  const name = (c: SystemChange) => (m.N[c.id] ? title(m.N[c.id]) : String(c.title_he || c.name || c.id).replace(/\s*\(.*$/, ""));
  const vague = (s: string) => /^קונטיינר בתחום/.test(s); // no one wrote what it is: named last
  return SAID.filter(([g]) => out[g]).map(([g, k, one, many]) => {
    const names = out[g].map(name).sort((p, q) => +vague(p) - +vague(q));
    return { k, t: names.length === 1 ? `דבר אחד ${one}` : `${names.length} דברים ${many}`, names };
  });
}

const TZ = "Asia/Jerusalem";
const fD = new Intl.DateTimeFormat("he-IL", { timeZone: TZ, day: "numeric", month: "numeric" });
const fY = new Intl.DateTimeFormat("he-IL", { timeZone: TZ, day: "numeric", month: "numeric", year: "numeric" });
const fT = new Intl.DateTimeFormat("he-IL", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });

/** A time in words relative to the scan (היום / אתמול / date), as the mockup says it; "לא ידוע" when there is none. */
export function when(iso: string | null | undefined, gen: string | null, dateOnly = false): string {
  if (!iso) return "לא ידוע";
  const d = new Date(iso);
  if (isNaN(+d)) return String(iso);
  const g = gen ? new Date(gen) : new Date();
  if (g.getFullYear() !== d.getFullYear()) return fY.format(d);
  const day = fD.format(d);
  const p = day === fD.format(g) ? "היום" : day === fD.format(new Date(+g - 864e5)) ? "אתמול" : day === fD.format(new Date(+g + 864e5)) ? "מחר" : day;
  return dateOnly || /^\d{4}-\d\d-\d\d$/.test(iso) ? p : `${p} ${fT.format(d)}`;
}

export const lastGood = (n: SystemNode) => (n.last_ok as string | undefined) || (n.state === "works" ? (n.last_checked as string | undefined) : null) || null;
