import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const api = vi.hoisted(() => ({ plan: null as unknown, fail: 0 }));
vi.mock("../system/systemApi", () => ({
  systemAvailable: async () => ({ published_at: null }),
  getSystem: async (kind: string) => {
    if (kind !== "plan") throw new Error("Server error (404)");
    if (api.fail) throw new Error(`Server error (${api.fail})`);
    return api.plan;
  },
}));
import { MgmtPlanPage } from "../plan/MgmtPlanPage";
import { MgmtPlanGoal, MgmtPlanKpis } from "../plan/MgmtPlanGoal";
import { MgmtPlanDoc } from "../plan/MgmtPlanDoc";
import { nextTarget, soon, type Kpi, type Plan } from "../plan/plan";

const kpi = (over: Partial<Kpi> = {}): Kpi => ({ name: "לומדים", now: 0, at: "2026-12-30", q: [6, 10, 10, 12], how: "ספירה.", ...over });
const plan = (): Plan => ({
  title: "תוכנית בדיקה", answer: "שיעור קבוע עד יוני", lede: "הסבר", review_url: "https://example.org/a", north: "active", north_why: "כי כן", updated: "2026-12-30T10:00+02:00",
  q_ends: ["2027-03-31", "2027-06-30", "2027-09-30", "2027-12-31"], ladder_rule: "אחד אחרי השני",
  ladder: [{ name: "מעגל", when: "15.2", for: "לומדים", what: "חמישה מפגשים", gate: "10 אישרו", kpi: "active" }],
  decisions: [{ q: "לפתוח?", rec: "13", text: "כן" }], stop: ["עוצרים אם אין אנשים"],
  goals: [{ id: "learners", name: "לומדים פעילים", why: "כאן מתחילים", kpis: ["active", "asked"], moves: [{ name: "אורח מתחיל", acts: [
    { t: "פעולה שעבר זמנה", who: "סוכן", by: "2027-01-05", done: "קרה" },
    { t: "פעולה קרובה", who: "אלרון", by: "2027-01-20", done: "קרה", tag: "שליחה באישורך" },
    { t: "פעולה רחוקה", who: "סוכן", by: "2027-06-01", done: "קרה" },
    { t: "פעולה שבוצעה", who: "סוכן", by: "2027-01-01", done: "קרה", st: "done" },
  ] }] }],
  kpis: { active: kpi({ auto: true }), asked: kpi({ name: "שאלות", now: null, q: [null, 3, 5, 8] }) },
  docs: [{ id: "full", name: "הדוח", blocks: [
    { h: 1, r: [{ t: "כותרת הדוח" }] }, { p: [{ t: "חשוב", b: 1 }, { t: " ו־" }, { t: "קישור", href: "https://example.org" }, { t: "רע", href: "javascript:alert(1)" }] },
    { head: [[{ t: "שם" }], [{ t: "כמה" }]], rows: [[[{ t: "א" }], [{ t: "7" }]]] },
  ] }],
});
const at = (path: string) => render(
  <MemoryRouter initialEntries={[path]}><Routes>
    <Route path="/m/plan" element={<MgmtPlanPage />} /><Route path="/m/plan/kpis" element={<MgmtPlanKpis />} />
    <Route path="/m/plan/doc/:id" element={<MgmtPlanDoc />} /><Route path="/m/plan/:goal" element={<MgmtPlanGoal />} />
  </Routes></MemoryRouter>,
);
beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-10T09:00:00") }); api.plan = plan(); });
afterEach(() => { cleanup(); vi.useRealTimers(); api.fail = 0; });

describe("Plan tab", () => {
  it("opens with the answer and the north number with its nearest target", async () => {
    at("/m/plan");
    expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe("שיעור קבוע עד יוני");
    const north = screen.getByRole("region", { name: "לומדים" });
    expect(north.textContent).toContain("היעד הקרוב: 6 עד 31.3");
  });
  it("shows only what is late or due soon, the late one says so, done ones are left out", async () => {
    at("/m/plan");
    const list = await screen.findByRole("list", { name: "מה עכשיו" });
    expect(within(list).getAllByRole("listitem").map((l) => l.querySelector(".sy-t")?.textContent)).toEqual(["פעולה שעבר זמנה", "פעולה קרובה"]);
    expect(list.textContent).toContain("היה צריך להיות עד 5.1");
    expect(screen.getByText(/בוצעו/).textContent).toBe("בוצעו 1 מתוך 4 פעולות");
    expect(screen.getByRole("link", { name: "לענות בעמוד ההחלטות" }).getAttribute("href")).toBe("https://example.org/a");
  });
  it("a goal lists its measures with a dash for the unmeasured, and every action with its proof", async () => {
    at("/m/plan/learners");
    const t = await screen.findByRole("table");
    expect(within(t).getByLabelText("עוד לא נמדד").textContent).toBe("–");
    expect(t.textContent).toContain("נמדד לבד, לאחרונה ב־30.12");
    expect(screen.getAllByText(/הצליח אם:/)).toHaveLength(4);
    expect(screen.getByText("בוצע")).toBeTruthy();
  });
  it("one screen holds all the measures", async () => {
    at("/m/plan/kpis");
    expect((await screen.findAllByRole("table")).length).toBe(1);
    expect(screen.getByText("שאלות")).toBeTruthy();
  });
  it("a report is drawn as text; only web links become links", async () => {
    at("/m/plan/doc/full");
    expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe("כותרת הדוח");
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/m/plan", "https://example.org"]);
    expect(screen.getByRole("cell", { name: "7" }).getAttribute("data-h")).toBe("כמה");
  });
  it("an unknown goal and a refused session are said plainly", async () => {
    at("/m/plan/nope");
    expect(await screen.findByText("היעד הזה לא נמצא בתוכנית.")).toBeTruthy();
    cleanup(); api.fail = 403;
    at("/m/plan");
    expect(await screen.findByText(/אין לך הרשאה/)).toBeTruthy();
  });
  it("the next target skips quarters without one, and ends with the year", () => {
    const p = plan();
    expect(nextTarget(p.kpis.asked, p.q_ends, "2027-01-10")).toEqual({ v: 3, by: "2027-06-30" });
    expect(nextTarget(p.kpis.active, p.q_ends, "2028-01-01")).toBeNull();
    expect(soon(p, "2027-05-20").map((a) => a.t)).toEqual(["פעולה שעבר זמנה", "פעולה קרובה", "פעולה רחוקה"]);
  });
});
