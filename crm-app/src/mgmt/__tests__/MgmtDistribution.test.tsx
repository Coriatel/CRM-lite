import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const api = vi.hoisted(() => ({ dist: null as unknown, fail: 0 }));
vi.mock("../system/systemApi", () => ({
  systemAvailable: async () => ({ published_at: null }),
  getSystem: async (kind: string) => {
    if (kind !== "distribution") throw new Error("Server error (404)");
    if (api.fail) throw new Error(`Server error (${api.fail})`);
    return api.dist;
  },
}));
import { MgmtDistribution } from "../distribution/MgmtDistribution";
import { MgmtDistributionView } from "../distribution/MgmtDistributionView";
import { answer, channels, path, planned, published, type Dist, type Item } from "../distribution/distribution";

// Synthetic throughout: this repo is public, the real numbers are not.
const ok = { ok: true, at: "2027-01-10T06:50+02:00" };
const item = (over: Partial<Item>): Item => ({ kind: "film", title: "סרט א", channel: "facebook", at: "2027-01-08T20:30", code: null, numbers: { views: 100 }, nekuda: null, ...over });
const dist = (): Dist => ({
  updated: "2027-01-10T06:50+02:00", items_at: "2027-01-10T06:50+02:00",
  sources: { nekuda: ok, facebook: ok, youtube: ok, itra: ok },
  labels: { tap: { lesson: "שיעור", join: "הרשמה" } },
  nekuda: { direct_since: null, d7: { entry: { root: 6, wa: 4 } }, prev7: { entry: { root: 8 } }, first_screen: null },
  facebook: { d7: { views: 500, followers: 2222, new_follows: 3 } }, youtube: { subscribers: 333, growth: { since: null, views: null } },
  itra: { d7: { since: "2027-01-03", opens: 20 }, prev7: { since: "2026-12-27", opens: 15 } },
  plan: { channel: { name: "ערוץ", now: 5, target: 44, target_by: "2027-03-31" } },
  items: [
    item({ film_id: "901", link: "https://example.org/fb" }), item({ film_id: "901", channel: "youtube", at: "2027-01-08T20:31", numbers: { views: 40 } }),
    item({ kind: "message", title: "הודעה", channel: "whatsapp", at: "2027-01-07T04:00:00.1+00:00", groups: 9, numbers: { groups_read: 7 } }),
    item({ kind: "message", title: "שיעור", channel: "whatsapp", at: "2027-01-05T10:00:00+00:00", code: "aaaaaaaa", groups: 1, numbers: { groups_read: 1 }, nekuda: { entry: 4, lesson_start: 1 } }),
    item({ kind: "post", title: "פוסט בלי מספר", channel: "whatsapp_channel", at: "2027-01-04T20:30", numbers: {} }),
    item({ title: "ישן", at: "2026-10-01T20:30", film_id: "900" }),
  ],
  planned: [
    { title: "סרט הבא", channel: "facebook", at: "2027-01-11T20:30", film_id: "902", status: "armed" }, { title: "סרט הבא", channel: "whatsapp", at: "2027-01-11T20:45", film_id: "902", status: "manual" },
    { title: "סרט שעבר זמנו", channel: "whatsapp", at: "2027-01-09T20:45", film_id: "903", status: "manual" },
  ],
  not_measured: [{ id: "x", what: "משהו שלא נמדד", fix: "כך מתקנים" }],
});
const n = (d: Dist) => d.nekuda!;
const step = (d: Dist, id: string) => path(d).find((s) => s.id === id)!;
const at = (p: string) => render(<MemoryRouter initialEntries={[p]}><Routes><Route path="/m/distribution" element={<MgmtDistribution />} /><Route path="/m/distribution/:view" element={<MgmtDistributionView />} /></Routes></MemoryRouter>);
beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-10T09:00:00") }); api.dist = dist(); });
afterEach(() => { cleanup(); vi.useRealTimers(); api.fail = 0; });

