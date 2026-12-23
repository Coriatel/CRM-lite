import type { SystemNode } from "./systemApi";
import { groupStatus, isAuto, isOld, isProblem, nodeStatus, title, type Model } from "./model";

// The curated service map of the approved mockup (v4d): named services backed by real records (ids) or a whole domain (g),
// the links between them, and the four outcomes the owner cares about. A link counts as verified only when the map has an edge.
// `crit` = the parts without which the outcome itself stops, by each part's own card ("if it stops"). Only they decide the headline.
export interface Svc { id: string; o: string; t: string; s: string; ids?: string[]; g?: string; ext?: 1; crit?: string[] }
export interface Link { a: string; b: string; l: string; ty: "f" | "u" | "n" | "x"; ok: boolean }
export interface Outcome { id: string; t: string; ok: string; r: string; stop: string }

export const SVC: Svc[] = [
  { id: "rec", o: "lesson", t: "הקלטות השיעורים", s: "Google Drive: שם נשמרת כל הקלטה", ids: ["ext:google-drive"], ext: 1 },
  { id: "pipe", o: "lesson", t: "מסלול השיעור", s: "לוקח הקלטה חדשה ומעביר אותה בשלבים", ids: ["windmill:flow:f/media_pipeline/lesson_pipeline_v2", "windmill:schedule:f/media_pipeline/schedule_drive_poller"] },
  { id: "stt", o: "lesson", t: "תמלול", s: "הופך את הדיבור בשיעור לטקסט", g: "lessons-transcription" },
  { id: "sum", o: "lesson", t: "סיכומים", s: "כותב ובודק סיכום לכל שיעור", g: "lesson-summaries" },
  { id: "lib", o: "lesson", t: "ספריית אתערותא", s: "המאגר של כל השיעורים", g: "itaruta-library",
    crit: ["site:itaruta.merkazneshama.co.il", "sys-unit:transcriptor-api", "container:yafutsu-db", "user-unit:itaruta-library-docker"] },
  { id: "nek", o: "lesson", t: "נקודה שלי", s: "האתר שבו הלומדים לומדים", g: "nekuda",
    crit: ["site:nekuda.merkazneshama.co.il", "sys-unit:nekuda-edge", "sys-unit:nekuda-bff", "container:nekuda-production-directus-1", "container:nekuda-production-postgres-1"] },
  { id: "vid", o: "lesson", t: "Vimeo ו־YouTube", s: "מנגנים את הווידאו של השיעורים", ids: ["ext:vimeo", "ext:youtube"], ext: 1 },
  { id: "mon", o: "owner", t: "ניטור ובריאות", s: "בודק כל הזמן שהמערכת עובדת", g: "monitoring" },
  { id: "rep", o: "owner", t: "דיווחים אליך", s: "בוקר, שבוע ותקלות", g: "owner-reports", crit: ["sys-unit:mn-os-health-notify"] },
  { id: "tg", o: "owner", t: "טלגרם", s: "ערוץ ההתראות אליך", ids: ["ext:telegram"], ext: 1, crit: ["ext:telegram"] },
  { id: "wa", o: "owner", t: "וואטסאפ", s: "הודעות אליך ולקבוצות", ids: ["ext:whatsapp", "container:wa-bridge"], ext: 1, crit: ["container:wa-bridge"] },
  { id: "nai", o: "ai", t: "נשמה AI", s: "הסוכן שעונה על שאלות", ids: ["site:agent.konena.com", "container:agent-shim-owui-v1", "sys-unit:nai-shim", "sys-unit:nai-owui"],
    crit: ["site:agent.konena.com", "container:agent-shim-owui-v1", "sys-unit:nai-shim", "sys-unit:nai-owui"] },
  { id: "may", o: "ai", t: "מעיינותיך", s: "מאגר המקורות שהסוכן מחפש בו", ids: ["sys-unit:mayenotecha-api", "container:mayenotecha-db"] },
  { id: "claude", o: "ai", t: "Claude", s: "מודל השפה שכותב ועונה", ids: ["ext:anthropic"], ext: 1, crit: ["ext:anthropic"] },
  { id: "give", o: "donation", t: "עמוד התרומה", s: "שם תורמים, גם מתוך נקודה שלי", ids: ["site:give.merkazneshama.co.il", "user-unit:donations"], crit: ["site:give.merkazneshama.co.il", "user-unit:donations"] },
  { id: "tak", o: "donation", t: "תקבול", s: "חברת הסליקה שגובה את התשלום", ids: ["ext:takbull"], ext: 1, crit: ["ext:takbull"] },
  { id: "hook", o: "donation", t: "קליטת התשלום", s: "תהליך אוטומטי שרושם כל תשלום", ids: ["n8n:takbul-webhook-001", "n8n:takbul-newinvoice-001"], crit: ["n8n:takbul-webhook-001", "n8n:takbul-newinvoice-001"] },
  { id: "crm", o: "donation", t: "רשימת התורמים (CRM)", s: "אנשי הקשר, התורמים והקבלות", ids: ["container:hycrm-directus", "container:hycrm-directus-db"], crit: ["container:hycrm-directus", "container:hycrm-directus-db"] },
  { id: "books", o: "donation", t: "הנהלת החשבונות", s: "הספרים של העמותה", ids: ["container:heshbonot"], crit: ["container:heshbonot"] },
];
const LINK_DEFS: [string, string, string, Link["ty"]][] = [
  ["rec", "pipe", "שולח הקלטות אל", "f"], ["pipe", "stt", "מעביר לתמלול", "f"], ["stt", "sum", "שולח תמלול אל", "f"], ["sum", "lib", "מפרסם סיכום ב", "f"],
  ["lib", "nek", "מספקת שיעורים ל", "f"], ["pipe", "vid", "מעלה וידאו אל", "f"], ["pipe", "wa", "מודיע בסיום ב", "n"], ["sum", "claude", "כותב בעזרת", "u"],
  ["nai", "claude", "עונה בעזרת", "u"], ["nai", "may", "מחפש מקורות ב", "u"], ["mon", "rep", "מעביר ממצאים אל", "f"], ["rep", "wa", "שולח אליך ב", "u"],
  ["rep", "tg", "שולח אליך ב", "u"], ["nek", "give", "לומדים תורמים דרך", "x"], ["give", "tak", "גובה דרך", "u"], ["tak", "hook", "מודיע על תשלום אל", "f"],
  ["hook", "crm", "רושם קבלה ב", "f"], ["crm", "books", "מעביר לספרים", "f"],
];
export const OUTCOMES: Outcome[] = [
  { id: "lesson", t: "השיעור מגיע ללומדים", ok: "השיעורים זמינים ללומדים", r: "שיעור", stop: "השיעורים לא מגיעים ללומדים כרגיל" },
  { id: "donation", t: "תרומה הופכת להכנסה", ok: "אפשר לתרום, והתשלום נרשם", r: "תרומה", stop: "יש תקלה במסלול התרומות" },
  { id: "ai", t: "שאלה מקבלת תשובה", ok: "נשמה AI עונה על שאלות", r: "שאלה", stop: "נשמה AI לא עונה כרגיל" },
  { id: "owner", t: "תקלה מגיעה אליך", ok: "התראות ודיווחים מגיעים אליך", r: "תקלה", stop: "ההתראות לא מגיעות אליך כרגיל" },
];
// The same services told as a route, in the order things really happen (approved sketch 2, 23.12).
export interface Stop { id: string; t: string; s: string }
export const STOPS: Record<string, Stop[]> = {
  lesson: [
    { id: "rec", t: "הרב מלמד ב־Google Meet", s: "ההקלטה נשמרת לבד ב־Google Drive" },
    { id: "pipe", t: "המחשב שלנו מוצא את ההקלטה", s: "בודק כל רבע שעה אם יש שיעור חדש" },
    { id: "vid", t: "הווידאו עולה ל־Vimeo", s: "שם הלומדים צופים בו" },
    { id: "stt", t: "הדיבור הופך לטקסט", s: "על כרטיס המסך שלנו, בלי תשלום לכל שיעור" },
    { id: "sum", t: "נכתב סיכום ונבדק", s: "סוכן אחד כותב, סוכן אחר בודק מול התמלול" },
    { id: "lib", t: "השיעור נכנס לספרייה", s: "אתערותא: וידאו, תמלול, סיכום וחיפוש" },
    { id: "nek", t: "הלומדים רואים אותו בנקודה שלי", s: "לצד השאלות, הסדנאות והקבוצות" },
  ],
  donation: [
    { id: "give", t: "אדם נכנס לעמוד התרומה", s: "גם מתוך נקודה שלי" },
    { id: "tak", t: "התשלום נגבה בתקבול", s: "חברת הסליקה, שירות חיצוני" },
    { id: "hook", t: "התשלום נקלט אצלנו", s: "תהליך אוטומטי רושם כל תשלום" },
    { id: "crm", t: "התורם נרשם ברשימת התורמים", s: "אנשי הקשר, התורמים והקבלות" },
    { id: "books", t: "ההכנסה נרשמת בספרי העמותה", s: "הנהלת החשבונות" },
  ],
  ai: [
    { id: "nai", t: "השאלה מגיעה לנשמה AI", s: "הסוכן שעונה על שאלות" },
    { id: "may", t: "הוא מחפש מקורות במעיינותיך", s: "מאגר המקורות שלנו" },
    { id: "claude", t: "Claude כותב את התשובה", s: "מודל השפה, שירות חיצוני" },
  ],
  owner: [
    { id: "mon", t: "המערכת בודקת את עצמה", s: "בדיקות אוטומטיות מחפשות מה נעצר" },
    { id: "rep", t: "מה שדורש אותך הופך להודעה", s: "סיכום הבוקר ודיווח על תקלות" },
    { id: "tg", t: "ההודעה נשלחת בטלגרם", s: "ערוץ ההתראות אליך" },
    { id: "wa", t: "או בוואטסאפ", s: "הודעות אליך ולקבוצות" },
  ],
};
export const SV: Record<string, Svc> = Object.fromEntries(SVC.map((s) => [s.id, s]));
export const OC: Record<string, Outcome> = Object.fromEntries(OUTCOMES.map((o) => [o.id, o]));

