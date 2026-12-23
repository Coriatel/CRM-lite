# Design Card — "מערכת": כרטיס לכל רכיב

skill: ui-design-thinking
date: 2026-12-23
screens: ~/work/panel-20261223/shots/card2/{nothing,needed,owner}-{360,390,430,1280}.png

1. What is this surface? The page of one component. For the owner it is an explanation ("why do I have this?"); the technical data is there for an agent, one tap away.
2. The one thing seen first: the name, its state, and right under it the card "כרטיס הרכיב" that starts with "למה הוא קיים".
3. Info vs action: the card is plain rows. The only actions are underlined links that say where they go. The technical data opens in place with a fold mark.
4. Groups by meaning: why it exists → for whom → what happens if it stops → is it needed → what to do → how sure we are. Then, closed: the technical details.
5. Repeated structure: heading outside, one white card, label and value rows with hairlines. Same rows in the same order on every component.
6. Borrowed pattern: a settings "About" page, and a medicine leaflet's fixed questions.
7. Direction / time: RTL. Latin names and file paths are isolated and only appear inside the technical part.
8. Typography: Heebo, the area's three sizes. On a phone the label sits above its value, so long sentences get the full width.

Widths drawn: 360 / 390 / 430 / 1280. Shared rules: ui-design-thinking/RULES.md, design-cards/mgmt-area.md.

States drawn: needed and working; no longer needed but still running; depends on a decision of the owner; technical part open. An older map without cards shows the page as before (tested).

Wording: a component nobody needs says "כבר אין בו צורך" and is never shown as a fault. Low confidence is said out loud ("השערה: לא נמצא תיעוד ברור").

RULES.md check:
1. Save space: PASS (label above value only on a phone).
2. Related things adjacent: PASS ("ובינתיים הוא עדיין פועל" sits under the answer it qualifies).
3. Headings clear and tight to their card: PASS.
4. Minimal: PASS. No icon, badge or frame added; eight technical sections became one closed fold.
5. A group = one card with hairlines: PASS.
6. No overflow: PASS. No horizontal scroll at the four widths.
7. The answer first: PASS (purpose before technical data).
8. The product's own look: PASS. No new colour.
9. Lines break at sentences: long explanations wrap freely.

Blurry-eyes check: a title, one white card, one closed row.

Critic round 1 (fresh, on the screenshots): a green "עובד" next to "no longer needed" was misleading, so that state is now neutral grey "פועל, אבל כבר אין בו צורך"; the short id moved into the technical part; the card is capped at 46rem on a desktop.

Addition 2026-12-23: one link under the state line opens the part itself, a site's address or the run history of a Windmill process. Same link style as the map's back links (44px target), only where there is something to open. It is an action and says where it goes. Drawn at 360 / 390 / 430 / 1280, no horizontal scroll.
