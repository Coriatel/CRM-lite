# Design Card — מרחב הניהול: לשונית "אחסון" במערכת (בעלים בלבד)

skill: ui-design-thinking
date: 2026-12-22
sketch: ~/chats/storage-ui-20261222/index.html, sketch 1 of 3 (list per disk). The owner did not pick within the round; PRD 13.12 "no answer = take the recommendation".
screens: ~/chats/storage-ui-20261222/built/{360,390,430,1280}*.png (real measurements)

1. What is this surface? A status picture inside the owner-only System tab: how full is every disk, and of what.
2. The one thing seen first: the free space of each disk, the only large number in its card. A disk that needs room says so in words beside its name.
3. Info vs action: rows are information; a row that holds more is a button with a chevron that opens in place. Nothing here deletes or moves files.
4. Groups by meaning: one card per disk. The measurement time sits once, above all cards.
5. Repeated structure: disk name → free of total → what it holds, largest first. Same three times. Small folders fold into one row that keeps their sum.
6. Borrowed pattern: phone storage settings (Android / Google One): free space, then a list by size with bars.
7. Direction / time: RTL, bars grow from the right; numbers isolated. A measurement older than an hour is worded as not updated.
8. Typography: Heebo, the area's sizes, plus one 26px number per card as in the sketch.

States: loading, no permission, load failure with retry, old measurement, partial measurement, growth in a day, forecast (only up to 60 days, only after 2 days of history).
Personal folders on the external disk are one unnamed row; the server never sends their names.

23.12, second round (owner: "תיאור גם בעברית, שיהיה ברור ומובן... מובנת גם לבן אדם שהוא לא טכני"): the page opens with what to do and what grew in a day, in sentences. Every row carries a kind and a plain Hebrew line; each disk says how it splits by kind. The kind is plain text, never a chip. The folded row has no bar. System disk first.

23.12: a disk that is filling up (75-89%) is said quietly ("מתמלא"); only 90% and up asks to make room. Free space is what can really be written, and the system's reserve is one line under the list. Old folder sizes are said separately from old totals.