export interface Services { m: Model; sets: Record<string, Set<string>>; links: Link[] }

export function buildServices(m: Model, edges: { from: string; to: string }[]): Services {
  const G = Object.fromEntries(m.groups.map((g) => [g.id, g]));
  const sets: Record<string, Set<string>> = {};
  for (const s of SVC) {
    const ids = s.ids ? s.ids.filter((i) => m.N[i]) : s.g && G[s.g] ? (G[s.g].node_ids || G[s.g].component_ids || []).filter((i) => m.N[i]) : [];
    sets[s.id] = new Set(ids);
  }
  const links = LINK_DEFS.map(([a, b, l, ty]) => ({ a, b, l, ty, ok: edges.some((e) => (sets[a].has(e.from) && sets[b].has(e.to)) || (sets[b].has(e.from) && sets[a].has(e.to))) }));
  return { m, sets, links };
}

export function svcStatus(x: Services, s: Svc): { k: "ok" | "care" | "down" | "unk"; p: SystemNode[] } {
  const g = s.g && x.m.groups.find((gr) => gr.id === s.g);
  const ns = [...x.sets[s.id]].map((i) => x.m.N[i]);
  const p = ns.filter(isProblem);
  if (s.crit) { // one critical part decides: stopped = the service does not work, missing or not measured = not known, whatever the others say
    const cs = s.crit.map((i) => x.m.N[i]), ks = cs.map((n) => (n ? nodeStatus(n).k : "unk"));
    if (ks.includes("down")) return { k: "down", p: [...new Set([...cs.filter((_, i) => ks[i] === "down"), ...p])] };
    if (ks.includes("unk")) return { k: "unk", p };
    return { k: p.length ? "care" : "ok", p };
  }
  if (p.length) return g ? groupStatus(g, x.m) : { k: p.every(isAuto) ? "care" : "down", p }; // a failed run of an automatic step is not a stopped station
  return ns.some((n) => nodeStatus(n).k === "ok") ? { k: "ok", p: [] } : { k: "unk", p: [] };
}

