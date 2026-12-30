import { getSystem } from "../system/systemApi";
import { useLoad } from "../useLoad";
import { dm, today } from "../plan/plan";

// The daily distribution totals, collected by their own builder and served by the owner-only API.
// Totals only, no people. Nothing of them is in this bundle: the bundle is public, the numbers are not.
type Table = Record<string, Record<string, number>>;
interface Span { since?: string; opens: number }
export interface Item {
  kind: string; title: string; channel: string; at: string; code: string | null; film_id?: string; link?: string | null;
  groups?: number | null; numbers: Record<string, unknown>; nekuda: Record<string, number> | null;
}
export interface Planned { title: string; channel: string; at: string; film_id?: string; status?: string }
export interface Dist {
  updated: string; items_at?: string | null;
  sources: Record<string, { ok: boolean; at: string | null }>;
  labels?: { tap?: Record<string, string> };
  nekuda?: { steps_seen?: string[]; src_seen?: string[]; direct_since?: string | null; d7?: Table; prev7?: Table; first_screen?: { since: string; entries: number; pressed: Record<string, number>; left_without: number } | null };
  facebook?: { d7?: { views?: number | null; followers?: number | null; new_follows?: number | null } };
  youtube?: { subscribers?: number; growth?: { since: string | null; views: number | null } };
  itra?: { d7: Span; prev7: Span };
  plan?: Record<string, { name: string; now: number | null; target: number | null; target_by: string | null }>;
  items: Item[]; planned: Planned[]; not_measured: { id: string; what: string; fix: string }[];
}

export const useDist = () => useLoad<Dist>(() => getSystem<Dist>("distribution"), []);

export const CHANNEL: Record<string, string> = { facebook: "פייסבוק", youtube: "יוטיוב", whatsapp: "וואטסאפ", whatsapp_channel: "ערוץ הוואטסאפ" };
const ORDER = Object.keys(CHANNEL);
export const heList = (a: string[]) => a.map((x, i) => (i && i === a.length - 1 ? ` ו${x}` : i ? `, ${x}` : x)).join("");

/** A stamp's local calendar day: some carry an offset, the others are local already. */
export const dayOf = (at: string) => (/T.*(Z|[+-]\d\d:\d\d)$/.test(at) ? today(new Date(at)) : at.slice(0, 10));
export function shift(day: string, n: number) {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + n);
  return today(d);
}
/** The last whole day the numbers cover: the builder runs in the morning and leaves its own day out. */
export const lastDay = (d: Dist) => shift(dayOf(d.updated), -1);
/** The lists come from several readers at once: when one fails, both keep their last content. */
export const listNote = (d: Dist) => (d.items_at === d.updated ? "" : d.items_at ? `הרשימה נכונה ל־${dm(dayOf(d.items_at))}` : "הרשימה עוד לא נקראה");
export const isStale = (d: Dist, now: string) => dayOf(d.updated) < shift(now, -1);

const sum = (t: Table | undefined, step: string, src?: string[]) => Object.entries(t?.[step] ?? {}).reduce((n, [s, v]) => (!src || src.includes(s) ? n + v : n), 0);
const num = (v: unknown) => (typeof v === "number" ? v : null);

export interface Step { id: string; name: string; v: number | null; notes: string[]; none?: string; stop?: string }

/** A source that did not answer this morning keeps its last numbers, and the row says from when. */
function read(d: Dist, src: string, name = ""): string[] {
  const s = d.sources[src];
  return !s || s.ok || !s.at ? [] : [`${name}לא נקרא הבוקר, נכון ל־${dm(dayOf(s.at))}`];
}

