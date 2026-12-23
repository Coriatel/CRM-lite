# Design Card — "מערכת": תמונת מצב שמסבירה, ותחום שמספר על עצמו

skill: ui-design-thinking
date: 2026-12-23
screens: ~/work/panel-20261223/shots/c/{home-live,home-changes,home-old,area}-{360,390,430,1280}.png

1. What is this surface? A focus / status picture for the owner. The new block "המערכת במילים פשוטות" is an explanation that opens in place; the area page ("כל מה שיש" filtered to one area) is a list that now starts with what the area is.
2. The one thing seen first: "מה אפשר לעשות עכשיו", four outcomes in his words. A fault or an urgent security finding is the only thing with a colour that pulls the eye.
3. Info vs action: rows that open an item have an arrow or a fold mark; plain rows (security finding, "מה לא נבדק") have none. "לשרת ואבטחה" and "לפתוח את האתר" are underlined links that say where they go. The only outlined button is the existing "אטלס המערכת".
4. Groups by meaning: what works → what is urgent → what is broken → what changed → what is not measured → the system in words. The date a finding was measured sits right under it.
5. Repeated structure: heading outside, one white card, rows with hairlines. Changes are cut at five rows, the rest in one fold. "לא רצים, ומחכים לניקוי" is one fold and never counted as a fault.
6. Borrowed pattern: status page with an incident history (Google Workspace / GitHub status), and the FAQ accordion for the chapters.
7. Direction / time: RTL, newest change first, "קודם: …" says what it was before. Latin names and numbers are isolated.
8. Typography: Heebo, the area's three sizes. Headings: 18-22px above, 8px below (measured; a CSS reset had taken both to 0).

Widths drawn: 360 / 390 / 430 / 1280. Shared rules: ui-design-thinking/RULES.md, design-cards/mgmt-area.md.

States drawn: all well, a fault with its chain, changes and more than five changes, no changes yet, an old map without the new fields (nothing breaks, the new blocks stay hidden), an old security date and a fresh one, an area with and without a description, the longest real title.

RULES.md check:
1. Save space: PASS (home-live-390).
2. Related things adjacent: PASS (date under the finding; state next to the name).
3. Headings clear and tight to their card: PASS (measured with gaps.mjs).
4. Minimal: PASS. No icons or frames added.
5. A group = one card with hairlines: PASS (chapters, changes, area description).
6. No overflow: PASS. No horizontal scroll at the four widths, longest title included.
7. The answer first: PASS ("עובד" / "לא עובד עכשיו" before the name).
8. The product's own look: PASS. No new colour.
9. Lines break at sentences: PASS for the note and the hint; long reasons wrap freely.

Blurry-eyes check: four green dots under one heading, then one outlined card (urgent), then quiet lists.

## Addition 2026-12-23: "הבדיקות לפני כל עדכון בנקודה שלי"

skill: ui-design-thinking
1. What it is: a status line, not a tool. It answers "can fixes get in, and if not, why". No button.
2. Seen first: the state word. Closed while things move; open by itself only when stuck or not measured.
3. Structure: the page's own heading + one fold (`sy-fold`) + label/value rows (`sy-kv`). No new colour, size or frame.
4. Order: what is stuck, usual time, the week, now, minutes left, what needs care and whether he has to act.
5. Place: after "מה השתנה", before "מה לא נבדק": it is about change, and it is not a fault of a site.
6. All words come from the map builder (`ci_card.py`), so wording changes need no site deploy.
States drawn at 360 / 390 / 430 / 1280: needs care closed, needs care open, stuck. An old map without the field shows nothing (tested).