/** What a station shows: a part that failed is said even when another part of the station was not measured. */
export const shownK = (z: ReturnType<typeof svcStatus>) => (z.k === "unk" && z.p.length ? "care" : z.k);

export const svcOf = (x: Services, n: SystemNode) => SVC.filter((s) => x.sets[s.id].has(n.id));

// What stops if this service stops: data flows forward (a -> b); a "uses" link spreads backward (b stops -> a stops);
// notifications and the cross-outcome donation link do not spread.
export function downstream(x: Services, id: string): Svc[] {
  const seen = new Set<string>(), q = [id];
  while (q.length) {
    const cur = q.shift()!;
    for (const k of x.links) {
      const nxt = k.ty === "f" && k.a === cur ? k.b : k.ty === "u" && k.b === cur ? k.a : null;
      if (nxt && nxt !== id && !seen.has(nxt)) { seen.add(nxt); q.push(nxt); }
    }
  }
  return [...seen].map((i) => SV[i]);
}
/** The stations of a route that get nothing to work on while an earlier one is stopped: the work goes from a to b on both kinds of link. */
export function heldAfter(x: Services, stops: Stop[], stopped: string[]): Set<string> {
  const at = (id: string) => stops.findIndex((p) => p.id === id), held = new Set<string>(), q = [...stopped];
  while (q.length) {
    const cur = q.shift()!;
    for (const l of x.links) if (l.a === cur && l.ty !== "x" && at(l.b) > at(cur) && !held.has(l.b)) { held.add(l.b); q.push(l.b); }
  }
  return held;
}
export const outcomesOf = (x: Services, id: string): Outcome[] => [...new Set([SV[id].o, ...downstream(x, id).map((s) => s.o)])].map((o) => OC[o]);