describe("distribution numbers", () => {
  it("marks the first step that is zero after a step that is not, and says it in one sentence", () => {
    const d = dist();
    expect(path(d).filter((s) => s.stop).map((s) => s.id)).toEqual(["lesson_start"]);
    expect(answer(d)).toBe("נכנסים, אבל לא נספרה אף התחלת שיעור");
    n(d).d7!.lesson_start = { wa: 2 };
    expect(path(d).filter((s) => s.stop).map((s) => s.id)).toEqual(["signup_sent"]);
    expect(answer(d)).toBe("2 שיעורים התחילו השבוע, ועוד לא נשלחה בקשת הרשמה");
    n(d).d7!.signup_sent = { wa: 1 };
    expect(path(d).some((s) => s.stop)).toBe(false);
    n(d).d7 = {};
    expect([answer(d), path(d).some((s) => s.stop)]).toEqual(["השבוע לא נספרה אף כניסה לנקודה שלי", false]);
    delete d.nekuda;
    expect(answer(d)).toBe("הכניסות לנקודה שלי עוד לא נקראו");
    expect(step(d, "lesson_start")).toMatchObject({ v: null, none: "עוד לא נקרא", notes: [] });
  });
  it("tells not measured from zero for the first press, and says from when a young counter counts", () => {
    const d = dist();
    expect(step(d, "press")).toMatchObject({ v: null, none: "עוד לא נמדד" });
    n(d).steps_seen = ["entry", "tap_lesson"];
    expect(step(d, "press").none).toBe("המדידה התחילה");
    n(d).first_screen = { since: "2027-01-06", entries: 8, pressed: { lesson: 3, join: 1 }, left_without: 4 };
    expect(step(d, "press")).toMatchObject({ v: 4, notes: ["נמדד מ־7.1", "לחצו קודם על: שיעור 3, הרשמה 1", "יצאו בלי ללחוץ 4"] });
    n(d).first_screen!.since = "2026-12-20"; n(d).d7!.tap_join = { wa: 2 };
    expect(step(d, "press")).toMatchObject({ v: 2, notes: ["לחצו קודם על: הרשמה 2", "יצאו בלי ללחוץ 8"] });
    n(d).d7!.tap_join = {}; n(d).first_screen!.pressed = {};
    expect(answer(d)).toBe("נכנסים, אבל אף אחד לא לחץ על כלום");
  });
  it("does not compare with a week that was counted differently, and dates a source that did not answer", () => {
    const d = dist();
    expect(step(d, "entry").notes).toEqual(["לא כולל מי שהגיע בלי קישור מסומן", "שבוע קודם 8"]);
    n(d).direct_since = "2027-01-05";
    expect(step(d, "entry").notes).toEqual(["מ־5.1 נספרים גם מי שהגיע בלי קישור מסומן"]);
    d.sources.facebook = { ok: false, at: "2027-01-08T06:50+02:00" };
    expect(step(d, "views").notes).toContain("פייסבוק לא נקרא הבוקר, נכון ל־8.1");
    d.youtube!.growth = { since: "2027-01-09", views: 30 };
    expect(step(d, "views")).toMatchObject({ v: 530, name: "צפיות בפייסבוק וביוטיוב" });
    expect(step(d, "views").notes).toContain("יוטיוב 30 מ־9.1");
  });
  it("does not claim more than was measured: unmarked guests, a hidden step before the stop, lessons that are not counted", () => {
    const d = dist();
    expect(step(d, "entry").notes[0]).toBe("לא כולל מי שהגיע בלי קישור מסומן");
    expect(step(d, "lesson_start").stop).toBe("נעצרים כאן או בשלב הקודם");
    d.not_measured.push({ id: "drive_lessons", what: "", fix: "" });
    expect(step(d, "lesson_start").notes).toContain("שיעורים מ־Google Drive לא נספרים");
    n(d).first_screen = { since: "2026-12-20", entries: 10, pressed: { lesson: 3 }, left_without: 7 }; n(d).d7!.tap_lesson = { wa: 3 };
    expect(step(d, "lesson_start").stop).toBe("כאן נעצרים");
    d.sources.youtube = { ok: false, at: "2027-01-08T06:50+02:00" };
    expect(step(d, "views").notes).toContain("יוטיוב לא נקרא הבוקר, נכון ל־8.1");
    n(d).d7!.lesson_start = { wa: 1 }; n(d).d7!.signup_sent = { wa: 1 };
    expect(answer(d)).toBe("שיעור אחד התחיל השבוע, ונשלחה בקשת הרשמה אחת");
  });
  it("counts recipients where a message had no groups, opens the post more people saw, and leaves a never seen channel unknown", () => {
    const d = dist();
    d.items = [item({ film_id: "9", numbers: { views: 5 }, link: "https://example.org/small" }), item({ film_id: "9", numbers: { views: 50 }, link: "https://example.org/big" }),
      item({ kind: "message", title: "הודעה", channel: "whatsapp", groups: 0, numbers: { groups_read: 0, read: 3 } })];
    const [film, message] = published(d);
    expect([film.seen, film.parts[0].link]).toEqual([55, "https://example.org/big"]);
    d.items = [item({ film_id: "9", numbers: { views: 50 }, link: undefined }), item({ film_id: "9", numbers: { views: 5 }, link: "https://example.org/only" })];
    expect(published(d)[0].parts[0].link).toBe("https://example.org/only");
    expect(message).toMatchObject({ seen: 3, unit: "נמענים פתחו", of: 0 });
    n(d).src_seen = ["root", "wa"];
    const rows = Object.fromEntries(channels(d).map((r) => [r.id, r]));
    expect([rows.itra.entry, rows.site.entry, rows.whatsapp.seen]).toEqual([null, 6, null]);
  });
  it("adds up one film over its posts, and keeps unknown apart from zero", () => {
    const [film, message, lesson] = published(dist());
    expect(film).toMatchObject({ seen: 140, entry: null, parts: [{ channel: "facebook", n: 100 }, { channel: "youtube", n: 40 }] });
    expect(message).toMatchObject({ seen: 7, of: 9, unit: "קבוצות פתחו", day: "2027-01-07" });
    expect(lesson).toMatchObject({ entry: 4, lesson: 1, unit: "קבוצה פתחה" });
    const rows = Object.fromEntries(channels(dist()).map((r) => [r.id, r]));
    expect(rows.facebook).toMatchObject({ seen: 500, entry: null });
    expect(rows.whatsapp).toMatchObject({ seen: 7, entry: 4, lesson: 0 });
    expect(rows.itra.entry).toBe(0);
    expect(rows.site.entry).toBe(6);
  });
  it("lists what is planned once per film, and says when the hour passed", () => {
    const p = planned(dist(), "2027-01-10T09:00");
    expect(p.map((x) => [x.title, x.parts.length, x.parts[0].late])).toEqual([["סרט שעבר זמנו", 1, true], ["סרט הבא", 2, false]]);
  });
});

