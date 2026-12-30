import { getSystem } from "../system/systemApi";
import { useLoad } from "../useLoad";

// The 2027 plan, written by its own builder and served by the owner-only API. Nothing of it is in this
// bundle: the bundle is public, the plan is not.
export interface Kpi {
  name: string; now: number | null; at: string; q: (number | null)[]; how: string;
  note?: string; auto?: boolean; unit?: string; down?: boolean;
}
export interface Act { t: string; who: string; by: string; done: string; tag?: string; st?: "done" }
export interface Goal {
  id: string; name: string; why: string; kpis: string[];
  frame?: { h: string; items: string[] }[];
  moves: { name: string; acts: Act[] }[];
}
export interface Run { t: string; b?: 1; href?: string }
export interface Block { h?: number; r?: Run[]; p?: Run[]; q?: Run[]; ul?: Run[][]; ol?: Run[][]; head?: Run[][]; rows?: Run[][][] }
export interface Plan {
  title: string; answer: string; lede: string; review_url: string; north: string; north_why: string; updated: string; q_ends: string[];
  ladder_rule: string; ladder: { name: string; when: string; for: string; what: string; gate: string; kpi: string }[];
  decisions: { q: string; rec: string; text: string }[];
  stop: string[]; goals: Goal[]; kpis: Record<string, Kpi>;
  docs: { id: string; name: string; blocks: Block[] }[];
}

export const usePlan = () => useLoad<Plan>(() => getSystem<Plan>("plan"), []);

/** The local calendar day as YYYY-MM-DD, comparable with the plan's dates. */
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const dm = (iso: string) => `${+iso.slice(8, 10)}.${+iso.slice(5, 7)}`;
export const num = (v: number, k: Kpi) => v.toLocaleString("en-US") + (k.unit === "%" ? "%" : "");

/** A measured number whose source has not answered for over two days: the screen then says when it was measured. */
export const isOld = (k: Kpi, day: string) => !!k.auto && Date.parse(day) - Date.parse(k.at) > 2 * 864e5;

/** The nearest quarter end that has a target; null once the year is over. */
export function nextTarget(k: Kpi, ends: string[], day: string): { v: number; by: string } | null {
  const i = ends.findIndex((e, n) => e >= day && k.q[n] != null);
  return i < 0 ? null : { v: k.q[i] as number, by: ends[i] };
}

export const allActs = (p: Plan) => p.goals.flatMap((g) => g.moves.flatMap((m) => m.acts.map((a) => ({ ...a, goal: g }))));
export const isLate = (a: Act, day: string) => a.st !== "done" && a.by < day;

/** What is on the table now: open actions that are late or due within three weeks, the earliest first. */
export function soon(p: Plan, day: string) {
  const end = new Date(`${day}T12:00:00`);
  end.setDate(end.getDate() + 21);
  return allActs(p).filter((a) => a.st !== "done" && a.by <= today(end)).sort((a, b) => a.by.localeCompare(b.by));
}
