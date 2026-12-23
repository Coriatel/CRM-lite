import { describe, it, expect, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

vi.mock("../../contexts/AuthContext", () => ({
  useAuth: () => ({ user: { uid: "u", email: "x@example.org", displayName: "יעל בדויה", role: "Administrator" } }),
}));
const api = vi.hoisted(() => ({ ok: null as null | { published_at: string | null }, map: null as unknown, sec: null as unknown, perm: null as unknown, fail: 0, secFail: 0 }));
vi.mock("../system/systemApi", () => ({
  systemAvailable: async () => api.ok,
  getSystem: async (kind: string) => {
    if (kind === "permissions") return api.perm;
    if (kind === "security") {
      if (api.secFail) throw new Error(`Server error (${api.secFail})`);
      return api.sec ?? { generated_at: null, findings: [] };
    }
    if (api.fail) throw new Error(`Server error (${api.fail})`);
    return api.map;
  },
}));

import { MgmtShell } from "../MgmtShell";
import { MgmtSystemPage } from "../system/MgmtSystemPage";
import { MgmtSystemAll } from "../system/MgmtSystemAll";
import { MgmtSystemItem } from "../system/MgmtSystemItem";
import { MgmtSystemMap } from "../system/MgmtSystemMap";
import { MgmtSystemDecide } from "../system/MgmtSystemDecide";
import { matches, openAt } from "../system/inventory";
import type { SystemNode } from "../system/systemApi";
import { itemHref } from "../system/SystemHead";
import { buildServices, headline, OUTCOMES, STOPS, SV, SVC } from "../system/services";
import { buildModel, dayChanges, groupStatus, nodeStatus, title, W } from "../system/model";

afterEach(() => {
  cleanup();
  api.ok = null;
  api.map = null;
  api.sec = null;
  api.perm = null;
  api.fail = 0;
  api.secFail = 0;
  localStorage.clear();
});

const shell = () =>
  render(
    <MemoryRouter initialEntries={["/m/today"]}>
      <Routes>
        <Route path="m" element={<MgmtShell />}>
          <Route path="today" element={<p>היום</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
const links = () => Array.from(document.querySelectorAll('a[href="/m/system"]'));

describe("System tab in the shell", () => {
  it("is hidden when the API does not answer this session (not the owner, offline, no route)", async () => {
    api.ok = null;
    shell();
    await new Promise((r) => setTimeout(r, 0));
    expect(links()).toHaveLength(0);
  });
  it("appears in the side rail and the phone bar when the API answers", async () => {
    api.ok = { published_at: "2026-11-26T12:00:00Z" };
    shell();
    await waitFor(() => expect(links()).toHaveLength(2));
  });
});

describe("System page (home)", () => {
  const node = (id: string, extra: Record<string, unknown>) => ({ id, kind: "site", name: id, ...extra });
  const map = () => ({
    _meta: { generated_at: new Date().toISOString() },
    nodes: [
      node("a", { state: "works", title_he: "אתר עובד" }),
      node("b", { state: "failing", title_he: "אתר שנופל" }),
      node("c", { kind: "service", state: "not running", verdict: "needed", title_he: "שירות נחוץ", owner_label_he: "עדי" }),
      node("d", { kind: "workflow", state: "not running", verdict: "candidate to retire", title_he: "תהליך ישן" }),
      node("site:heshbon.merkazneshama.co.il", { state: "failing", title_he: "חשבונות" }),
      node("e", { state: "unknown", kind: "external", title_he: "שירות חיצוני: Vimeo" }),
    ],
    edges: [],
    groups: [
      { id: "g1", name_he: "תחום תקין", purpose_he: "עושה משהו", node_ids: ["a"] },
      { id: "g2", name_he: "תחום עם תקלה", node_ids: ["a", "b"] },
    ],
  });

  it("lists what is broken first, with its consequence and owner, in the owner's words", async () => {
    api.map = map();
    render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
    const broken = await screen.findByRole("list", { name: "מה צריך טיפול" });
    const text = broken.textContent || "";
    expect(text).toContain("אתר שנופל");
    expect(text).toContain("לא נפתח");
    expect(text).toContain("שירות נחוץ");
    expect(text).toContain("לא רץ, ומישהו צריך אותו");
    expect(text).toContain("של עדי");
    expect(text).not.toContain("אתר עובד");
    expect(text).not.toContain("חשבונות"); // owner 12.11: private on purpose, not broken
    expect(document.body.textContent).not.toContain("מושבת");
  });
  it("parks retire candidates in a fold, and counts what is not measured", async () => {
    api.map = map();
    render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
    await screen.findByText(/לא רצים, ומחכים לניקוי או להחלטה/);
    const body = document.body.textContent || "";
    expect(body).toContain("תהליך ישן");
    expect(body).toMatch(/1\s*דברים במצב „לא ידוע”/);
  });
  it("says what changed, newest first: what it was, when, and where; a removed thing is not a link", async () => {
    const m = map(), now = m._meta.generated_at;
    const row = (id: string, x: object) => ({ at: now, id, title_he: id, group: "g2", kind: "state", from: "works", to: "failing", ...x });
    api.map = { ...m, changes: [row("b", { title_he: "אתר שנופל" }), row("new", { kind: "added", title_he: "כלי חדש", from: null, to: "works" }), row("old", { kind: "gone", title_he: "כלי ישן", to: null }), row("a", {}), row("c", {}), row("d", { title_he: "השישי" })] };
    render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
    const rows = Array.from((await screen.findByRole("list", { name: "כל השינויים", hidden: true })).querySelectorAll("li"));
    expect(rows).toHaveLength(6);
    expect(rows[0].textContent).toMatch(/לא עובד.*אתר שנופל.*קודם: עובד.*היום.*תחום עם תקלה/);
    expect(rows[0].querySelector("a")?.getAttribute("href")).toBe(itemHref("b"));
    expect(rows[1].textContent).toContain("נוסף למערכת");
    expect(rows[2].textContent).toContain("ירד מהמערכת");
    expect(rows[2].querySelector("a")).toBeNull();
    const day = Array.from(screen.getByRole("list", { name: "מה השתנה מאתמול" }).querySelectorAll(":scope > li")).map((li) => li.textContent);
    expect(day[0]).toMatch(/2 דברים הפסיקו לעבוד.*אתר שנופל · שירות נחוץ/); // "a" already works again, and "d" is retired: it went off
    expect(day.join()).toContain("דבר אחד נוסף למערכת");
    expect(day.join()).toContain("דבר אחד ירד מהמערכת");
  });
  it("no change is said, and a map from before the history says nothing", async () => {
    const m = map();
    api.map = { ...m, _meta: { ...m._meta, changes_since: m._meta.generated_at }, changes: [] };
    render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
    expect((await screen.findByRole("list", { name: "מה השתנה מאתמול" })).textContent).toBe("שום דבר לא השתנה.");
    cleanup();
    api.map = map();
    render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
    await screen.findByRole("list", { name: "מה צריך טיפול" });
    expect(screen.queryByRole("list", { name: "מה השתנה מאתמול" })).toBeNull();
  });
  it("shows the checks card in the map's own words: folded while things move, open when stuck, absent on an old map", async () => {
    const m = map(), at = m._meta.generated_at, rows = [{ k: "זמן רגיל", v: "17 דקות משליחת שינוי ועד אישור" }];
    const fold = async (status?: string) => {
      cleanup();
      api.map = status ? { ...m, ci: { at, status, rows } } : m;
      render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
      await screen.findByRole("list", { name: "מה צריך טיפול" });
      return screen.queryByText(/הבדיקות לפני כל עדכון בנקודה שלי/)?.closest("details") ?? undefined;
    };
    const care = await fold("care");
    expect(care?.open).toBe(false);
    expect(care?.querySelector("summary")?.textContent).toContain("עובד, צריך טיפול");
    expect(care?.textContent).toMatch(/נמדד היום/);
    expect(care?.querySelector("dl")?.textContent).toBe("זמן רגיל17 דקות משליחת שינוי ועד אישור");
    expect((await fold("down"))?.open).toBe(true);
    expect(await fold()).toBeUndefined();
  });
  it("describes the system in chapters: what each area does, and how many need care", async () => {
    const m = map();
    (m.groups[0] as Record<string, unknown>).about = { does: "מגיש את השיעורים", who: "לומדים", if_stops: "אין שיעור" };
    api.map = { ...m, chapters: [{ id: "x", title_he: "מה שהלומדים פוגשים", groups: ["g1"] }, { id: "y", title_he: "מאחורי הקלעים", groups: ["g2", "missing"] }] };
    render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
    const one = (await screen.findByText("מה שהלומדים פוגשים")).closest("details")!;
    expect(one.textContent).toContain("מגיש את השיעורים");
    expect(one.querySelector("a")?.getAttribute("href")).toBe("/m/system/all?g=g1");
    const two = screen.getByText("מאחורי הקלעים").closest("details")!;
    expect(two.querySelector("summary")?.textContent).toContain("אחד צריך טיפול");
    expect(two.querySelectorAll("li")).toHaveLength(1);
    expect(two.textContent).toContain("אתר שנופל: לא נפתח");
    expect([one.open, two.open]).toEqual([false, false]); // the fault itself is in the list of what needs care
    cleanup();
    api.map = { ...m, chapters: [{ id: "x", title_he: "מה שהלומדים פוגשים", groups: ["g1"] }] };
    render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
    expect((await screen.findByText("תחומים נוספים")).closest("details")!.textContent).toContain("תחום עם תקלה");
  });
  it("something that stopped and that nobody needs is not shown as a fault among the changes", async () => {
    const m = map();
    m.nodes.push(node("idle", { state: "not running", verdict: "candidate to retire", title_he: "כלי שפרש" }));
    api.map = { ...m, changes: [{ at: m._meta.generated_at, id: "idle", kind: "state", from: "works", to: "not running" }] };
    render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
    const text = (await screen.findByRole("list", { name: "מה השתנה מאתמול" })).textContent;
    expect(text).toContain("דבר אחד נעצר, ואין בו צורך");
    expect(text).toContain("לא רץ");
    expect(text).not.toContain("לא עובד עכשיו");
  });
  it("the map's own reason beats a guess from the state", async () => {
    const m = map();
    (m.nodes[1] as Record<string, unknown>).reason_he = "הכתובת לא נמצאת";
    api.map = m;
    render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
    const text = (await screen.findByRole("list", { name: "מה צריך טיפול" })).textContent || "";
    expect(text).toContain("הכתובת לא נמצאת");
    expect(text).not.toContain("לא נפתח");
  });
  it("an old security scan says that it is old", async () => {
    api.map = map();
    const at = (days: number) => new Date(Date.now() - days * 864e5).toISOString();
    const findings = [{ id: "f1", severity: "high", what_he: "דלת פתוחה" }];
    api.sec = { generated_at: at(27), findings };
    render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
    expect(await screen.findByText(/הבדיקה הזאת ישנה/)).toBeTruthy();
    cleanup();
    api.sec = { generated_at: at(2), findings };
    render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
    await screen.findByText(/נמדד/);
    expect(screen.queryByText(/הבדיקה הזאת ישנה/)).toBeNull();
    cleanup();
    api.sec = { generated_at: at(27), findings: findings.map((f) => ({ ...f, checked_at: at(0) })) };
    render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
    await screen.findByText(/נמדד/);
    expect(screen.queryByText(/הבדיקה הזאת ישנה/)).toBeNull();
  });
  const h1 = () => screen.findByRole("heading", { level: 1 }).then((e) => (e.textContent || "").replace(/\s+/g, " "));
  // A map in which every named service and every area of the four routes was measured as working.
  const whole = () => {
    const m = map();
    const ids = [...new Set(SVC.flatMap((s) => [...(s.ids || []), ...(s.crit || []), ...(s.g ? [`svc:${s.g}`] : [])]))];
    return {
      ...m,
      nodes: [...m.nodes, ...ids.map((id) => node(id, { kind: id.split(":")[0] === "site" ? "site" : "service", state: "works", title_he: `חלק ${id}` }))],
      groups: [...m.groups, ...SVC.filter((s) => s.g).map((s) => ({ id: s.g!, name_he: s.t, node_ids: [`svc:${s.g}`, `job:${s.g}`, ...(s.crit || [])] }))],
    };
  };
  const home = (x: object) => { cleanup(); api.map = x; render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>); };
  it("the headline answers whether the system works: a stopped outcome, a site that is down, all well, or not known", async () => {
    const m = whole(), fine = m.nodes.filter((n) => n.id !== "b");
    home({ ...m, nodes: [...m.nodes.filter((n) => n.id !== "site:give.merkazneshama.co.il"), node("site:give.merkazneshama.co.il", { state: "failing", title_he: "עמוד התרומה", failing_since: m._meta.generated_at })] });
    await waitFor(async () => expect(await h1()).toContain("יש תקלה במסלול התרומות"));
    const broken = screen.getByRole("list", { name: "מה צריך טיפול" }).textContent || "";
    expect(broken).toMatch(/עמוד התרומה.*מאז היום/);
    expect(broken).not.toContain("לא ידוע");
    expect(broken).toContain("פוגע במסלול: תרומה הופכת להכנסה");
    home(m);
    await waitFor(async () => expect(await h1()).toContain("אתר שנופל לא נפתח"));
    home({ ...m, nodes: fine });
    await waitFor(async () => expect(await h1()).toBe("המערכת עובדת"));
    expect(document.body.textContent).toContain("דבר אחד צריך טיפול.");
    home({ ...m, nodes: fine, _meta: { generated_at: new Date(Date.now() - 5 * 36e5).toISOString() } });
    await waitFor(async () => expect(await h1()).toContain("לא ידוע מה המצב עכשיו"));
    expect(document.body.textContent).not.toContain("המערכת עובדת");
  });
  it("never says that the system works while a service of a route failed or was not measured", async () => {
    const m = whole(), fine = m.nodes.filter((n) => n.id !== "b");
    const withState = (id: string, state: string) => ({ ...m, nodes: fine.map((n) => (n.id === id ? { ...n, state } : n)) });
    const says = (nodes: unknown[]) => { const model = buildModel({ ...m, nodes } as never); return headline(buildServices(model, []), 0).t; };
    const crit = OUTCOMES.flatMap((o) => SVC.filter((s) => s.o === o.id).flatMap((s) => s.crit || []).map((id) => [id, o.stop] as const));
    expect(crit.length).toBeGreaterThan(20);
    for (const [id, stop] of crit) { // every critical part by itself, while all the others work
      expect([id, says(withState(id, "failing").nodes)]).toEqual([id, stop]);
      expect([id, says(withState(id, "unknown").nodes)]).toEqual([id, "לא ידוע אם הכול עובד"]);
      expect([id, says(fine.filter((n) => n.id !== id))]).toEqual([id, "לא ידוע אם הכול עובד"]);
      expect([id, says(withState(id, "maintenance").nodes)]).toEqual([id, "המערכת עובדת"]);
    }
    for (const id of ["svc:nekuda", "svc:itaruta-library", "ext:youtube", "ext:vimeo"]) expect([id, says(withState(id, "failing").nodes)]).toEqual([id, "המערכת עובדת"]); // needs care, and stops nobody
    home(withState("sys-unit:nekuda-edge", "maintenance")); // stopped on purpose: no alarm, and it is said
    await waitFor(async () => expect(await h1()).toBe("המערכת עובדת"));
    expect(document.body.textContent).toContain("הופסק בכוונה: נקודה שלי.");
    cleanup(); // a failed part next to a critical part that was not measured: the station names the failure
    api.map = { ...m, nodes: fine.map((n) => (n.id === "user-unit:itaruta-library-docker" ? { ...n, state: "unknown" } : n.id === "svc:itaruta-library" ? { ...n, state: "failing" } : n)) };
    render(<MemoryRouter initialEntries={["/m/system/map?o=lesson&s=lib"]}><MgmtSystemMap /></MemoryRouter>);
    const st = await screen.findByRole("region", { name: "ספריית אתערותא" });
    expect(st.textContent).toMatch(/חלק svc:itaruta-library: .*חלק חיוני אחר בתחנה לא נבדק מכאן/);
    expect(document.body.textContent).toContain("תחנה אחת צריכה טיפול.");
    for (const id of ["ext:takbull", "sys-unit:nekuda-bff"]) {
      home(withState(id, "unknown"));
      await waitFor(async () => expect(await h1()).toBe("לא ידוע אם הכול עובד"));
      expect(document.body.textContent).toContain("אין כרגע תוצאת בדיקה של");
    }
    home({ ...m, nodes: fine.filter((n) => n.id !== "ext:takbull") }); // the part is gone from the map: not known, never "works"
    await waitFor(async () => expect(await h1()).toBe("לא ידוע אם הכול עובד"));
    home({ ...m, nodes: [...fine, node("job:nekuda", { kind: "timer", state: "failing" })] }); // a failed scheduled run needs care and stops nothing
    await waitFor(async () => expect(await h1()).toBe("המערכת עובדת"));
  });
  it("an old scan: its real day, no green dots, and the routes do not say that they work", async () => {
    const m = { ...whole(), _meta: { generated_at: new Date(Date.now() - 49 * 36e5).toISOString() } };
    home({ ...m, _meta: { generated_at: new Date(Date.now() - 5 * 36e5).toISOString() } });
    await screen.findByText("המערכת לפי תחומים");
    expect(document.querySelectorAll(".sy-area > summary > .sy-dot-ok")).toHaveLength(0);
    for (const at of [m, { ...m, _meta: { generated_at: new Date(Date.now() - 5 * 36e5).toISOString() } }]) {
      cleanup(); api.map = at;
      render(<MemoryRouter initialEntries={["/m/system/map"]}><MgmtSystemMap /></MemoryRouter>);
      await screen.findByRole("list", { name: "התחנות: השיעור מגיע ללומדים" });
      expect(document.body.textContent).not.toMatch(/כל התחנות עובדות/);
      expect(document.querySelectorAll(".sy-route > li > .sy-dot-ok")).toHaveLength(0);
      expect(document.querySelectorAll(".sy-st-ok")).toHaveLength(0);
    }
  });
  it("the changes tell what is true now, and an intentional stop is called that", () => {
    const now = new Date().toISOString();
    const m = buildModel({ _meta: { generated_at: now }, edges: [], groups: [], nodes: [
      { id: "a", kind: "container", name: "a", state: "works", title_he: "ממשק" }, { id: "b", kind: "container", name: "b", state: "off on purpose", title_he: "ניסוי" },
    ] });
    const ch = (id: string, to: string) => ({ at: now, id, kind: "state" as const, from: "works", to });
    expect(dayChanges([ch("a", "failing"), ch("b", "off on purpose")], m).map((d) => [d.t, d.names])).toEqual([["דבר אחד הופסק בכוונה", ["ניסוי"]]]);
  });
  it("a question without a plain title is shown as the question itself, with its reason", async () => {
    home({ ...map(), questions: [{ n: 1, text_he: "לתקן אותה או להפסיק אותה?", reason_he: "היא נכשלת בכל לילה.", default_he: "לתקן", node_ids: ["a"] }] });
    expect((await screen.findByRole("region", { name: "מחכה לך" })).textContent).toMatch(/לתקן אותה או להפסיק אותה\?.*היא נכשלת בכל לילה.*ההצעה: לתקן/);
  });
  it("what waits for the owner is first, with one button; with none it says so, and an old map says nothing", async () => {
    const q = (n: number, x = {}) => ({ n, title_he: `שאלה ${n}`, text_he: "t", default_he: "להשאיר", ...x });
    home({ ...map(), questions: [q(1, { status: "decided" }), q(2), q(3)] });
    const box = await screen.findByRole("region", { name: "מחכה לך" });
    expect(box.textContent).toMatch(/שאלה 2.*ההצעה: להשאיר.*ועוד החלטה אחת אחריה/);
    expect(screen.getByRole("link", { name: "להחליט" }).getAttribute("href")).toBe("/m/system/decide");
    home({ ...map(), questions: [] });
    expect((await screen.findByRole("region", { name: "מחכה לך" })).textContent).toContain("אין כרגע החלטה שמחכה לך");
    expect(screen.queryByRole("link", { name: "להחליט" })).toBeNull();
    home(map());
    await screen.findByRole("list", { name: "מה צריך טיפול" });
    expect(screen.queryByRole("region", { name: "מחכה לך" })).toBeNull();
  });
  it("shows only the high security findings, and a security failure does not hide the rest", async () => {
    api.map = map();
    api.sec = { generated_at: new Date().toISOString(), findings: [
      { id: "f1", severity: "high", what_he: "שם ציבורי מצביע על שרת ישן", needs_owner: true },
      { id: "f2", severity: "low", what_he: "ממצא קטן" },
    ] };
    render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
    const hi = await screen.findByRole("list", { name: "ממצאי אבטחה דחופים" });
    expect(hi.textContent).toContain("שם ציבורי מצביע על שרת ישן");
    expect(hi.textContent).toContain("צריך אותך");
    expect(document.body.textContent).not.toContain("ממצא קטן");
    cleanup();
    api.secFail = 503;
    render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
    await screen.findByRole("list", { name: "מה צריך טיפול" });
    await screen.findByText(/ממצאי האבטחה לא נטענו/);
  });
  it("403 is worded as no permission, not as an error", async () => {
    api.fail = 403;
    render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
    await waitFor(() => expect(screen.getByText(/אין לך הרשאה/)).toBeTruthy());
  });
  it("other failures offer a retry", async () => {
    api.fail = 503;
    render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
    await waitFor(() => expect(screen.getByText("ניסיון נוסף")).toBeTruthy());
  });
});

describe("System list (כל מה שיש במערכת)", () => {
  const nodes = [
    { id: "s1", kind: "site", name: "a.example.org", state: "works", title_he: "אתר אחד", owner_label_he: "עדי" },
    { id: "s2", kind: "site", name: "b.example.org", state: "failing", title_he: "אתר שנופל", owner_label_he: "המערכת" },
    { id: "w1", kind: "workflow", name: "flow", state: "works", title_he: "תהליך לילה", owner_label_he: "המערכת", schedule_he: "כל לילה" },
    { id: "x1", kind: "external", name: "vimeo", state: "unknown", title_he: "Vimeo", owner_label_he: "המערכת" },
  ];
  const all = (q = "") =>
    render(
      <MemoryRouter initialEntries={[`/m/system/all${q}`]}>
        <Routes>
          <Route path="/m/system/all" element={<MgmtSystemAll />} />
        </Routes>
      </MemoryRouter>,
    );
  const count = () => (document.querySelector(".sy-count")?.textContent || "").replace(/\s+/g, " ");

  it("lists everything, the broken first, and the sub-tabs link home", async () => {
    api.map = { _meta: { generated_at: new Date().toISOString() }, nodes, edges: [], groups: [] };
    all();
    await screen.findByText(/מציג/);
    expect(count()).toContain("מציג 4 מתוך 4");
    const titles = Array.from(document.querySelectorAll(".sy-cards summary .sy-t")).map((e) => e.textContent);
    expect(titles[0]).toContain("אתר שנופל");
    expect(document.querySelector('a[href="/m/system"] .sy-d')?.textContent).toBe("תמונת מצב");
  });
  it("saved view, whose chips and search narrow the list", async () => {
    api.map = { _meta: { generated_at: new Date().toISOString() }, nodes, edges: [], groups: [] };
    all("?view=sites");
    await screen.findByText(/מציג/);
    expect(count()).toContain("מציג 2 מתוך 2");
    screen.getAllByRole("button", { name: /^עדי/ })[0].click();
    await waitFor(() => expect(count()).toContain("מציג 1 מתוך 2"));
    cleanup();
    all("?q=לילה");
    await screen.findByText(/מציג/);
    expect(count()).toContain("מציג 1 מתוך 4");
  });
  it("S5b: on the phone the filters sit in a sheet; a chosen one shows as a removable chip; area and kind filter", async () => {
    api.map = { _meta: { generated_at: new Date().toISOString() }, nodes: nodes.map((n) => ({ ...n, group: n.kind === "site" ? "crm" : "nekuda" })), edges: [], groups: [{ id: "crm", name_he: "אנשי קשר" }, { id: "nekuda", name_he: "נקודה שלי" }] };
    all();
    await screen.findByText(/מציג/);
    expect(screen.queryByRole("combobox", { name: "סוג" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "מסננים" }));
    const sh = screen.getByRole("dialog", { name: "סינון" });
    fireEvent.change(screen.getByRole("combobox", { name: "אזור במפה" }), { target: { value: "reach" } });
    expect(sh.textContent).toContain("להציג 2");
    fireEvent.change(screen.getByRole("combobox", { name: "סוג" }), { target: { value: "אתר" } });
    fireEvent.click(screen.getByRole("button", { name: /להציג/ }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.querySelector(".sy-count")?.textContent).toMatch(/מציג\s*2\s*מתוך\s*4/);
    expect(screen.getByRole("button", { name: "מסננים" }).textContent).toContain("2");
    fireEvent.click(screen.getByRole("button", { name: "הסרת מסנן אזור במפה" }));
    expect(screen.getByRole("button", { name: "מסננים" }).textContent).toContain("1");
  });
  it("the phone table mode sorts by a header", async () => {
    api.map = { _meta: { generated_at: new Date().toISOString() }, nodes, edges: [], groups: [] };
    all("?sort=name");
    await screen.findByText(/מציג/);
    screen.getByRole("button", { name: "טבלה" }).click();
    const th = await screen.findByRole("columnheader", { name: /שם/ });
    expect(th.getAttribute("aria-sort")).toBe("ascending");
    const first = () => document.querySelector("tbody tr td")?.textContent || "";
    expect(first()).toContain("אתר אחד");
    th.querySelector("button")!.click();
    await waitFor(() => expect(screen.getByRole("columnheader", { name: /שם/ }).getAttribute("aria-sort")).toBe("descending"));
    expect(first()).not.toContain("אתר אחד");
  });
});

describe("side-by-side fixes (#236 review)", () => {
  const gen = new Date().toISOString();
  const twins = [
    { id: "s:1", kind: "site", name: "dev.flow.one.example", state: "works", title_he: "סביבת פיתוח של Flow" },
    { id: "s:2", kind: "site", name: "dev.flow.two.example", state: "works", title_he: "סביבת פיתוח של Flow" },
    { id: "s:3", kind: "site", name: "solo.example", state: "works", title_he: "אתר יחיד", serves: { text_he: "הלומדים" } },
  ];
  const all = () =>
    render(
      <MemoryRouter initialEntries={["/m/system/all"]}>
        <Routes>
          <Route path="/m/system/all" element={<MgmtSystemAll />} />
        </Routes>
      </MemoryRouter>,
    );
  it("two records with the same title show their technical names; a unique title does not", async () => {
    api.map = { _meta: { generated_at: gen }, nodes: twins, edges: [], groups: [] };
    all();
    await screen.findByText(/מציג/);
    const body = document.body.textContent || "";
    expect(body).toContain("dev.flow.one.example");
    expect(body).toContain("dev.flow.two.example");
    const solo = Array.from(document.querySelectorAll(".sy-cards summary")).find((s) => s.textContent?.includes("אתר יחיד"));
    expect(solo?.textContent).not.toContain("solo.example");
  });
  it("a purpose inferred from the domain says so", async () => {
    api.map = { _meta: { generated_at: gen }, nodes: twins, edges: [], groups: [] };
    all();
    await screen.findByText(/מציג/);
    screen.getByRole("button", { name: "טבלה" }).click();
    await screen.findByRole("table");
    expect(Array.from(document.querySelectorAll("thead th")).map((t) => t.textContent)).toEqual(["שם", "מצב"]);
    fireEvent.click(screen.getByRole("button", { name: /עמודות/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: "מטרה" }));
    await waitFor(() => expect(Array.from(document.querySelectorAll("thead th")).map((t) => t.textContent)).toEqual(["שם", "מצב", "מטרה"]));
    expect(document.querySelector("tbody")?.textContent).toContain("לפי התחום: הלומדים");
  });
  it("security layers are numbered outside-in", async () => {
    api.map = { _meta: { generated_at: gen }, nodes: [], edges: [], groups: [] };
    api.sec = { generated_at: gen, layers: {}, findings: [] };
    render(
      <MemoryRouter initialEntries={["/m/system/map?v=sec"]}>
        <Routes>
          <Route path="/m/system/map" element={<MgmtSystemMap />} />
        </Routes>
      </MemoryRouter>,
    );
    const ol = await screen.findByRole("list", { name: "שכבות ההגנה" });
    const first = ol.querySelector("li")?.textContent || "";
    expect(first).toMatch(/^1\s*הכניסה מהאינטרנט/);
    expect(ol.querySelectorAll("li")).toHaveLength(12);
  });
});

describe("needed against running", () => {
  it("the list filter finds what runs for nothing, what should run and does not, and what has no card", () => {
    const n = (card?: unknown) => ({ id: "x", kind: "timer", name: "x", state: "works", card }) as never;
    expect(matches(n({ mismatch: "runs for nothing" }), { card: "nothing" })).toBe(true);
    expect(matches(n({ mismatch: "should run" }), { card: "stands" })).toBe(true);
    expect(matches(n({ mismatch: null }), { card: "nothing" })).toBe(false);
    expect(matches(n(), { card: "none" })).toBe(true);
    expect(matches(n({ mismatch: null }), { card: "none" })).toBe(false);
  });
});

describe("System item sheet", () => {
  const id = "windmill:flow:f/media_pipeline/x";
  const data = () => ({
    _meta: { generated_at: new Date().toISOString() },
    nodes: [
      { id, kind: "workflow", name: "f/media_pipeline/x", state: "failing", title_he: "מסלול בדיקה", why_he: "מעביר הקלטה הלאה", group: "g1", schedule_he: "כל שעה", failing_since: new Date().toISOString() },
      { id: "site:a", kind: "site", name: "a.example.org", state: "works", title_he: "אתר שתלוי בו" },
    ],
    edges: [{ from: "site:a", to: id, rel: "uses" }],
    groups: [{ id: "g1", name_he: "תחום בדיקה", node_ids: [id] }],
  });
  const at = (path: string) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/m/system/item/*" element={<MgmtSystemItem />} />
        </Routes>
      </MemoryRouter>,
    );

  it("opens a record whose id has slashes and colons, in the mockup's sections", async () => {
    api.map = data();
    at(itemHref(id));
    await screen.findByRole("heading", { level: 1, name: /מסלול בדיקה/ });
    const body = document.body.textContent || "";
    expect(screen.getByRole("link", { name: /כל הריצות שלו ב-Windmill/ }).getAttribute("href")).toContain("/runs/f/media_pipeline/x?");
    for (const t of ["מה זה עושה ולמי זה עוזר", "צריך אותו?", "מצב עכשיו", "מקומו במסלול השירות", "של מי", "רץ אוטומטית ואיפה בשרת", "מזהה, תאריכים ומקורות"]) expect(body).toContain(t);
    expect(body).toContain("נכשל מאז");
    expect(body).toContain("כל שעה");
    const dep = screen.getAllByRole("link", { name: "אתר שתלוי בו" })[0];
    expect(dep.getAttribute("href")).toBe(itemHref("site:a"));
    expect(screen.getByRole("link", { name: "תחום בדיקה" }).getAttribute("href")).toBe("/m/system/all?g=g1");
  });
  it("links to the part itself: a site's address, the runs of a Windmill process, nothing for the rest", () => {
    const at = (n: object) => openAt(n as SystemNode)?.href;
    expect(at({ id: "site:a", kind: "site", address: { url: "https://a.example.org/" } })).toBe("https://a.example.org/");
    expect(at({ id: "site:a", kind: "site", address: { url: "javascript:alert(1)" } })).toBeUndefined();
    expect(at({ id: "windmill:flow:f/media_pipeline/x", kind: "workflow" })).toBe("https://windmill.konena.com/runs/f/media_pipeline/x?workspace=admins");
    expect(at({ id: "windmill:schedule:f/host/y", kind: "workflow" })).toBe("https://windmill.konena.com/runs?schedule_path=f%2Fhost%2Fy&workspace=admins");
    expect(at({ id: "user-unit:z", kind: "user-timer" })).toBeUndefined();
  });
  it("section 7: a site's entry and the account it runs as come from the access data, the registries from the map", async () => {
    const d = data();
    Object.assign(d.nodes[1], { scope: "system", registered: { estate: "yes", health: "no", awareness: "na" } });
    api.map = d;
    api.perm = { identities: [{ id: "user:root", label_he: "מנהל השרת", sudo: "full" }], sites: [{ id: "site:a", observed: "basic_or_login_401", note_he: "סיסמה אחת לכולם" }], shared_authority: [] };
    at(itemHref("site:a"));
    await screen.findByText("כניסה בסיסמה");
    const body = document.body.textContent || "";
    for (const t of ["הרשאות ואבטחה", "סיסמה אחת לכולם", "מנהל השרת", "הרשאת מנהל: שליטה מלאה", "רשום", "לא נמצא ברישום", "לא רלוונטי"]) expect(body).toContain(t);
  });
  it("section 7 still opens before the access data is published", async () => {
    api.map = data();
    at(itemHref("site:a"));
    await screen.findByText("הנתונים נאספים");
    expect(document.body.textContent).not.toContain("רץ בהרשאות של");
  });
  it("decisions tab: only open questions, by consequence and proposal, badge on the tab, and the item points to it", async () => {
    const d = { ...data(), questions: [
      { n: 1, group: "g1", text_he: "לתקן או להפסיק?", default_he: "לתקן", reason_he: "נכשל בכל ריצה", node_ids: [id], decided_today: [] },
      { n: 2, group: "g1", text_he: "שאלה שהוכרעה", default_he: "x", node_ids: ["site:a"], decided_today: ["site:a"] },
      { n: 3, group: "g1", text_he: "שאלה עם תשובה", answer: "כן", node_ids: [] },
    ] };
    api.map = d;
    render(
      <MemoryRouter initialEntries={["/m/system/decide"]}>
        <Routes>
          <Route path="/m/system/decide" element={<MgmtSystemDecide />} />
        </Routes>
      </MemoryRouter>,
    );
    const list = await screen.findByRole("list", { name: "החלטות פתוחות" });
    expect(list.querySelectorAll(":scope > li")).toHaveLength(1);
    expect(list.textContent).toContain("מסלול בדיקה:");
    expect(list.textContent).toContain("משהו פעיל תלוי בו.");
    expect(list.textContent).toContain("ההצעה: לתקן");
    expect(document.body.textContent).toContain("2 שכבר הוכרעו לא מוצגות");
    expect(screen.getByRole("link", { name: /מחכה להחלטה שלך/ }).textContent).toContain("1");
    expect(list.querySelector("a")?.getAttribute("href")).toBe(itemHref(id));
    cleanup();
    at(itemHref(id));
    expect((await screen.findAllByText("מחכה לך")).some((e) => e.tagName === "DT")).toBe(true);
    expect(document.body.textContent).toContain("ההצעה: לתקן");
  });
  it("decisions tab: a question written in plain words is shown with its number, without the technical text, and names things in Hebrew", async () => {
    api.map = { ...data(), questions: [{ n: 4, group: "g1", title_he: "הניסוי עדיין נמשך?", text_he: "text-with-unit-names.timer", default_he: "להשאיר", reason_he: "כי עוד לא נאמר שהסתיים", node_ids: [id], decided_today: [] }] };
    render(<MemoryRouter initialEntries={["/m/system/decide"]}><MgmtSystemDecide /></MemoryRouter>);
    const list = await screen.findByRole("list", { name: "החלטות פתוחות" });
    expect(list.textContent).toContain("4. הניסוי עדיין נמשך?");
    expect(list.textContent).toContain("כי עוד לא נאמר שהסתיים");
    expect(list.textContent).not.toContain("text-with-unit-names");
    expect(list.querySelector("a")?.textContent).toContain("מסלול בדיקה");
  });
  it("while the map carries no questions, the decisions sub-tab and the item's row are hidden, with no placeholder text", async () => {
    api.map = data();
    at(itemHref(id));
    await screen.findByRole("heading", { level: 1, name: /מסלול בדיקה/ });
    expect(screen.queryByRole("link", { name: /מחכה להחלטה שלך/ })).toBeNull();
    expect(screen.getByRole("link", { name: /כל מה שיש במערכת/ })).toBeTruthy();
    expect(document.body.textContent).not.toContain("מחכה לך");
    expect(document.body.textContent).not.toContain("מתפרסמות");
  });
  it("with a card: why, for whom and whether it is needed come first, and the technical sections are folded", async () => {
    const d = data();
    Object.assign(d.nodes[0], { card: { why_he: "שומר עותק של ההקלטות", for_he: "הלומדים", if_stops_he: "לא יהיה עותק", need: "not needed", expect: "off", next_he: "אפשר להסיר אחרי גיבוי", confidence: "low", evidence: ["notes.md:12"], at: "2026-12-23", mismatch: "runs for nothing" } });
    api.map = d;
    at(itemHref(id));
    await screen.findByRole("heading", { level: 2, name: "כרטיס הרכיב" });
    const card = screen.getByText("למה הוא קיים").closest("dl")!;
    for (const t of ["שומר עותק של ההקלטות", "הלומדים", "אם מסירים אותו", "לא. ובינתיים הוא עדיין פועל", "אפשר להסיר אחרי גיבוי", "השערה"]) expect(card.textContent).toContain(t);
    expect(screen.getByRole("heading", { level: 1, name: /מסלול בדיקה/ }).parentElement!.textContent).toContain("כבר אין בו צורך");
    const fold = screen.getByText("הפרטים הטכניים").closest("details")!;
    expect(fold.open).toBe(false);
    expect(fold.textContent).toContain("notes.md:12");
    expect(card.textContent).not.toContain("notes.md");
    expect(fold.textContent).not.toContain("מה זה עושה");
  });
  it("without a card the page is as before: no card heading, nothing folded", async () => {
    api.map = data();
    at(itemHref(id));
    await screen.findByRole("heading", { level: 1, name: /מסלול בדיקה/ });
    expect(screen.queryByText("כרטיס הרכיב")).toBeNull();
    expect(document.querySelector("details")).toBeNull();
  });
  it("an unknown id says so", async () => {
    api.map = data();
    at(itemHref("nope:1"));
    await screen.findByText(/לא נמצא בשם/);
  });
  it("home rows link to the sheet", async () => {
    api.map = data();
    render(<MemoryRouter><MgmtSystemPage /></MemoryRouter>);
    const broken = await screen.findByRole("list", { name: "מה צריך טיפול" });
    expect(broken.querySelector("a")?.getAttribute("href")).toBe(itemHref(id));
  });
});

describe("System map (list form)", () => {
  const data = () => ({
    _meta: { generated_at: new Date().toISOString() },
    nodes: [
      { id: "site:give.merkazneshama.co.il", kind: "site", name: "give", state: "failing", title_he: "עמוד התרומה" },
      { id: "ext:takbull", kind: "external", name: "takbull", state: "unknown", title_he: "תקבול" },
    ],
    edges: [{ from: "site:give.merkazneshama.co.il", to: "ext:takbull", rel: "uses" }],
    groups: [],
  });
  const at = (path: string) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/m/system/map" element={<MgmtSystemMap />} />
        </Routes>
      </MemoryRouter>,
    );
  it("starts from one route, with the four a tap away; a broken key service marks its route down", async () => {
    api.map = data();
    at("/m/system/map?det=1"); // the old address of the list form
    const nav = await screen.findByRole("navigation", { name: "המסלולים" });
    const tabs = Array.from(nav.querySelectorAll("a"));
    expect(tabs).toHaveLength(4);
    expect(tabs[0].getAttribute("aria-current")).toBe("true");
    expect(tabs.find((t) => t.getAttribute("href") === "/m/system/map?o=donation")?.textContent).toContain(W.down);
    expect(screen.getByRole("list", { name: "התחנות: השיעור מגיע ללומדים" }).querySelectorAll(":scope > li")).toHaveLength(7);
    expect(screen.getByRole("list", { name: "עוד דרכים להסתכל" }).querySelector('a[href="/m/system/map?ly=struct"]')).toBeTruthy();
  });
  it("every service of the chart is a station of exactly one route, so no component's link leads nowhere", () => {
    const st = Object.entries(STOPS).flatMap(([o, ps]) => ps.map((p) => `${o}:${p.id}`));
    expect([...st].sort()).toEqual(SVC.map((s) => `${s.o}:${s.id}`).sort());
  });
  it("a station that works after a stopped one says that it waits; a tap opens a station, a second one closes it", async () => {
    const d = data();
    api.map = { ...d, nodes: d.nodes.map((n) => (n.id === "ext:takbull" ? { ...n, state: "works" } : n)) };
    at("/m/system/map?o=donation");
    const chain = await screen.findByRole("list", { name: "התחנות: תרומה הופכת להכנסה" });
    const li = chain.querySelectorAll(":scope > li");
    expect(li[0].textContent).toContain(W.down);
    expect(li[1].textContent).toContain("מחכה לתחנה שנעצרה");
    fireEvent.click(li[1].querySelector("a")!);
    const open = await screen.findByRole("region", { name: SV.tak.t });
    expect(open.textContent).toContain("מי עושה את העבודה");
    fireEvent.click(screen.getByRole("list", { name: "התחנות: תרומה הופכת להכנסה" }).querySelector('a[aria-expanded="true"]')!);
    await waitFor(() => expect(screen.queryByRole("region", { name: SV.tak.t })).toBeNull());
  });
  it("an open station shows its verified and unverified links, and what is wrong with it", async () => {
    api.map = data();
    at("/m/system/map?o=donation&s=give");
    const chain = await screen.findByRole("list", { name: "התחנות: תרומה הופכת להכנסה" });
    expect(chain.textContent).toContain("עמוד התרומה גובה דרך תקבול");
    expect(chain.textContent).not.toMatch(/גובה דרך תקבולעוד לא אימתנו/);
    expect(chain.textContent).toMatch(/לומדים תורמים דרך עמוד התרומהעוד לא אימתנו/);
    const focus = screen.getByRole("region", { name: "עמוד התרומה" });
    expect(focus.textContent).toContain("עמוד התרומה: לא נפתח");
  });
});

describe("System map: the drawn atlas (S7b)", () => {
  const data = () => ({
    _meta: { generated_at: new Date().toISOString() },
    nodes: [
      { id: "site:give.merkazneshama.co.il", kind: "site", name: "give", state: "failing", title_he: "עמוד התרומה", group: "crm", owner_label_he: "עדי" },
      { id: "a1", kind: "workflow", name: "a1", state: "works", title_he: "תהליך שיעור", group: "nekuda", owner_label_he: "הרב" },
      { id: "b1", kind: "timer", name: "b1", state: "unknown", title_he: "משימת גיבוי", group: "backups" },
    ],
    edges: [{ from: "a1", to: "site:give.merkazneshama.co.il", rel: "calls", confidence: "high", purpose_he: "לומדים תורמים" }],
    groups: [
      { id: "crm", name_he: "אנשי קשר", purpose_he: "רשימת אנשים", node_ids: ["site:give.merkazneshama.co.il"] },
      { id: "nekuda", name_he: "נקודה שלי", purpose_he: "אתר הלמידה", node_ids: ["a1"] },
      { id: "backups", name_he: "גיבויים", purpose_he: "עותקים", node_ids: ["b1"] },
    ],
  });
  const at = (path: string) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/m/system/map" element={<MgmtSystemMap />} />
        </Routes>
      </MemoryRouter>,
    );
  it("five areas from above, the five layers, and the routes one link away", async () => {
    api.map = data();
    at("/m/system/map?ly=struct");
    const box = await screen.findByTestId("atlas");
    expect(box.querySelectorAll("[data-z]")).toHaveLength(5);
    expect(box.querySelectorAll("svg.sy-al > path")).toHaveLength(1);
    const nav = screen.getByRole("navigation", { name: "שכבות המפה" });
    expect(Array.from(nav.querySelectorAll("a")).map((a) => a.textContent)).toEqual(["מבנה", "מצב", "מסלולים", "של מי", "קומות"]);
    expect(box.querySelector('[data-z="reach"]')?.textContent).toContain("תקלה אחת");
    expect(box.querySelector('[data-z="learn"]')?.textContent).toContain("נקודה שלי");
    expect(document.querySelector('a.sy-backlink[href="/m/system/map"]')).toBeTruthy();
    expect(screen.getByRole("complementary", { name: "מבט על" }).textContent).toContain("עמוד התרומה");
  });
  it("an area opens its domains; the crumbs go back up", async () => {
    api.map = data();
    at("/m/system/map?z=reach");
    const box = await screen.findByTestId("atlas");
    const dom = Array.from(box.querySelectorAll("a")).find((a) => a.getAttribute("href") === "/m/system/map?z=reach&d=crm");
    expect(dom?.textContent).toContain("אנשי קשר");
    expect(screen.getByRole("navigation", { name: "איפה אני במפה" }).querySelector('a[href="/m/system/map?ly=struct"]')).toBeTruthy();
  });
  it("only the נקודה שלי domain links to its automatic test report", async () => {
    api.map = data();
    const r = at("/m/system/map?z=learn&d=nekuda");
    await screen.findByTestId("atlas");
    expect(screen.getByRole("link", { name: "דוח הבדיקות האוטומטיות של האתר" }).getAttribute("href")).toBe("/allure/");
    r.unmount();
    at("/m/system/map?z=reach&d=crm");
    await screen.findByTestId("atlas");
    expect(screen.queryByRole("link", { name: "דוח הבדיקות האוטומטיות של האתר" })).toBeNull();
  });
  it("routes number the steps of one chain and grey the areas it does not pass; whose counts per person", async () => {
    api.map = data();
    const r = at("/m/system/map?ly=routes&o=donation");
    const box = await screen.findByTestId("atlas");
    expect(box.querySelector('[data-z="reach"] .sy-steps')?.textContent).toContain("עמוד התרומה");
    expect(box.querySelector('[data-z="agents"]')?.className).toContain("sy-off");
    expect(screen.getByRole("link", { name: "המסלול הזה, תחנה אחר תחנה" }).getAttribute("href")).toBe("/m/system/map?o=donation");
    r.unmount();
    at("/m/system/map?ly=whose&pw=%D7%A2%D7%93%D7%99");
    const b2 = await screen.findByTestId("atlas");
    expect(b2.querySelector('[data-z="reach"]')?.textContent).toMatch(/עדי\s*1/);
    expect(b2.querySelector('[data-z="learn"]')?.className).toContain("sy-off");
  });
  it("קומות (S9): three floors in Hebrew names; a tap lights the column and says in words where the map has no edge", async () => {
    const { fireEvent } = await import("@testing-library/react");
    api.map = {
      _meta: { generated_at: new Date().toISOString() },
      nodes: [
        { id: "site:n", kind: "site", name: "nekuda.example.org", state: "works", purpose_he: "אתר הלמידה" },
        { id: "c:app", kind: "container", name: "nekuda-app", state: "works", purpose_he: "שרת האתר" },
        { id: "ext:v", kind: "external", name: "Vimeo", state: "unknown", purpose_he: "שירות חיצוני: Vimeo" },
        { id: "site:lone", kind: "site", name: "lone.example.org", state: "works", purpose_he: "אתר בודד" },
        { id: "wf:x", kind: "workflow", name: "x", state: "works", title_he: "העלאת וידאו" },
      ],
      edges: [{ from: "site:n", to: "c:app", rel: "calls" }, { from: "c:app", to: "ext:v", rel: "calls" }, { from: "wf:x", to: "ext:v", rel: "calls" }],
      groups: [],
    };
    at("/m/system/map?ly=floors");
    const fl = await screen.findByTestId("floors");
    const chips = (k: string) => Array.from(fl.querySelectorAll(`section[aria-label^="${k}"] [data-f]`)).map((e) => e.textContent);
    expect(chips("קומה 3")).toEqual(["אתר הלמידה", "אתר בודד"]);
    expect(chips("קומה 2")).toEqual(["שרת האתר", "תהליכים אוטומטיים · 1"]);
    expect(chips("קומה 1")).toContain("Vimeo");
    expect(fl.querySelectorAll("svg.sy-fpil line")).toHaveLength(3);
    fireEvent.click(fl.querySelector('[data-f="site:n"]')!);
    expect(fl.querySelectorAll(".sy-fchip.sy-on")).toHaveLength(3);
    expect(fl.querySelector('[data-f="site:lone"]')?.className).not.toContain("sy-on");
    const aside = screen.getByRole("complementary", { name: "מבט על" });
    expect(aside.textContent).toMatch(/נשען על\s*שרת האתר/);
    fireEvent.click(fl.querySelector('[data-f="site:lone"]')!);
    expect(aside.textContent).toContain("אין במפה קשר רשום");
  });
  it("קומות: the unnamed local port services sit in one chip that lists the ports and keeps the site's pillar", async () => {
    const port = (p: number) => ({ id: `proc:port-${p}`, kind: "service", name: `port ${p}`, state: "works", purpose_he: `שירות מקומי על פורט ${p} (לא קונטיינר)` });
    api.map = {
      _meta: { generated_at: new Date().toISOString() },
      nodes: [{ id: "site:n", kind: "site", name: "n.example.org", state: "works", purpose_he: "אתר" }, port(8137), port(8091), { id: "c:app", kind: "container", name: "app", state: "works", purpose_he: "שרת האתר" }],
      edges: [{ from: "site:n", to: "proc:port-8137", rel: "calls" }, { from: "site:n", to: "proc:port-8091", rel: "calls" }, { from: "site:n", to: "c:app", rel: "calls" }],
      groups: [],
    };
    at("/m/system/map?ly=floors");
    const fl = await screen.findByTestId("floors");
    expect(document.body.textContent).toContain("שלוש קומות: מה שרואים");
    const mid = Array.from(fl.querySelectorAll('section[aria-label^="קומה 2"] [data-f]')).map((e) => e.textContent);
    expect(mid).toEqual(["שרת האתר", "שירותים מקומיים בלי שם · 2"]);
    expect(fl.querySelectorAll("svg.sy-fpil line")).toHaveLength(2);
    fireEvent.click(fl.querySelector('[data-f="bg:ports"]')!);
    expect(screen.getByRole("complementary", { name: "מבט על" }).textContent).toMatch(/פורט 8137 · פורט 8091/);
  });
  it("full screen (S8): the button opens it with the same layer; it covers the page, keeps the layer in its links, and exits back to the map", async () => {
    api.map = data();
    const { fireEvent } = await import("@testing-library/react");
    at("/m/system/map?ly=status");
    fireEvent.click(await screen.findByRole("button", { name: /לפתוח את המפה במסך מלא/ }));
    const dlg = await screen.findByRole("dialog", { name: "המפה במסך מלא" });
    expect(dlg.querySelectorAll("#fw [data-z]")).toHaveLength(5);
    expect(dlg.querySelectorAll("#fw svg.sy-al > path")).toHaveLength(1);
    expect(document.body.classList.contains("sy-fs-on")).toBe(true);
    const lay = screen.getByRole("navigation", { name: "שכבות המפה" });
    expect(lay.querySelector('a[aria-current="true"]')?.textContent).toBe("מצב");
    expect(Array.from(lay.querySelectorAll("a")).map((a) => a.getAttribute("href"))).toContain("/m/system/map?ly=routes&fs=1");
    fireEvent.click(screen.getByRole("button", { name: /יציאה ממסך מלא/ }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(await screen.findByTestId("atlas")).toBeTruthy();
    expect(document.body.classList.contains("sy-fs-on")).toBe(false);
  });
});

describe("System map: access and security segments", () => {
  const base = { _meta: { generated_at: new Date().toISOString() }, nodes: [{ id: "site:a", kind: "site", name: "a.example.org", short_id: "S-a", state: "works", title_he: "a.example.org" }], edges: [], groups: [] };
  const at = (path: string) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/m/system/map" element={<MgmtSystemMap />} />
        </Routes>
      </MemoryRouter>,
    );
  it("access lists identities with their admin rights and groups sites by how they are entered", async () => {
    api.map = base;
    api.perm = { generated_at: base._meta.generated_at, identities: [{ id: "user:x", label_he: "משתמש בדיקה", owner_label_he: "הבעלים", sudo: "limited", authorized_keys: 2 }], sites: [{ id: "S-a", observed: "basic_or_login_401" }], shared_authority: [] };
    at("/m/system/map?v=access");
    const ids = await screen.findByRole("list", { name: "אנשים וזהויות" });
    expect(ids.textContent).toContain("הרשאת מנהל: מוגבלת");
    expect(document.body.textContent).toMatch(/כניסה בסיסמה\s*1/);
  });
  it("security lists the layers and the findings, high first", async () => {
    api.map = base;
    api.sec = { generated_at: base._meta.generated_at, layers: { firewall: { active: true, rules: 7 } }, findings: [
      { id: "f1", severity: "low", what_he: "ממצא קטן" },
      { id: "f2", severity: "high", what_he: "ממצא דחוף", needs_owner: true },
    ] };
    at("/m/system/map?v=sec");
    const f = await screen.findByRole("list", { name: "ממצאים" });
    const items = Array.from(f.querySelectorAll(":scope > li")).map((li) => li.textContent || "");
    expect(items[0]).toContain("ממצא דחוף");
    expect((screen.getByRole("list", { name: "שכבות ההגנה" }).textContent || "")).toContain("פעילה");
  });
});

describe("the last day's changes", () => {
  const now = new Date().toISOString(), ago = (h: number) => new Date(Date.now() - h * 36e5).toISOString();
  const m = buildModel({ _meta: { generated_at: now }, edges: [], groups: [], nodes: ["a", "b", "c"].map((id) => ({ id, kind: "site", name: id, state: "works", title_he: `אתר ${id}` })) });
  const st = (id: string, from: string, to: string, at = now) => ({ id, at, kind: "state", from, to });
  it("says the net change only: broke and was repaired, or came and went, is not news", () => {
    expect(dayChanges([st("a", "failing", "works"), st("a", "works", "failing", ago(2))], m)).toEqual([]);
    expect(dayChanges([{ ...st("z", "works", ""), kind: "gone" }, { ...st("z", "", "works", ago(3)), kind: "added" }], m)).toEqual([]);
    expect(dayChanges([st("b", "works", "failing", ago(30))], m)).toEqual([]); // older than a day
  });
  it("groups by what happened", () => {
    expect(dayChanges([st("a", "failing", "works"), st("b", "failing", "works"), st("c", "off on purpose", "works")], m)).toEqual([
      { k: "ok", t: "2 דברים חזרו לעבוד", names: ["אתר a", "אתר b"] },
      { k: "ok", t: "דבר אחד הופעל", names: ["אתר c"] },
    ]);
  });
});

describe("model", () => {
  const n = (state: string, extra: Record<string, unknown> = {}) => ({ id: "x", kind: "site", name: "x", state, ...extra });
  it("maps states to the mockup's words", () => {
    expect(nodeStatus(n("works")).k).toBe("ok");
    expect(nodeStatus(n("failing")).k).toBe("down");
    expect(nodeStatus(n("stale")).k).toBe("unk");
    expect(nodeStatus(n("off on purpose")).k).toBe("off");
    expect(nodeStatus(n("off on purpose", { exposure_decision: { value: "internal only" } })).k).toBe("priv");
    expect(W.down).toBe("לא עובד עכשיו");
  });
  it("a domain is down only when a site in it is broken", () => {
    const m = buildModel({ _meta: {}, edges: [], nodes: [n("failing", { id: "s" }), n("failing", { id: "w", kind: "workflow" })], groups: [{ id: "a", name_he: "א", node_ids: ["s"] }, { id: "b", name_he: "ב", node_ids: ["w"] }] });
    expect(groupStatus(m.groups[0], m).k).toBe("down");
    expect(groupStatus(m.groups[1], m).k).toBe("care");
  });
  it("title drops guessed brackets and the outside-service prefix", () => {
    expect(title(n("works", { title_he: "שירות חיצוני: Vimeo" }))).toBe("Vimeo");
    expect(title(n("works", { purpose_he: "משהו (ניחוש)", purpose_source: "guess" }))).toBe("משהו");
    expect(title(n("works"))).toBe("x");
  });
});

describe("the map data never ships in the web build", () => {
  const app = join(__dirname, "..", "..", "..");
  const NAMES = ["SYSTEM_MAP.json", "permissions_map.json", "security_map.json", "components.json"];
  const walk = (d: string): string[] =>
    existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)])) : [];
  it("no map file under public/ or dist/", () => {
    const hits = [...walk(join(app, "public")), ...walk(join(app, "dist"))].filter((f) => NAMES.some((n) => f.endsWith(n)));
    expect(hits).toEqual([]);
  });
  it("the build-time ops-data copier does not copy them", () => {
    const src = readFileSync(join(app, "scripts", "sync-ops-data.mjs"), "utf8");
    for (const n of NAMES) expect(src).not.toContain(n);
  });
  it("no source file under src/ imports a map JSON", () => {
    const hits = walk(join(app, "src")).filter((f) => /\.(ts|tsx)$/.test(f) && !f.endsWith("MgmtSystem.test.tsx") && NAMES.some((n) => readFileSync(f, "utf8").includes(n)));
    expect(hits).toEqual([]);
  });
});