export function outcomeStatus(x: Services, o: Outcome) {
  const ss = SVC.filter((s) => s.o === o.id).map((s) => ({ s, st: svcStatus(x, s) }));
  const down = ss.filter((z) => z.st.k === "down"), care = ss.filter((z) => z.st.k === "care");
  const isKey = (z: { s: Svc }) => !!z.s.crit, unk = ss.filter((z) => z.st.k === "unk");
  const k: "ok" | "care" | "down" | "unk" = down.some(isKey) ? "down" : unk.some(isKey) ? "unk" : down.length || care.length || unk.some((z) => z.st.p.length) ? "care" : "ok";
  return {
    k,
    probs: [...down, ...care, ...unk].flatMap((z) => z.st.p),
    unkS: unk.map((z) => z.s),
    unkKey: unk.filter(isKey).map((z) => z.s),
    unvL: x.links.filter((l) => !l.ok && (SV[l.a].o === o.id || SV[l.b].o === o.id)),
  };
}

export const OLD_T = "לא ידוע מה המצב עכשיו", OLD_S = "הבדיקה אמורה לרוץ בכל שעה, ולא רצה.";
/** The one line at the top of the home page: is the system working. Said only from a fresh scan. */
export function headline(x: Services, open: number, now = Date.now()): { k: "ok" | "down" | "unk"; t: string; s: string } {
  if (isOld(x.m, now)) return { k: "unk", t: OLD_T, s: OLD_S };
  const care = open ? (open === 1 ? "דבר אחד צריך טיפול." : `${open} דברים צריכים טיפול.`) : "";
  const stopped = OUTCOMES.filter((o) => outcomeStatus(x, o).k === "down");
  if (stopped.length) return { k: "down", t: stopped[0].stop, s: [...stopped.slice(1).map((o) => `${o.stop}.`), care].filter(Boolean).join(" ") };
  const sites = x.m.nodes.filter((n) => n.kind === "site" && isProblem(n));
  if (sites.length) return { k: "down", t: sites.length === 1 ? `${title(sites[0])} לא נפתח` : `${sites.length} אתרים לא נפתחים`, s: care };
  const blind = OUTCOMES.flatMap((o) => outcomeStatus(x, o).unkKey);
  if (blind.length) return { k: "unk", t: "לא ידוע אם הכול עובד", s: [`אין כרגע תוצאת בדיקה של ${blind.map((s) => s.t).join(", ")}.`, care].filter(Boolean).join(" ") };
  const paused = SVC.filter((s) => (s.crit || []).some((i) => ["maint", "off"].includes(nodeStatus(x.m.N[i]).k)));
  return { k: "ok", t: "המערכת עובדת", s: [paused.length ? `הופסק בכוונה: ${paused.map((s) => s.t).join(", ")}.` : "", care].filter(Boolean).join(" ") };
}