function pressed(d: Dist): Step {
  const s: Step = { id: "press", name: "לחצו על משהו במסך הראשון", v: null, notes: [], none: "עוד לא נמדד" };
  const f = d.nekuda?.first_screen;
  if (!f) return d.nekuda?.steps_seen?.some((x) => x.startsWith("tap_")) ? { ...s, none: "המדידה התחילה" } : s;
  // Within its first week the counter covers fewer days than the other rows, and its first day is partial.
  const young = f.since >= shift(lastDay(d), -6);
  const taps = young ? f.pressed : Object.fromEntries(Object.keys(d.nekuda?.d7 ?? {}).filter((k) => k.startsWith("tap_")).map((k) => [k.slice(4), sum(d.nekuda?.d7, k)]));
  const all = Object.values(taps).reduce((a, b) => a + b, 0);
  const left = Math.max(0, (young ? f.entries : sum(d.nekuda?.d7, "entry")) - all);
  const top = Object.entries(taps).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${d.labels?.tap?.[k] ?? "כפתור אחר"} ${n}`).join(", ");
  return { ...s, v: all, none: undefined, notes: [...(young ? [`נמדד מ־${dm(shift(f.since, 1))}`] : []), ...(top ? [`לחצו קודם על: ${top}`] : []), `יצאו בלי ללחוץ ${left}`] };
}

/** From the post to the lesson, one row per step, over the last seven whole days. */
export function path(d: Dist): Step[] {
  const n = d.nekuda, fb = d.facebook?.d7, g = d.youtube?.growth, week = shift(lastDay(d), -6);
  const yt = g?.since ? num(g.views) : null, fbv = num(fb?.views);
  const never = "עוד לא נקרא", unlinked = n && !n.direct_since ? ["לא כולל מי שהגיע בלי קישור מסומן"] : [];
  const drive = d.not_measured.some((x) => x.id === "drive_lessons") ? ["שיעורים מ־Google Drive לא נספרים"] : [];
  const guest = (step: string) => (n?.d7 ? sum(n.d7, step) : null);
  const prev = (step: string) => (n?.prev7 ? [`שבוע קודם ${sum(n.prev7, step)}`] : []);
  // A guest without a marked link is counted only since direct_since, so a week before it is not comparable.
  const mixed = n?.direct_since && n.direct_since >= shift(week, -7) ? [`מ־${dm(n.direct_since)} נספרים גם מי שהגיע בלי קישור מסומן`] : null;
  const half = guest("watch_50"), second = guest("second_lesson");
  const rows: Step[] = [
    { id: "views", name: yt == null ? "צפיות בפייסבוק" : "צפיות בפייסבוק וביוטיוב", v: fbv == null && yt == null ? null : (fbv ?? 0) + (yt ?? 0), none: never,
      notes: [...(yt == null ? ["יוטיוב עוד לא נספר"] : [`פייסבוק ${fbv?.toLocaleString("en-US") ?? "לא נקרא"}`, `יוטיוב ${yt.toLocaleString("en-US")}${g!.since! > week ? ` מ־${dm(g!.since!)}` : ""}`]), ...read(d, "facebook", "פייסבוק "), ...read(d, "youtube", "יוטיוב ")] },
    { id: "itra", name: "פתחו את עטרא", v: num(d.itra?.d7.opens), none: never,
      notes: [...(d.itra ? [d.itra.prev7.since && d.itra.prev7.since > shift(week, -7) ? `שבוע קודם ${d.itra.prev7.opens}, נספר רק מ־${dm(d.itra.prev7.since)}` : `שבוע קודם ${d.itra.prev7.opens}`] : []), ...read(d, "itra")] },
    { id: "entry", name: "נכנסו לנקודה שלי", v: guest("entry"), none: never, notes: [...unlinked, ...(mixed ?? prev("entry")), ...read(d, "nekuda")] },
    pressed(d),
    { id: "lesson_start", name: "התחילו שיעור", v: guest("lesson_start"), none: never, notes: [...(half ? [`הגיעו לחצי ${half}`] : []), ...(second ? [`המשיכו לשיעור נוסף ${second}`] : []), ...drive, ...prev("lesson_start")] },
    { id: "signup_sent", name: "ביקשו להירשם", v: guest("signup_sent"), none: never, notes: prev("signup_sent") },
  ];
  const guests = rows.slice(2);
  const stop = guests.findIndex((s, i) => s.v === 0 && guests.slice(0, i).some((x) => (x.v ?? 0) > 0));
  // A step that is not measured hides where exactly people leave.
  if (stop > 0) guests[stop].stop = guests[stop - 1].v == null ? "נעצרים כאן או בשלב הקודם" : "כאן נעצרים";
  return rows;
}

/** The whole screen in one sentence. */
export function answer(d: Dist): string {
  const s = Object.fromEntries(path(d).map((x) => [x.id, x]));
  const { entry, press, lesson_start: lesson, signup_sent: asked } = s;
  if (entry.v == null) return "הכניסות לנקודה שלי עוד לא נקראו";
  if (entry.v === 0) return "השבוע לא נספרה אף כניסה לנקודה שלי";
  if (press.stop) return "נכנסים, אבל אף אחד לא לחץ על כלום";
  if (lesson.stop) return "נכנסים, אבל לא נספרה אף התחלת שיעור";
  const l = lesson.v === 1 ? "שיעור אחד התחיל השבוע" : `${lesson.v} שיעורים התחילו השבוע`;
  if (asked.stop) return `${l}, ועוד לא נשלחה בקשת הרשמה`;
  return asked.v === 1 ? `${l}, ונשלחה בקשת הרשמה אחת` : `${l}, ונשלחו ${asked.v} בקשות הרשמה`;
}

export interface Out {
  key: string; title: string; day: string; parts: { channel: string; n: number | null; link: string | null; top: number }[];
  seen: number | null; unit: string; of: number | null; entry: number | null; lesson: number | null;
}

/** A private WhatsApp send has recipients and no groups. */
function seenBy(x: Item): { n: number | null; unit: string } {
  if (x.channel !== "whatsapp") return { n: num(x.numbers.views), unit: "צפיות" };
  const groups = x.groups !== 0, n = num(groups ? x.numbers.groups_read : x.numbers.read);
  return { n, unit: groups ? (n === 1 ? "קבוצה פתחה" : "קבוצות פתחו") : n === 1 ? "נמען פתח" : "נמענים פתחו" };
}

/** One row per film over all its posts; every other item is its own row. Newest first. */
export function published(d: Dist): Out[] {
  const by = new Map<string, Out>();
  d.items.forEach((x, i) => {
    const key = x.film_id ? `film-${x.film_id}` : `item-${i}`;
    const { n, unit } = seenBy(x);
    const o = by.get(key) ?? { key, title: x.title, day: dayOf(x.at), parts: [], seen: null, unit, of: x.channel === "whatsapp" ? x.groups ?? null : null, entry: null, lesson: null };
    const part = o.parts.find((p) => p.channel === x.channel);
    // Two posts of one film on one channel are one part; its link opens the one more people saw.
    if (part) {
      if (x.link && (!part.link || (n ?? 0) > part.top)) Object.assign(part, { link: x.link, top: n ?? 0 });
      part.n = part.n == null && n == null ? null : (part.n ?? 0) + (n ?? 0);
    } else o.parts.push({ channel: x.channel, n, link: x.link ?? null, top: n ?? 0 });
    if (n != null) o.seen = (o.seen ?? 0) + n;
    if (x.nekuda) {
      o.entry = (o.entry ?? 0) + (x.nekuda.entry ?? 0);
      o.lesson = (o.lesson ?? 0) + (x.nekuda.lesson_start ?? 0);
    }
    by.set(key, o);
  });
  for (const o of by.values()) o.parts.sort((a, b) => ORDER.indexOf(a.channel) - ORDER.indexOf(b.channel));
  return [...by.values()].sort((a, b) => b.day.localeCompare(a.day));
}

export interface Next { key: string; title: string; at: string; parts: { channel: string; at: string; status: string; late: boolean }[] }
const STATUS: Record<string, string> = { armed: "עולה לבד", held: "מוחזק עד אישור שלך", manual: "אתה שולח מהטלפון" };

/** What is still to go out, one row per film; `now` is local time as YYYY-MM-DDTHH:MM. */
export function planned(d: Dist, now: string): Next[] {
  const by = new Map<string, Next>();
  d.planned.forEach((p, i) => {
    const key = p.film_id ?? `p-${i}`;
    const o = by.get(key) ?? { key, title: p.title, at: p.at, parts: [] };
    o.parts.push({ channel: p.channel, at: p.at, status: STATUS[p.status ?? ""] ?? "עוד לא מוכן", late: p.at.slice(0, 16) < now });
    by.set(key, o);
  });
  return [...by.values()].sort((a, b) => a.at.localeCompare(b.at));
}

export interface ChannelRow { id: string; name: string; seen: number | null; unit?: string; entry: number | null; lesson: number | null; none?: string }

/** Where guests came from in the last seven whole days. Unknown is not zero: a post without a marked link hides who came from it, and a channel nobody ever came from may simply have unmarked links. */
export function channels(d: Dist): ChannelRow[] {
  const t = d.nekuda?.d7, from = shift(lastDay(d), -6);
  const recent = d.items.filter((x) => dayOf(x.at) >= from);
  const row = (id: string, name: string, seen: number | null, src: string[], over: Partial<ChannelRow> = {}): ChannelRow => {
    const e = sum(t, "entry", src), known = d.nekuda?.src_seen,
      hidden = !t || (e === 0 && (recent.some((x) => x.channel === id && !x.code) || (!!known && !src.some((x) => known.includes(x)))));
    return { id, name, seen, entry: hidden ? null : e, lesson: hidden ? null : sum(t, "lesson_start", src), ...over };
  };
  const groups = recent.filter((x) => x.channel === "whatsapp" && x.groups !== 0).map((x) => num(x.numbers.groups_read)).filter((x): x is number => x != null);
  const main = [
    row("facebook", "פייסבוק", num(d.facebook?.d7?.views), ["fb_page", "fb_group", "fb_story"]),
    row("youtube", "יוטיוב", d.youtube?.growth?.since ? num(d.youtube.growth.views) : null, ["yt"], { none: "עוד לא נספר" }),
    row("whatsapp", "וואטסאפ", groups.length ? Math.max(...groups) : null, ["wa"], { unit: "קבוצות" }),
    row("itra", "עטרא", num(d.itra?.d7.opens), ["itra"]),
    row("site", "האתר שלנו", null, ["root", "welcome"], { none: "אין" }),
  ];
  const rest = [row("eshet", "אשת חיל", null, ["eshet"], { none: "אין" }), row("email", "אימייל", null, ["email"], { none: "אין" }), row("direct", "בלי קישור מסומן", null, ["direct"], { none: "אין" }), row("other", "אחר", null, ["other"], { none: "אין" })];
  return [...main, ...rest.filter((r) => (r.entry ?? 0) > 0)];
}
