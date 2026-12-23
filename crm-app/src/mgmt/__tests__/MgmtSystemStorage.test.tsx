import { describe, it, expect, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const api = vi.hoisted(() => ({ storage: null as unknown, fail: 0 }));
vi.mock("../system/systemApi", () => ({
  getSystem: async (kind: string) => {
    if (kind !== "storage") throw new Error("Server error (404)");
    if (api.fail) throw new Error(`Server error (${api.fail})`);
    return api.storage;
  },
}));
import { foldSmall, MgmtSystemStorage } from "../system/MgmtSystemStorage";

const GB = 2 ** 30;
const doc = (over: Record<string, unknown> = {}, disk: Record<string, unknown> = {}) => ({
  at: new Date().toISOString(), walked_at: new Date().toISOString(), errors: [],
  disks: [{
    id: "pool", name: "הדיסק הגדול", what: "אתרים", total: 808 * GB, free: 58.8 * GB, pct: 93, level: "bad", shared: 48 * GB, d1: null, days_left: null,
    parts: [
      { id: "a", label: "ניסויים", bytes: 100 * GB, d1: 12 * GB, children: [{ id: "a1", label: "מוזיקה", bytes: 70 * GB }] },
      { id: "b", label: "Docker", bytes: 32 * GB },
    ],
    ...disk,
  }],
  ...over,
});
const page = () => render(<MemoryRouter><MgmtSystemStorage /></MemoryRouter>);
afterEach(() => { cleanup(); api.storage = null; api.fail = 0; });

describe("Storage tab", () => {
  it("says how much is free first, and warns in words", async () => {
    api.storage = doc();
    page();
    const h = await screen.findByRole("heading", { name: /הדיסק הגדול/ });
    expect(h.textContent).toContain("93% מלא, צריך לפנות מקום");
    expect(document.querySelector(".sy-du-free")?.textContent).toBe("59 GB פנויים מתוך 808 GB");
    expect(screen.getByText(/סכום השורות גדול/).textContent).toContain("48 GB");
  });
  it("a disk that is only filling up is not told to make room; the reserve is said", async () => {
    api.storage = doc({}, { pct: 82, level: "warn", reserved: 24 * GB });
    page();
    const h = await screen.findByRole("heading", { name: /הדיסק הגדול/ });
    expect(h.textContent).toContain("82% מלא, מתמלא");
    expect(h.textContent).not.toContain("לפנות");
    expect(screen.getByText(/שמורים למערכת/).textContent).toContain("24 GB");
  });
  it("a row with contents opens and closes; what is not listed by name is still counted; a leaf is not a button", async () => {
    api.storage = doc();
    page();
    const row = await screen.findByRole("button", { name: /ניסויים/ });
    expect(row.textContent).toContain("גדל ב־12 GB ביממה");
    expect(screen.queryByText("מוזיקה")).toBeNull();
    fireEvent.click(row);
    expect(row.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("מוזיקה")).toBeTruthy();
    expect(screen.getByText("כל השאר").closest("li")?.textContent).toContain("30 GB");
    fireEvent.click(row);
    expect(screen.queryByText("מוזיקה")).toBeNull();
    expect(screen.queryByRole("button", { name: /Docker/ })).toBeNull();
  });
  it("small parts fold into one row that keeps their sum", () => {
    const parts = Array.from({ length: 12 }, (_, i) => ({ id: String(i), label: String(i), bytes: (12 - i) * GB }));
    const f = foldSmall(parts);
    expect(f).toHaveLength(8);
    expect(f.reduce((s, p) => s + p.bytes, 0)).toBe(parts.reduce((s, p) => s + p.bytes, 0));
    expect(f[7].children).toHaveLength(5);
    expect(foldSmall(parts.slice(0, 8))).toHaveLength(8);
  });
  it("an old measurement, a partial one and a forecast are said in words", async () => {
    api.storage = doc({ at: new Date(Date.now() - 3 * 36e5).toISOString(), errors: ["du"] }, { days_left: 4.2 });
    page();
    expect(await screen.findByText(/המדידה לא התעדכנה מאז/)).toBeTruthy();
    expect(screen.getByText(/חלק מהמדידה/)).toBeTruthy();
    expect(screen.getByText(/יתמלא בעוד/).textContent).toContain("4 ימים");
  });
  it("folders that were not measured lately are said even when the totals are new", async () => {
    api.storage = doc({ health: { folders_fresh: false } });
    page();
    expect(await screen.findByText(/גודל התיקיות לא התעדכן מאז/)).toBeTruthy();
  });
  it("every row says what it is in words, and the page opens with what to do", async () => {
    api.storage = doc({ kinds: { use: "בשימוש", temp: "זמני" }, picture: { state: [], grew: ["ניסויים: גדל ב־12GB ביממה."], todo: ["לחבר כונן נוסף."] } }, {
      kinds: { use: 60 * GB, temp: 32 * GB, own: 9 * GB },
      parts: [{ id: "a", label: "ניסויים", bytes: 60 * GB, kind: "use", about: "מקום העבודה של הסוכנים" }, ...Array.from({ length: 10 }, (_, i) => ({ id: `k${i}`, label: `תיקייה ${i}`, bytes: 2 * GB }))],
    });
    page();
    expect((await screen.findByText("ניסויים")).closest("li")?.textContent).toContain("בשימוש. מקום העבודה של הסוכנים");
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent).slice(0, 2)).toEqual(["מה כדאי לעשות", "מה גדל ביממה האחרונה"]);
    expect(document.querySelector(".sy-du-kinds")?.textContent).toBe("בשימוש 60 GBזמני 32 GB");
    expect(screen.getByRole("button", { name: /קטנים יותר/ }).querySelector(".sy-du-bar")).toBeNull();
  });
  it("403 is worded as no permission", async () => {
    api.fail = 403;
    page();
    expect(await screen.findByText(/אין לך הרשאה/)).toBeTruthy();
  });
});
