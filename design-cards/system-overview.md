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

## Addition 2026-12-23: the first screen answers "what is the state", and the routes replace the map

skill: ui-design-thinking
approval: the owner picked "1 and 2 together" from three rough sketches (~/work/panel-20261223/mock/opt-1.png, opt-2.png) on 23.12.
screens: ~/work/panel-20261223/shots-q1/{home,homeq,homedown,homeold,homearea,route,routeopen,routedown,atlas,access}-{360,390,430,1280}.png

1. What is it? The first tab is a focus / status picture. The second is a tool to follow one outcome (a lesson, a donation, a question, a fault) from start to end.
2. Seen first: the page title is the answer ("המערכת עובדת", "יש תקלה במסלול התרומות", "לא ידוע מה המצב עכשיו"), with the time of the check under it. When something people use is down, "מה צריך טיפול" goes before "מחכה לך".
3. Info vs action: one strong button on the screen, "להחליט", only when a decision waits. Rows that open an item have an arrow, rows that open in place have a fold mark, plain rows have neither.
4. Groups by meaning: waits for you → broken → changed → the system by area → more details. A fault is told once, in its own list; the area row only says how many need care.
5. Repeated structure: heading outside, one white card, rows with hairlines, one dot column on the right. The route is one vertical line of stations with text to its left.
6. Borrowed: status page (state sentence, then incidents, then areas); parcel tracking for the route.
7. Direction / time: RTL; the route runs top to bottom in the order things happen; stations after a stopped one say they wait for it.
8. Typography: the area's three sizes. Nothing new.

Changed from the sketch, on purpose: the four routes are the area's segmented control and not a second row of underlined tabs, because the main tabs already sit right above them. The station titles are dark text with a fold mark and not links in blue, since they open in place.
Kept from the old map screen: every service (each is a part of exactly one station, tested), the painted map, access, server and security, and the old deep links (`?o=`, `?s=`, `?v=`, `?ly=`).

States drawn at 360 / 390 / 430 / 1280: all well, a decision waiting, a site people use down, an old map, an area open, a route, a station open, a route with a stopped station.

RULES.md check: 1 PASS. 2 PASS (state word next to the name). 3 PASS. 4 PASS (no icons or frames added). 5 PASS. 6 PASS (no horizontal scroll at the four widths). 7 PASS (the title is the answer). 8 PASS (no new colour). 9 PASS (a number stays with its word).

Blurry-eyes check: one big line, then one card, then short lists with dots on one line. Red appears only where something does not work.

### After the independent review (2026-12-23)
- "The system works" is said only when every key service of the four routes was measured as working. A failed service or container stops its station; a failed scheduled run is "needs care". Not measured, or missing from the map: "לא ידוע אם הכול עובד", with the names.
- From a scan older than three hours nothing is shown as working: not in the title, the areas, the routes or the infrastructure list.
- The changes compare with what is true now, and an intentional stop is called "הופסק בכוונה".
- A question with no plain title is shown as the question itself, with its reason.
- Phone tabs are shorter ("מצב", "הכול"), so all five and the badge fit at 360.

### After the second review (2026-12-23)
- Each outcome names its critical parts (`crit` in `services.ts`), chosen by each part's own "if it stops". Only they decide the headline: one stopped = the outcome is down; one missing or unmeasured = "לא ידוע אם הכול עובד". Any other failure needs care and does not raise the alarm.
- A failed run of an automatic step does not mark the next stations as waiting.
- From an old scan the atlas, the full list and the checks card do not say "עובד" either.

### After the third review (2026-12-23)
- Vimeo is no longer a critical part: by its own card, existing lessons keep playing when it stops. A failure there needs care and does not raise the headline.
- New invoices (Takbull) and the books are critical parts of the donation route: without them a donation does not become income.
- A station with a failed part and an unmeasured critical part names the failure, and says that the other part was not measured.
- A critical part stopped on purpose raises no alarm, and the line under "המערכת עובדת" says what was stopped.
- WhatsApp stays critical: by its card, the owner's alerts stop with it.
