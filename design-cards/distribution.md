# Design Card — מרחב הניהול: "הפצה" (בעלים בלבד)

skill: ui-design-thinking
date: 2026-12-30
sketch: three rough phone sketches were shown; the owner chose A, "הדרך מהפרסום לשיעור" (30.12.2026, option 41). The build keeps this panel's own look (cards, headings outside them) instead of the sketch's full-width bands.

1. What is this surface? A status picture: all distribution numbers in one place, read once a day. Nothing is edited here.
2. The one thing seen first: one sentence that says where people stop on the way from a post to a lesson. It is the page title.
3. Info vs action: every number is a plain row. The only actions are rows with a chevron that open a list, and links that open a post.
4. Groups by meaning: the path (six steps, seven days) → what went out → more (all posts, planned, by channel, not measured, yearly targets).
5. Repeated structure: heading → card of rows; each row has a name, a number at its end and one line of explanation. The bar repeats the number, so it is hidden from screen readers.
6. Borrowed pattern: a plain funnel list, and the System and Plan tabs of this panel.
7. Direction / time: RTL, first step on top; newest post first; next planned post first. Dates and numbers isolated.
8. Typography: Heebo, the area's sizes. The only colour marks the step where guests stop.

Honest numbers: "לא ידוע" and "עוד לא נמדד" are words, never zero. A source that did not answer this morning says from when its number is. A counter that is younger than a week says from when it counts. A week that was counted differently is not compared.
What a number leaves out is said on its own row: entries without a marked link, lessons shown straight from Google Drive, a channel whose links were never seen ("לא ידוע", not zero), messages sent before links were marked. While the first press is not measured, the stop reads "נעצרים כאן או בשלב שלפני". Each list says when it was last read if that was not today.
Known and accepted: Facebook's views run up to the moment of reading, not to the end of yesterday. The card shadows are the panel's own and wait for its planned clean-up.
States: loading, no permission, load failure with retry, numbers that stopped updating, nothing counted, a source never read, first press not measured / just started / counted, no step stops, planned hour passed, unknown address.
Phone: this is the seventh tab. All seven labels fit at 360px; folding them belongs to the planned clean-up of the whole panel.
Data: served by the owner-only API from a file outside this repo. The public bundle holds no numbers and no titles.
