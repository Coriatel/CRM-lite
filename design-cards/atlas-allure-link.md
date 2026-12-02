# Design Card — Atlas: link from the נקודה שלי domain to its test report

skill: ui-design-thinking
date: 2026-12-02
screens: none rendered locally (owner-only data behind login); jsdom test only. Owner glance on phone after deploy.

1. What is this surface? The atlas "מבט על" side panel of one domain: a focus/status picture of that domain.
2. The one thing seen first: unchanged (domain name + its numbers). The link is secondary, under the heading.
3. Info vs action: one new element, a text link "דוח הבדיקות האוטומטיות של האתר" that opens /allure/ (Allure report). It says where it goes; no button/pill shape.
4. Groups by meaning: sits with the domain heading it belongs to, only in the נקודה שלי domain (the report is about that site).
5. Repeated structure: reuses the existing `sy-detlink` line ("התרשים המפורט של המסלול") exactly; nothing new added.
6. Borrowed pattern: GitHub/Google Cloud "view report" text link beside a resource heading.
7. Direction / time: RTL, one line, no timeline.
8. Typography: existing sy-s / sy-detlink (13px, weight 600, blue-deep). No new sizes.

Widths drawn: none; same class already renders on phone and desktop in the routes layer. Shared rules: system.css.

States drawn: only one state (link present in domain nekuda, absent elsewhere; tested). Report missing on disk -> Caddy 404 page (acceptable, report is rebuilt hourly).

RULES.md check: 1 space PASS (one line), 2 adjacent PASS, 3 headings unchanged, 4 cards unchanged, 5 n/a, 6 no overflow (short text, wraps), 7 n/a, 8 product look kept (existing class). Not seen on a screenshot.

Blurry-eyes check: not done on a screenshot; a blue text line under the heading reads as a link.