describe("distribution screens", () => {
  it("opens with the answer, the week and the path, and only one row is marked", async () => {
    at("/m/distribution");
    expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe("נכנסים, אבל לא נספרה אף התחלת שיעור");
    expect(screen.getByText(/ימים, עד/).textContent).toBe("הפצה, 7 ימים, עד אתמול 9.1");
    const rows = within(screen.getByRole("list", { name: "הדרך מהפרסום לשיעור" })).getAllByRole("listitem");
    expect(rows.map((r) => r.querySelector(".di-n, .di-none")?.textContent)).toEqual(["500", "20", "10", "עוד לא נמדד", "0", "0"]);
    expect(rows.filter((r) => r.textContent?.includes("נעצרים כאן או בשלב הקודם"))).toHaveLength(1);
    expect(within(screen.getByRole("list", { name: "מה יצא" })).getAllByRole("listitem").map((r) => r.querySelector(".di-t")?.textContent)).toEqual(["סרט א", "הודעה לקבוצות", "שיעור"]);
  });
  it("says when the numbers stopped updating", async () => {
    vi.setSystemTime(new Date("2027-01-13T09:00:00"));
    at("/m/distribution");
    expect((await screen.findByText(/לא התעדכנו מאז/)).textContent).toBe("המספרים לא התעדכנו מאז 10.1.");
    expect(screen.getByText(/ימים, עד/).textContent).toBe("הפצה, 7 ימים, עד 9.1");
  });
  it("says when the lists are older than the numbers", async () => {
    (api.dist as Dist).items_at = "2027-01-08T06:50+02:00";
    at("/m/distribution");
    expect(await screen.findByText(/הרשימה נכונה/)).toBeTruthy();
    cleanup(); at("/m/distribution/planned");
    expect((await screen.findByText(/הרשימה נכונה/)).textContent).toBe("הרשימה נכונה ל־8.1");
  });
  it("shows every item with unknown in words, the old ones folded", async () => {
    at("/m/distribution/items");
    const week = await screen.findByRole("list", { name: "השבוע" });
    const first = within(week).getAllByRole("listitem")[0];
    expect(first.textContent).toContain("140צפיותלא ידוענכנסו");
    expect(within(first).getByRole("link").getAttribute("href")).toBe("https://example.org/fb");
    expect(screen.getByText(/ישנים יותר/).textContent).toBe("ישנים יותר 1");
  });
  it("shows the plan, the channels, what is not measured, and an unknown address", async () => {
    at("/m/distribution/planned");
    const plan = await screen.findByRole("list", { name: "מה מתוכנן" });
    expect(plan.textContent).toContain("מחר 11.1");
    expect(plan.textContent).toContain("השעה עברה, לא ידוע אם יצא");
    cleanup(); at("/m/distribution/channels");
    expect((await screen.findByRole("table")).textContent).toContain("סך הכול100");
    cleanup(); at("/m/distribution/missing");
    expect(await screen.findByText("משהו שלא נמדד")).toBeTruthy();
    cleanup(); at("/m/distribution/constructor");
    expect(await screen.findByText("אין מסך כזה.")).toBeTruthy();
  });
  it("words a refused session as on the other screens", async () => {
    api.fail = 403;
    at("/m/distribution");
    expect(await screen.findByText(/אין לך הרשאה/)).toBeTruthy();
  });
});
